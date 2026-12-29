# RC Home Lab — Control Center

Plataforma privada para administrar el servidor personal rcserverdev. Desarrollo local con VS Code y Codex; despliegue posterior mediante Docker Compose. Idioma: español.

## Inicio

1. Abrir esta carpeta en VS Code.
2. Leer AGENTS.md y docs/00-ESTADO.md.
3. Revisar los requerimientos, arquitectura, datos, seguridad, diseño y plan vertical.
4. Copiar el prompt de INICIAR-CODEX.md en Codex.
5. Ejecutar solamente el bloque autorizado y revisar su resultado en el navegador.

El bloque B01 fue aprobado por Carlos. Consulta [el estado](docs/00-ESTADO.md) antes de usarlo. No se incluyen credenciales en el repositorio.

## Entorno de desarrollo

Angular y NestJS se ejecutarán en la computadora de desarrollo. La única conexión autorizada al servidor 192.168.1.12 es a la base exclusiva `rc_homelab_dev`; el puerto 3306 es provisional. Docker Compose se utilizará para el despliegue posterior, no es necesario para desarrollar localmente. Copia `.env.example` a `.env` y completa el usuario y contraseña proporcionados por el administrador; no compartas ni versiones el archivo.

Si la base y el usuario aún no existen, un administrador de MariaDB puede crearlos manualmente en el servidor con las siguientes sentencias, sustituyendo los marcadores por un nombre de usuario, una contraseña fuerte y el host autorizado para la computadora de desarrollo. Verifica primero que los nombres no existan y que el puerto y el acceso de red sean correctos. No ejecutes estas sentencias sobre otra base:

```sql
CREATE DATABASE rc_homelab_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER '<usuario_dev>'@'<host_desarrollo>' IDENTIFIED BY '<contraseña_segura>';
GRANT ALL PRIVILEGES ON rc_homelab_dev.* TO '<usuario_dev>'@'<host_desarrollo>';
```

## B01: ejecutar localmente

Configura `.env` fuera de Git. Carlos autorizó temporalmente root exclusivamente para la base de desarrollo; debe sustituirse por un usuario limitado. Desde la raíz del proyecto:

```bash
cd apps/api
npm install
npm run build
npm run migrate
npm run bootstrap
npm start
```

El bootstrap se ejecuta una sola vez, con terminal interactiva y sin mostrar la contraseña. No funciona si ya hay usuarios. En otra terminal:

```bash
cd apps/web
npm install --legacy-peer-deps
npm start
```

Frontend: http://127.0.0.1:4200. API: http://127.0.0.1:3000/api/v1; documentación OpenAPI: http://127.0.0.1:3000/api/docs. Los servicios escuchan sólo en loopback. La cookie sin `Secure` y la configuración de origen son exclusivas de desarrollo HTTP local: antes del despliegue debe configurarse HTTPS y revisar la política de cookies y CSRF.

Para las pruebas: `npm run build && npm test` en `apps/api` con la API y el frontend ejecutándose (las pruebas pasan por el proxy); en `apps/web`, `npm test -- --watch=false` y `npm run build`. Las pruebas de API crean y eliminan exclusivamente un usuario sintético y sus datos asociados en la base de desarrollo.

## Documentación

- [Estado y decisiones](docs/00-ESTADO.md)
- [Requerimientos](docs/01-REQUERIMIENTOS.md)
- [Arquitectura](docs/02-ARQUITECTURA.md)
- [Modelo de datos](docs/03-DATOS.md)
- [Seguridad](docs/04-SEGURIDAD.md)
- [Diseño visual](docs/05-DISENO.md)
- [Plan vertical](docs/06-PLAN-VERTICAL.md)
- [Pruebas y evidencia](docs/07-PRUEBAS.md)
- [Despliegue futuro](docs/08-DESPLIEGUE.md)

Los contratos son propuestas iniciales que se ajustarán dentro de cada bloque, sin cambiar decisiones aprobadas sin autorización.

## B02: administración y secretos

B02 agrega administración de usuarios, roles y permisos, sesiones, auditoría y secretos. Las migraciones `Administration1700000000002` y `SessionPublicIds1700000000003` conservan los datos de B01. El primer usuario existente recibe el rol protegido de superadministrador; en una base nueva, el bootstrap asigna ese rol. Ejecuta `npm run build` y `npm run migrate` en `apps/api` antes de iniciar la API actualizada.

Configura `SECRET_KEY_B64` en el `.env` local ignorado por Git como una clave aleatoria de 32 bytes codificada en base64. El siguiente comando, desde la raíz, la crea sólo si no está configurada y no muestra su valor:

```bash
node -e "const fs=require('fs'), p='.env', s=fs.readFileSync(p,'utf8'); if(/^SECRET_KEY_B64=.+/m.test(s)) throw Error('La clave ya existe; no se reemplazará'); const k=require('crypto').randomBytes(32).toString('base64'); fs.writeFileSync(p, /^SECRET_KEY_B64=/m.test(s)?s.replace(/^SECRET_KEY_B64=.*$/m,'SECRET_KEY_B64='+k):s+'\\nSECRET_KEY_B64='+k+'\\n', {mode:0o600}); fs.chmodSync(p,0o600);"
```

Conserva la clave por separado de la base de datos y Git, con una copia protegida: perderla impide recuperar los valores cifrados. Sustituirla no recifra los secretos existentes; todavía no hay rotación automatizada. Usa únicamente secretos sintéticos durante el desarrollo. La interfaz permite crear, reemplazar o eliminar valores y sólo muestra metadatos enmascarados; no proporciona lectura en claro.

Un usuario puede tener varios roles y recibe la unión de permisos de los roles activos. El rol protegido de superadministrador tiene todos los permisos actuales y futuros. La API calcula los permisos en cada solicitud, deniega por defecto y evita dejar el sistema sin superadministrador activo. Para impedir escaladas, un usuario no superadministrador sólo puede asignar permisos que ya posea y modificar cuentas cuyos permisos no excedan los suyos. Los cambios de permisos se reflejan en la navegación durante la siguiente actualización de sesión (hasta 15 segundos); la API los aplica inmediatamente. El restablecimiento de contraseña y la desactivación revocan las sesiones del usuario. Las sesiones se identifican mediante un UUID aleatorio público independiente de la cookie, que no se devuelve a la interfaz.

Los permisos actuales se limitan a `users.read/create/edit`, `roles.read/create/edit`, `sessions.read/revoke`, `audit.read` y `secrets.read/create/edit/delete`. La auditoría registra metadatos de operaciones y fallos sin guardar contraseñas, valores de secretos ni cookies. No se proporciona exportación ni se afirma que la bitácora sea inmutable. Para probar, sigue los comandos del apartado B01; las pruebas B02 utilizan datos sintéticos y limpian sus registros de prueba identificados.

## B03: dashboard y colector

La descripción siguiente documenta la entrega B03. B04 amplía posteriormente el colector y requiere también `hardware.py`; consulta el apartado B04 para el comportamiento vigente.

La migración `Metrics1700000000004` agrega fuentes, muestras y preferencias, e incorpora `metrics.read`, `metrics.export` y `metrics.preferences`. Ejecuta `npm run build && npm run migrate` en `apps/api` antes de reiniciar la API. Se requiere `METRICS_AGENT_KEY` aleatoria y privada de al menos 32 caracteres en el `.env` local ignorado por Git; si falta, la API rechaza la ingestión. Puede generarse sin imprimirla:

```bash
node -e "const fs=require('fs'),p='.env';let s=fs.readFileSync(p,'utf8');if(/^METRICS_AGENT_KEY=.+/m.test(s))throw Error('Ya existe');s+='\\nMETRICS_AGENT_KEY='+require('crypto').randomBytes(32).toString('hex')+'\\n';fs.writeFileSync(p,s,{mode:0o600});"
```

Abre http://127.0.0.1:4200 e inicia sesión. Sin fuente, el dashboard muestra un estado vacío. Cada fuente identifica el nombre configurado, hostname y tipo real o sintético; no se identifica esta computadora como rcserverdev. La antigüedad mayor de 90 segundos se indica como desactualizada. La gráfica muestra promedios por intervalos y deja huecos entre períodos sin muestras; el eje derecho representa la carga. La exportación devuelve muestras individuales del rango con fuente, clase y marcas de tiempo. Los permisos se asignan mediante roles y se aplican en el servidor. WebSocket vuelve a comprobar la sesión y permisos cada 15 segundos; sus mensajes sólo notifican cambios, y las consultas vuelven a autorizarse.

El colector Python 3 sólo lee `/proc/stat`, `/proc/meminfo`, `/proc/uptime` y la carga del sistema, sin root, paquetes adicionales ni ejecución de comandos. Lee CPU durante un segundo y programa un ciclo cada 30 segundos. Conserva una cola local privada con los UUID originales y reintenta en orden, de modo que una respuesta perdida no duplica la muestra. Una muestra fallida incluye estado y clase del error, sin valores inventados. Durante la recuperación, los avances de la cola se guardan cada 20 envíos y al terminar una entrega parcial o producirse un error de envío; tras un corte abrupto pueden reenviarse muestras con el mismo UUID, que la API deduplica. Mantén una sola instancia por cola; una identidad de fuente conserva su hostname y tipo. El agente descarta de su cola las muestras que ya superaron los 90 días e informa el descarte; la API rechaza las que lleguen fuera de esa retención.

Para una prueba aislada local, configura variables en la terminal sin incluir el secreto en el historial ni mostrarlo en pantalla. Esta ejecución lee el equipo donde se inicia, no rcserverdev:

```bash
read -rs -p 'Clave del colector: ' METRICS_AGENT_KEY; echo
export METRICS_AGENT_KEY METRICS_SOURCE=equipo-desarrollo METRICS_KIND=real
export METRICS_QUEUE="$HOME/.rc-homelab-equipo-desarrollo.json"
python3 apps/agent/collector.py
```

Detén el colector con Ctrl+C. No lo inicies durante pruebas que deban usar exclusivamente datos sintéticos. Para medir rcserverdev, Carlos debe copiar manualmente `apps/agent/collector.py` al servidor y transferir la clave por un canal seguro, fuera de Git. El proceso debe ejecutarse allí como usuario sin privilegios con `METRICS_SOURCE=rcserverdev`, `METRICS_KIND=real` y una cola privada. La API local escucha únicamente en loopback: se necesita un transporte autenticado y cifrado configurado manualmente, por ejemplo un túnel SSH inverso iniciado desde el equipo de desarrollo hacia el servidor, que enlace un puerto de loopback del servidor con `127.0.0.1:3000` del equipo de desarrollo. Esto presupone un extremo SSH accesible y autorizado; no se ha configurado ni probado. Establece `METRICS_API` al extremo loopback del túnel y arranca el mismo script manualmente. Nunca envíes la clave por HTTP a través de una red sin cifrar. No se instala servicio, no se conecta automáticamente al servidor y no se modifica su configuración. El colector puede operar sólo mientras la API o el túnel estén disponibles; acumula muestras durante interrupciones.

La retención elimina muestras anteriores a 90 días al iniciar la API y después cada hora. Las consultas agrupan sobre muestras indexadas en períodos de 30 segundos a 6 horas según el rango; no reducen anticipadamente la retención. La limpieza requiere que la API esté en ejecución; tras una parada se ejecuta al reiniciar. Se conservan las identidades de fuentes. B03 no instala un scheduler de sistema. Apache ECharts 6.1.0 y ws 8.23.4 se registran en los lockfiles; ws declara compatibilidad con Node >=10 y se usa con Node 22 del proyecto.

Verificación: `python3 -m unittest discover -s apps/agent -v`, `npm run build && npm test` en `apps/api` con API y frontend activos, y `npm test -- --watch=false && npm run build` en `apps/web`. Las pruebas de integración crean y limpian datos sintéticos identificados en `rc_homelab_dev`. No prueban el servidor remoto ni sustituyen la revisión gráfica. Referencia de diseño: [buenas prácticas de dashboards de Grafana](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/), aplicadas como criterios de jerarquía y legibilidad sin copiar la interfaz.

## B04: hardware, almacenamiento, red y procesos

Estado: APROBADO por Carlos. B04 amplía el mismo colector y la misma cola de B03: se necesitan **ambos** archivos `apps/agent/collector.py` y `apps/agent/hardware.py` en el equipo observado. No iniciar otro colector para la misma fuente y cola. Las migraciones `Hardware1700000000005` y `HardwareChanges1700000000006` agregan observaciones y cambios asociados a las muestras existentes; aplicar con `npm run build && npm run migrate` en `apps/api`. Añaden `hardware.read`; para navegar a las pantallas también se necesita `metrics.read`. Los intentos de acceso denegado se registran mediante la auditoría de B02, sin registrar el contenido de la muestra ni la clave.

El ciclo general continúa cada 30 s. Lee `/proc` y `/sys`, y consulta `lsblk` y `findmnt` con argumentos fijos y tiempo limitado. Para LVM y SMART invoca exclusivamente los cinco scripts autorizados mediante `sudo -n`, sin argumentos; no ejecuta órdenes indicadas por el usuario. Los discos sin script autorizado se indican como no disponibles. SMART se guarda en caché durante una hora por disco, con tiempo máximo por consulta y un presupuesto por ciclo; un disco pendiente se consulta en un ciclo posterior. El inventario y LVM se intentan cada ciclo. Los primeros contadores o los reiniciados no producen tasas hasta la siguiente muestra válida. Los valores de capacidad se expresan en GiB y las tasas en KiB/s; el sistema de archivos y las capas físicas/LVM se presentan por separado y no se suman entre sí. El listado admite hasta 512 procesos accesibles, ordenados por CPU y memoria, e indica el total visible. Sólo se guarda nombre, PID, estado, CPU y memoria residente: no se leen argumentos ni entornos de procesos.

Cada observación conserva fuente, tipo, hora observada, hora recibida y errores; el historial y los cambios dependen de la muestra B03 y se eliminan con ella tras 90 días. Las gráficas reducen el histórico seleccionando una muestra por intervalo para mostrarlo y dejan huecos cuando faltan datos. Los cambios de montaje y de indicadores SMART o inventario se guardan sin interpretar una consulta fallida como una desaparición. Las señales SMART incluyen estado, bits de salida, atributos ATA y avisos NVMe disponibles; no constituyen un diagnóstico. No se ejecutan pruebas SMART ni acciones de escritura.

Herramientas ausentes, sensores inválidos y errores de permisos aparecen como ausencia o error, nunca como cero. La lectura de SMART suele requerir acceso específico al dispositivo y a sus operaciones de consulta, y LVM puede requerir acceso a metadatos y dispositivos: los requisitos exactos dependen del kernel, controlador y distribución. El colector no otorga permisos ni usa acceso general a root. Utiliza `sudo -n` exclusivamente para los cinco scripts autorizados; si faltan o se rechaza el acceso, muestra la consulta como no disponible. La comprobación inicial encontró permisos insuficientes; Carlos instaló posteriormente cinco consultas limitadas de solo lectura, documentadas en `ops/b04-readonly/INSTRUCCIONES.md`. Se verificaron LVM y SMART reales y la recepción de una muestra. La cuenta conserva una regla administrativa previa con contraseña; la regla nueva sin contraseña sólo cubre los cinco scripts sin argumentos.

La ejecución remota temporal utiliza el túnel SSH autorizado de B03 y conserva la cola anterior. No es un servicio: si termina el proceso o el túnel, los datos quedan desactualizados y habrá que reanudarlo manualmente con la misma identidad, cola privada y transporte cifrado, como se describe en B03. No iniciar la prueba local B03 con `METRICS_SOURCE=rcserverdev`: el agente siempre lee el equipo donde se ejecuta. Las preferencias existentes se conservan; en el dashboard usa **Personalizar** para activar temperatura CPU, almacenamiento y salud de discos si no aparecen.

Para verificar: `python3 -m unittest discover -s apps/agent -v`; en `apps/api`, `npm run build && npm test` con API y frontend activos; en `apps/web`, `npm test -- --watch=false && npm run build`. Se emplean datos sintéticos en las pruebas y se limpian sus registros identificados. Revisión manual: abrir http://127.0.0.1:4200, iniciar sesión y recorrer Hardware, Almacenamiento, Red del host y Procesos; revisar la fuente y antigüedad, estados SMART/LVM, filtros, histórico, temas y pantalla estrecha. En Inicio activar los widgets nuevos y comprobar que la configuración persiste. No se dispone de capturas ni prueba gráfica automatizada porque el host del navegador integrado no estaba disponible.

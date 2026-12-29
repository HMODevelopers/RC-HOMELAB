# Estado del proyecto — 28/12/2026

- Definición funcional: decisiones de alcance y diseño registradas en los documentos de este paquete.
- Aplicación: B01 aprobado; B02 aprobado por Carlos. B03 aprobado por Carlos; B04 APROBADO por Carlos; B05–B14 no iniciados.
- B02 concluido y aprobado. Carlos autorizó B03 completo el 27/12/2026.
- Revisión visual de B01: Carlos indicó que revisó todo y está conforme; aprobó explícitamente el bloque.
- No se ha creado ni verificado ningún repositorio remoto, ni realizado despliegue.
- Repositorio propuesto: HMODevelopers/rc-homelab, privado; confirmar disponibilidad antes de crearlo.
- Versiones de dependencias: registradas en los archivos de bloqueo y en el registro de B01.
- Decisiones operativas pendientes: credenciales y política Cloudflare Access para despliegue, endpoints de salud reales, rutas locales de desarrollo, límites del agente y modelo de terminal, política final de retención ante agregaciones.
- Responsable de aprobación: Carlos Lafarga.
- Actualización de entorno autorizada por Carlos: frontend y API locales; conexión exclusiva a `rc_homelab_dev` en `192.168.1.12`. Docker Compose queda para despliegue posterior. Credenciales fuera de Git; cuenta limitada pendiente de creación.
- Carlos autorizó mantener temporalmente la cuenta root exclusivamente para `rc_homelab_dev` hasta el final y reemplazarla después por una cuenta limitada. Carlos creó la base; conexión confirmada a MariaDB 10.11.15.
- B01 APROBADO por Carlos: Angular, NestJS, sesión por cookie, bootstrap interactivo, shell y migraciones implementados. Administrador creado por Carlos y acceso visible en su captura. Ambas compilaciones pasan. Pruebas API: dos pasan a través del proxy local, incluyendo flujo con usuario sintético, expiración, logout y límite de intentos. Pruebas Angular: cinco pasan, incluyendo persistencia de tema y contracción del menú en entorno de pruebas. Carlos revisó y aprobó el bloque; el navegador integrado del agente no estuvo disponible, por lo que no se dispone de evidencia visual automatizada.
- El servidor MariaDB usa zona horaria MST; se corrigió la inserción de nuevas fechas para usar UTC. La migración `NormalizeBootstrapUtc1700000000001` corrigió el único registro de bootstrap previamente identificado y se verificó su resultado.
- Carlos reportó que la interfaz quedaba en «Comprobando sesión». Se añadieron notificaciones de cambio para los resultados asíncronos en Angular y un límite de 10 segundos para las solicitudes; compilación y pruebas de frontend pasan, incluyendo redirección sin sesión y presentación de errores. Carlos mostró la sesión iniciada después de la corrección.
- Carlos solicitó mejorar el diseño. Se consultaron referencias de TailAdmin y CoreUI y se rediseñaron el acceso, la navegación y la página inicial con datos de cuenta y sesión, sin añadir telemetría simulada. Carlos indica que revisó todo y está conforme.
- Angular 21.2.28/CLI 21.2.34, Node 22.22.1, TypeScript 5.9.3, TypeORM 1.1.4, MariaDB 10.11.15, Tailwind 4.3.5, Lucide 1.96.0. Tras actualizar TypeORM, `npm audit` de API informa cero vulnerabilidades y la integración vuelve a pasar. Instalación frontend usa `--legacy-peer-deps` por error de resolución de npm. `npm audit --omit=dev` del frontend informó cero hallazgos; la auditoría completa reporta 18 en herramientas de desarrollo, incluidos cinco altos. `npm audit fix` no los resolvió; npm propone Angular 22, incompatible con el Node instalado. Pendiente resolver con versiones compatibles, sin actualizar herramientas globales.

## Registro de decisiones
- D01: servidor personal único; acceso local y remoto Cloudflare; múltiples usuarios y permisos; administración Docker/Compose.
- D02: aprobar GitHub, editor Compose, variables de entorno, actualización/reconstrucción, terminal web, historial de despliegues y dominios Cloudflare.
- D03: métricas cada 30 s, retención 90 días, umbrales, SMART, HTTP/TCP, dispositivos, procesos, exportación y widgets personalizables.
- D04: aprobar las diez capacidades de respaldos; almacenamiento externo sólo compatibilidad futura.
- D05: notificaciones Telegram y correo como integración posterior; web/navegador prioritario. Mantener bot actual. Consultas y operaciones Telegram aprobadas para etapa posterior.
- D06: roles personalizables, sesiones, intentos fallidos, auditoría, secretos aprobados. No MFA obligatorio, reautenticación, gestión UFW/SSH, restricción IP, tokens de integración, exportación de auditoría ni modo emergencia.
- D07: excluir todo módulo general de mantenimiento Ubuntu; administración de tareas específicas de backup y Docker sigue aprobada.
- D08: claro/oscuro, azul tecnológico, Roboto, Lucide, sidebar colapsable, densidad amplia, bordes moderados.
- D09: desarrollo local VS Code/Codex; despliegue posterior. Entrega vertical y revisión de Carlos antes de continuar.
- D10: arquitectura/orden detallado de bloques en este paquete son propuestas de implementación, no evidencias de ejecución.

## Registro de avance (actualizar por bloque)
| Bloque | Estado | Pruebas | Aprobación |
|---|---|---|---|
| B01 | APROBADO | API: 2 aprobadas; Angular: 5 aprobadas; revisión visual informada por Carlos | Aprobado explícitamente por Carlos |
| B02 | APROBADO | API: 7 pruebas aprobadas; frontend: 21 pruebas aprobadas; revisión gráfica y funcional informada por Carlos | Aprobado explícitamente por Carlos |
| B03 | APROBADO | API 8, frontend 25 y agente 4 aprobadas; revisión visual por Carlos | Aprobado explícitamente por Carlos |
| B04–B14 | NO INICIADO | Sin ejecutar | Pendiente |

B02: implementadas las pantallas y API de usuarios, roles, permisos, sesiones, auditoría y secretos cifrados; migraciones `Administration1700000000002` y `SessionPublicIds1700000000003` aplicadas en la base autorizada. Compilaciones de API y frontend correctas; API: 7 pruebas aprobadas, incluida integración sintética y regresión B01; frontend: 21 pruebas aprobadas en jsdom. Carlos informó que terminó y aprobó la revisión gráfica. El navegador integrado del agente no estuvo disponible: no hay evidencia automatizada de escritorio, móvil ni de ambos temas, y no se atribuyen a Carlos pruebas concretas no mencionadas. Carlos informó posteriormente que todo está revisado y aprobado; B02 queda APROBADO. `npm audit --omit=dev` en API: 0 vulnerabilidades; auditoría completa frontend: 18 (13 moderadas, 5 altas), principalmente herramientas de desarrollo; npm propone Angular 22 para algunas correcciones, sin aplicar cambios mayores. Clave de secretos local en `.env` ignorado por Git; copia protegida y política de rotación pendientes antes de despliegue. La cuenta MariaDB limitada sigue pendiente antes de despliegue.

Correcciones posteriores: el inicio de sesión bloquea la fila del usuario durante la comprobación y creación de la sesión, coordinándose con el restablecimiento y la desactivación. Las operaciones administrativas y sus eventos de auditoría se confirman en la misma transacción. Las pruebas incluyen una carrera de contraseña y la reversión ante fallo de auditoría. El menú móvil se cierra al navegar. La suite completa de API pasó (7 pruebas) y frontend pasó (10 pruebas).

Se reforzó la protección de cuentas que conservan roles privilegiados inactivos; la prueba de integración verifica que un usuario con menos privilegios no puede restablecerlas ni desactivarlas. Se añadieron pruebas de carga, vacío y error del frontend, y el estado de error ofrece reintento sin presentarse como lista vacía. API: 7 pruebas aprobadas; frontend: 16 pruebas aprobadas.

Se corrigió el manejo de respuestas fuera de orden al cambiar de sección y el cierre de formularios durante cargas asíncronas. Los formularios descartan sus valores al cerrarse. Compilación de frontend y 15 pruebas aprobadas, incluidas pruebas de estas condiciones.

Los diálogos administrativos gestionan el foco de teclado, lo mantienen dentro del diálogo, cierran con Escape y lo devuelven al control que los abrió. Se verificó el comportamiento en jsdom; permanece pendiente la comprobación visual y de teclado en un navegador real. Frontend: 16 pruebas aprobadas.

Carlos señaló que el diseño de B02 seguía sin verse bien. Se rediseñaron las cabeceras, filtros, tablas, estados, acciones y diálogos administrativos, y se corrigió el menú para resaltar exclusivamente la sección activa. Se cambió el estilo compartido de navegación de B01 para corregir ese defecto; la compilación y la regresión frontend (17 pruebas) pasan. En ese momento estaba pendiente la revisión visual; Carlos la aprobó posteriormente.

Carlos solicitó que las tablas administrativas se expandan con el ancho del monitor. Se eliminó el límite máximo del área administrativa; el contenido ocupa el ancho disponible y las tablas conservan desplazamiento horizontal en pantallas estrechas. Carlos aprobó posteriormente la revisión gráfica.

Carlos solicitó aplicar también a Inicio el ancho adaptable al monitor. Se eliminó el límite máximo del contenedor compartido; las tarjetas conservan sus ajustes responsive. Carlos aprobó posteriormente la revisión gráfica.

Carlos solicitó agrupar las acciones en un desplegable y mejorar los modales y la alineación. Cada fila dispone ahora de un botón solo con icono y un menú con acciones etiquetadas, cierre exterior o con Escape y navegación por teclado. Se reorganizaron los modales de formulario y detalle para temas claro y oscuro y pantallas estrechas. Compilación y 19 pruebas frontend aprobadas; Carlos aprobó posteriormente la revisión gráfica.

Carlos solicitó agrupar el cierre de sesión bajo el botón con el nombre de usuario y colocar el colapso junto al menú lateral. Se revisaron las referencias de TailAdmin y CoreUI y se ajustó el shell compartido de B01: menú de cuenta con cierre de sesión y control de colapso en el borde lateral. La compilación y 21 pruebas frontend pasan, incluidas pruebas de salida, Escape, foco y colapso. La comprobación visual en navegador queda pendiente por indisponibilidad del host integrado.

Carlos precisó que el control de colapso debe situarse antes de las migas de navegación en la barra superior. Se trasladó allí en escritorio; en móvil se conserva el botón de apertura del menú. Carlos aprobó posteriormente la revisión gráfica.

Carlos informó: «revisión gráfica lista quedó aprobada». En ese momento se registró exclusivamente la aprobación visual y B02 pasó a EN REVISIÓN; Carlos aprobó posteriormente el bloque completo.

Carlos confirmó «todo está aprobado y revisado»: B02 queda APROBADO. No se autoriza iniciar B03 con esta aprobación; esperar instrucción expresa. Los pendientes de despliegue y avisos de dependencias siguen documentados.

## B03 — EN REVISIÓN (27/12/2026)
Carlos autorizó el bloque completo. Se implementaron el colector Python de solo lectura, ingestión autenticada, entidades y migración TypeORM `Metrics1700000000004`, muestras indexadas, retención de 90 días, agregación por consulta, permisos `metrics.read/export/preferences`, preferencias por usuario, exportación CSV/JSON y notificaciones WebSocket con comprobación de sesión. El dashboard identifica fuente, hostname, tipo, antigüedad y errores, dispone de widgets configurables y gráficos ECharts. No hay despliegue ni conexión automática a otros servicios del servidor; para observar rcserverdev Carlos deberá ejecutar el colector allí mediante un canal seguro configurado manualmente. Las pruebas eliminan sus datos sintéticos. La API y el frontend escuchan en 127.0.0.1, puertos 3000 y 4200.

Verificaciones reales: migración aplicada en `rc_homelab_dev`; compilaciones API y Angular correctas; suite API 8/8 incluyendo regresión B01/B02, permisos, intervalos, deduplicación, exportación, preferencias, retención, reconexión y revocación WebSocket; integración Python con muestra sintética y reintento aprobada; frontend 24/24; agente 4/4; frontend HTTP 200 y API sin sesión 401. Navegador integrado inaccesible: no se verificaron visualmente temas, pantalla móvil, teclado ni gráficas en navegador real. En esa verificación inicial no se ejecutaron el colector remoto ni el túnel; véase la conexión temporal posterior. La retención se ejecuta al iniciar la API y cada hora mientras está activa; los agregados se calculan al consultar sin borrar muestras antes de 90 días.

Pendientes: revisión funcional y visual por Carlos con muestras autorizadas, ambos temas, escritorio y móvil, estados vacíos/error/desactualizado, personalización y exportación; revisión del colector y túnel temporales autorizados posteriormente. Persisten los pendientes de seguridad B01/B02: sustituir root por cuenta limitada antes del despliegue, proteger y respaldar la clave de secretos, definir rotación y política HTTPS/CSRF/Cloudflare. Auditoría frontend completa previa: 18 hallazgos de desarrollo; se mantiene sin actualización mayor. No se han realizado commits ni push. Decisión y siguiente paso: Carlos revisa B03 y comunica ajustes o aprobación; no iniciar B04 antes de su aprobación explícita.


### Conexión temporal autorizada por Carlos
Carlos autorizó expresamente la conexión SSH y ejecución temporal del colector en `rcserverdev` el 27/12/2026. Se comprobó el hostname, Python 3.12.3 y el usuario no root `carlos_dev`. Se copió el colector a un directorio privado temporal bajo `/tmp` y se abrió un túnel SSH inverso de loopback; no se instaló ningún servicio ni se modificó configuración del servidor. La clave se suministró por SSH sin almacenarla en el servidor. La base de desarrollo recibió dos muestras reales consecutivas, identificadas como `rcserverdev`, ambas con estado correcto y separadas por 30,001 segundos. Esta ejecución y su túnel dependen de las sesiones SSH y son temporales; al detenerlas cesará la actualización. La cola temporal no es una instalación persistente. B03 continúa EN REVISIÓN y no se ha aprobado B04.

### Ajuste visual de B03 solicitado por Carlos
La captura de Carlos mostró tarjetas demasiado anchas y una gráfica sin puntos visibles. Se reorganizaron las cinco métricas, la franja de fuente y estado, las acciones y la gráfica, conservando ancho adaptable, temas, Lucide y preferencias. La gráfica convierte los promedios decimales de MariaDB, muestra puntos aislados y ajusta el eje temporal al intervalo elegido; cuando sólo existe un agregado informa que el histórico aún está creciendo. Se comprobó en MariaDB que las muestras de rcserverdev seguían llegando. Almacenamiento/hardware, servicios y contenedores siguen en B04, B05 y B06 respectivamente; no se han añadido datos ficticios. La revisión visual en navegador sigue pendiente de Carlos. La compilación pasa con avisos de presupuesto: bundle inicial 537,38 kB frente a 500 kB y estilos del dashboard 6,24 kB frente a 4 kB.

Carlos observó que la leyenda de CPU, RAM, swap y carga se superponía a las horas del eje horizontal. Se colocó la leyenda al pie y se reservó espacio adicional para el eje y sus etiquetas; la compilación del frontend pasa con los avisos de presupuesto ya registrados. Pendiente revisión visual de Carlos en escritorio y móvil. B03 continúa EN REVISIÓN.


### Aprobación de B03
Carlos confirmó «ok, si se mira muy bien esta aprobado» después de revisar el ajuste de la leyenda. B03 queda APROBADO. La revisión visual automatizada no estuvo disponible y no se atribuyen a Carlos pruebas concretas que no haya mencionado. La conexión del colector a rcserverdev sigue siendo temporal. Los pendientes previos de seguridad y despliegue permanecen. B04 no se inicia sin autorización explícita de Carlos. No se ha realizado commit ni push.


## B04 — EN REVISIÓN (28/12/2026)
Carlos autorizó B04 completo. Se amplió el colector B03 y se implementaron ingestión validada, observaciones, cambios, permisos, pantallas y widgets de hardware, almacenamiento, red y procesos. Migraciones `Hardware1700000000005` y `HardwareChanges1700000000006` aplicadas en `rc_homelab_dev`. Las observaciones y cambios comparten la retención B03 de 90 días. Las denegaciones se auditan. Detalles, contratos y limitaciones: `docs/bloques/B04.md` y README B04.

Verificación: agente 10/10; API 10/10, incluida regresión B01–B03 y pruebas B04; frontend 29/29; compilaciones correctas con avisos de presupuesto. Frontend HTTP 200 y consulta hardware sin sesión HTTP 401. La ejecución temporal de `rcserverdev` como `carlos_dev` sustituyó la instancia B03 y conservó su cola pendiente; una sola instancia activa, túnel SSH inverso de loopback y muestras reales recibidas. En la observación comprobada hubo 13 sensores, 2 discos, 47 montajes, 22 interfaces y 229 procesos; las tasas de red y CPU por proceso estaban disponibles. Tras el reinicio final, dos observaciones consecutivas distaron 30,001 s; se verificó un sensor de CPU identificable y el montaje raíz para los widgets. SMART y LVM devolvieron errores de consulta, sin causa exacta confirmada ni ampliación de permisos. No se hizo prueba SMART destructiva ni se alteraron servicios o configuraciones.

Pendiente: revisión visual y funcional de Carlos, incluidos temas, móvil, gráficos, widgets y datos ausentes. El navegador integrado no estuvo disponible y no hay capturas automatizadas. Siguen los pendientes de seguridad anteriores: sustituir root de MariaDB antes de despliegue, custodiar y respaldar la clave de secretos, definir rotación y política HTTPS/CSRF/Cloudflare; se mantienen los avisos de dependencias frontend de desarrollo. Decisión y siguiente paso: Carlos revisa B04 y comunica ajustes o aprobación; no avanzar a B05. No se realizaron commit ni push.

### Ajuste de navegación solicitado por Carlos
Carlos señaló que el menú mezclaba las opciones sin una organización coherente. Se reorganizó en General, Monitoreo y Administración: las opciones de infraestructura aparecen juntas antes de las administrativas, respetando permisos, estado activo y el modo contraído. Se añadieron etiquetas accesibles, separación visual y desplazamiento en pantallas bajas. Compilación correcta y frontend 31/31; siguen los avisos de presupuesto. La revisión gráfica de Carlos en escritorio y móvil queda pendiente y B04 continúa EN REVISIÓN.

Carlos preguntó por las consultas LVM no disponibles. Se ejecutaron `pvs`, `vgs` y `lvs` como `carlos_dev` mediante SSH autorizado: las tres informaron permiso denegado al abrir `/run/lock/lvm/P_global:aux`. Esto confirma una limitación de acceso para esa consulta; no demuestra una falla de los discos. No se modificaron permisos ni configuración. La interfaz aún debe explicar el error con lenguaje claro; B04 permanece EN REVISIÓN.

### Acceso LVM y SMART — intervención administrativa pendiente
Carlos autorizó preparar acceso mínimo para consultas LVM/SMART. En `rcserverdev`, `pvs`, `vgs` y `lvs` normales fallan al abrir el bloqueo LVM; con `--readonly` terminan con código 0 pero informan permiso denegado en `/dev/mapper/control`, por lo que no se interpreta la salida vacía como válida. `smartctl -a` informa permiso denegado para `/dev/sda` y `/dev/sdb`. `sudo -n -l` requiere contraseña. No se han instalado permisos ni se han cambiado dispositivos o configuración.

Se prepararon cinco scripts de rutas y argumentos fijos, una regla sudoers sin argumentos y la integración opcional del colector. Archivos y bloque administrativo exacto en `ops/b04-readonly/INSTRUCCIONES.md`; la regla preparada pasó `visudo -c -f` sin activarla. Los ejecutables de destino y los directorios de instalación comprobados pertenecen a root. Agente 15/15, frontend 32/32, API y regresión 10/10; compilación frontend correcta con avisos previos de presupuesto. Los archivos están preparados en un directorio temporal privado del servidor. Falta que Carlos ejecute el bloque administrativo en su terminal y, después, verificar permisos efectivos, datos LVM/SMART reales, recepción y regresión. B04 permanece EN REVISIÓN.


### Acceso LVM y SMART — instalado y verificado
Carlos ejecutó la instalación autorizada. Los cinco scripts `/usr/local/sbin/rc-homelab-{pvs,vgs,lvs,smart-sda,smart-sdb}` son root:root 0755 y coinciden con los hashes revisados; `/etc/sudoers.d/rc-homelab-b04` es root:root 0440. La sintaxis del archivo preparado se verificó con `visudo`; el sistema cargó la regla. En una nueva sesión SSH, `sudo -k -n` permitió los cinco comandos exactos y rechazó un argumento adicional y `/usr/bin/true`. Existía una regla administrativa general previa para `carlos_dev` protegida por contraseña; no se creó ni se modificó.

La consulta real devolvió 1 volumen físico, 1 grupo y 2 volúmenes lógicos; se recibieron capacidad y espacio libre, estado, temperatura, horas y atributos SMART de ambos discos. Una muestra puntual real se envió por el túnel y quedó registrada en `rc_homelab_dev`; algunos atributos históricos no son cero y requieren revisión, sin concluir diagnóstico. La instancia temporal conservó y recuperó en orden la cola previa de unas nueve horas; se guardan progresos cada 20 entregas y al fallar, con deduplicación por UUID. La muestra puntual se envió mientras avanzaba la cola. Una vez vacía, las muestras periódicas incorporaron LVM y SMART con intervalo observado de 30,001 s. No se realizaron pruebas destructivas ni cambios a volúmenes, servicios o firewall.

El colector integrado, las etiquetas de usuario y el procedimiento de reversión están documentados; agente 16/16, frontend 32/32, compilación correcta con avisos de presupuesto. La regresión API pasó 10/10 con el cambio de cola. Pendiente la revisión visual de Carlos. B04 continúa EN REVISIÓN.


### Validación final B04 — consultas autorizadas
Carlos solicitó utilizar exclusivamente los cinco scripts instalados para LVM y SMART. El colector se ajustó para invocarlos mediante `sudo -n` sin argumentos, sin recurrir a las herramientas directamente; un disco fuera de las dos rutas autorizadas se muestra sin consulta SMART disponible. Se valida la coherencia del JSON y el código de salida SMART; el detalle del disco presenta los indicadores de fallo con nombres comprensibles. Los cinco comandos respondieron correctamente mediante SSH. La instancia temporal fue sustituida conservando su cola y se observó una única instancia.

Las muestras reales persistidas indican 1 volumen físico, 1 grupo con 891,2 GiB totales y 491,2 GiB disponibles, 2 volúmenes lógicos y lecturas SMART de ambos discos, con temperaturas, horas e indicadores. Los valores brutos históricos distintos de cero se presentan para revisión, sin diagnóstico automático. Compilación frontend correcta con avisos de presupuesto; agente 17/17, API 10/10, frontend 34/34. Las pruebas de componentes usan datos sintéticos; el host del navegador integrado no estuvo disponible, por lo que Carlos debe verificar visualmente las pantallas con datos reales. No se ampliaron permisos ni se modificaron discos o servicios. B04 sigue EN REVISIÓN.


### Aprobación de B04
Carlos confirmó «quedó aprobado». B04 queda APROBADO. Se mantienen los pendientes de seguridad y despliegue ya registrados, así como las limitaciones documentadas del colector temporal y de los dispositivos SMART autorizados. La aprobación de B04 no autoriza iniciar B05: esperar una instrucción expresa. No se han realizado commit ni push.

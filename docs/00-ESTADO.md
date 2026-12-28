# Estado del proyecto — 27/12/2026

- Definición funcional: decisiones de alcance y diseño registradas en los documentos de este paquete.
- Aplicación: B01 aprobado; B02 aprobado por Carlos. B03 aprobado por Carlos; B04–B14 no iniciados.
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

# Estado del proyecto — 27/12/2026

- Definición funcional: decisiones de alcance y diseño registradas en los documentos de este paquete.
- Aplicación: B01 implementado y en validación; migraciones y pruebas disponibles. B02–B14 no iniciados.
- Bloque autorizado para iniciar cuando Carlos ejecute el prompt: B01.
- B02–B14: NO INICIADO; bloqueados hasta aprobación explícita del bloque anterior.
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
| B02–B14 | NO INICIADO | Sin ejecutar | Pendiente |

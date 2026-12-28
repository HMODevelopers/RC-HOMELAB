# Arquitectura técnica propuesta

Monorepositorio apps/web Angular, apps/api NestJS, apps/agent Python; packages/contracts sólo cuando sea necesario compartir esquemas; infrastructure/docker, systemd y nginx; docs y scripts. Angular, NestJS y, cuando corresponda, Python se ejecutan localmente. MariaDB existente en 192.168.1.12 aloja la base exclusiva rc_homelab_dev, con usuario limitado; puerto 3306 por verificar. Docker Compose se reserva para el despliegue posterior y no es requisito local. TypeORM migraciones explícitas. Angular CDK/Tailwind, Roboto, Lucide, ECharts. REST/OpenAPI y WebSocket para datos en vivo; separar consulta histórica del flujo en tiempo real. Versiones se fijarán tras verificar compatibilidad en B01.

Usuario → Angular → API NestJS → MariaDB. API → agente local por canal interno autenticado, no publicado; agente → Docker / sensores / scripts autorizados. Cloudflare Access y Tunnel como frontera remota propuesta; no exponer MariaDB ni agente a Internet. UI y API no root ni socket Docker. El agente tiene permisos mínimos para cada operación; cualquier permiso Docker de alto impacto se considera privilegiado y se separa de la API general.

## Contratos
- API versionada, DTO validados y errores uniformes sin información sensible; paginación y filtros en listados.
- Operaciones asíncronas con id, actor, recurso, operación, progreso, resultado, idempotencia y trazabilidad.
- Comandos del agente tipados y de lista permitida, no shell strings ni interpolaciones. Montajes y paths validados con raíces permitidas. Prohibir confiar en Compose de origen no revisado; validar publicación y capacidades sensibles, host mounts y privilegios; exigir autorización reforzada por permisos y confirmación normal.
- Cada acción valida recurso y permiso. Usar timeouts, límites de mensajes y concurrencia; no leer Docker env en claro a clientes.
- Adapter simulado para desarrollo identificado, y adapter real probado en entorno aislado. Los resultados simulados nunca se presentan como reales.
- Colector de 30 s: identificar timestamp, fuente, éxito y error. Guardar muestras 90 días y usar agregados para consultas eficientes; cualquier cambio de retención de muestras requiere aprobación.
- Integraciones GitHub/Cloudflare usan credenciales limitadas almacenadas cifradas y nunca retornadas al cliente. El bot existente permanece independiente.

## Operaciones y fallos
Jobs de despliegue/restore separados del request HTTP; un bloqueo de recursos previene conflictos; timeout no equivale a éxito. Conservar manifiesto, commit, versiones y logs redactados. Rollback sólo con precondiciones claras, no garantiza revertir datos. Identificar estado desconocido tras pérdida de conexión y reconciliar antes de reintentar. Terminal web separada y limitada al usuario no root, sin sudo ni socket Docker.

Esta especificación es una propuesta inicial, no describe una instalación efectuada.

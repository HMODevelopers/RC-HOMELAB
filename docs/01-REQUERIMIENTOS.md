# Requerimientos funcionales

## Alcance
Un servidor personal, varios usuarios; sin multitenencia, registro público ni comercialización. Acceso LAN y remoto a través de Cloudflare. Administrar infraestructura específica aprobada; gestión general Ubuntu por SSH.

## RF-AUTH — Acceso
Usuario y contraseña, sesiones activas y revocación, intentos fallidos y límites de intentos, roles y permisos personalizables, auditoría de acciones. Sin MFA obligatorio ni reautenticación obligatoria, sin gestión de IP, SSH, UFW, tokens para integraciones, exportación auditoría, modo de emergencia. Confirmación explícita ordinaria para acciones destructivas. No registro público.

## RF-MON — Monitoreo
Recopilar métricas cada 30 s y conservar 90 días. CPU, RAM/swap, carga, uptime, montajes/discos, red y procesos individuales; SMART, temperaturas, errores y cambios de salud; recursos Docker; servicios HTTP/TCP configurables y dispositivos de red registrados; umbrales y duración; exportar CSV/JSON; dashboard con widgets seleccionables/reordenables. Histórico, estados recientes/no disponible, no confundir falta de muestra con cero ni HTTP 404 con éxito funcional. Inventario limitado a telemetría necesaria; no módulo de inventario general.

## RF-DOCKER — Docker y despliegue
Listar/inspeccionar contenedores, métricas y logs; iniciar, detener, reiniciar, recrear y eliminar con permisos y confirmación; límites y políticas de reinicio gestionados declarativamente cuando requieran recreación. Agrupar proyectos; GitHub, ramas/commits, editor Compose con validación, .env secretos, actualización y reconstrucción, historial y reversión viable (no prometer revertir migraciones automáticamente); imágenes descargar/construir/retirar individualmente cuando no estén en uso, redes y volúmenes administrar/inspeccionar/respaldar; no eliminación de volúmenes inicialmente ni limpieza global Docker. Terminal web restringida y auditada, integración de dominios Cloudflare. Sin comandos arbitrarios en API del agente.

## RF-BACKUP — Respaldos
Reutilizar scripts/timers existentes, mostrar horarios, ejecución, logs, integridad y ocupación. Nuevos planes personalizados (directorios, bases y volúmenes), calendario visual, estado y retención independiente, descarga autorizada, exploración y restauración de versiones, pruebas periódicas aisladas, reportes cumplimiento, Restic snapshots/integridad/retención, protección contra borrado por políticas propias, compatibilidad futura de almacenamiento externo sin activarlo. Restauración destructiva exige confirmación, respaldo previo verificado y auditoría. Controlar conflictos y concurrencia. No generalizar tareas programadas fuera de backups.

## RF-ALERT — Alertas
Centro web y notificaciones de navegador con permiso; reglas/umbrales, niveles crítico/advertencia/información/recuperación, deduplicación, resolución y recuperación, ventanas de mantenimiento, reconocimiento, observaciones y cierre, reportes programados, escalamiento. Notificaciones nuevas Telegram/email diferidas; conservar independientes las existentes. Consultas y operaciones autorizadas Telegram en etapa posterior; respetar destinatario autorizado, confirmación y logs sin credenciales. No se garantiza alerta cuando el servidor completo o Internet falla.

## RF-UI — Diseño
Claro/oscuro, azul tecnológico, Roboto, Lucide, amplio, bordes moderados, sidebar colapsable y responsive; estados vacíos/error/carga/desactualizado, accesibilidad y teclado. No navegación a módulos no implementados.

## Fuera del alcance
Mantenimiento general Ubuntu, actualizaciones, apagado/reinicio servidor, administración systemd/cron general, acceso logs generales del sistema, limpieza global Docker, gestión paquetes, explorador general de archivos, diagnóstico/inventario general y bitácora de mantenimiento. Sin copias remotas por ahora. Las consultas de métricas, logs de contenedores y tareas de backup aprobadas permanecen.

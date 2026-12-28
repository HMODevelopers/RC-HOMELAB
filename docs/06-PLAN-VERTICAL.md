# Plan de implementación vertical

No es una planificación horizontal por capas. Cada fila entrega una función utilizable de extremo a extremo, con migración si aplica, API, interfaz, pruebas y revisión. Los bloques se pueden subdividir en tareas verticales menores si Carlos aprueba. El orden es propuesto, el alcance funcional ya está registrado.

| Bloque | Resultado observable en el navegador |
|---|---|
| B01 | Acceso, sesión y shell con tema real |
| B02 | Usuarios, roles, permisos, sesiones, auditoría y secretos |
| B03 | Dashboard CPU/RAM/uptime, histórico y personalización |
| B04 | Hardware, montajes, discos, SMART, red del host y procesos |
| B05 | Monitoreo HTTP/TCP y dispositivos registrados |
| B06 | Contenedores Docker: consulta, logs y operaciones controladas |
| B07 | Proyectos Compose/GitHub, imágenes, redes, volúmenes y despliegues |
| B08 | Respaldos: tareas, retención, recuperación y Restic |
| B09 | Incidencias y notificaciones web, umbrales y mantenimiento de alertas |
| B10 | Reportes y escalamiento; notificaciones email/Telegram diferidas |
| B11 | Dominios Cloudflare y terminal web (dos subentregas) |
| B12 | Consultas y operaciones Telegram autorizadas |
| B13 | Integración y pruebas de recuperación/regresión en entorno aislado |
| B14 | Despliegue controlado tras aprobación |

## Gate de cada bloque
- Código desde datos hasta pantalla, sin dependencias futuras ficticias.
- Validación funcional, autorización, fallos y regreso de estados.
- Pruebas automatizadas y evidencia real; casos manuales claro/oscuro y responsive.
- Documentación y migraciones reproducibles, secretos omitidos.
- Demostración local, instrucciones de prueba, lista de pendientes.
- Carlos confirma APROBADO antes de siguiente bloque. Si devuelve observaciones, corregir y repetir pruebas; sugerir commit sin ejecutarlo.

Ver fichas individuales en bloques/. No saltar al despliegue ni crear todas las capas/tablas por anticipado.

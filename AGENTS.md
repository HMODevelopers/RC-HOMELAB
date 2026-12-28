# Instrucciones obligatorias para agentes de desarrollo

## Trabajo vertical y revisión humana

- La unidad de entrega es el bloque vertical completo. El agente debe trabajar de forma autónoma y continua hasta satisfacer todos los criterios de aceptación del bloque autorizado. Los avances parciales no constituyen una entrega final. Solo podrá detenerse ante la conclusión del bloque o un impedimento real que requiera intervención del usuario.
- Leer README.md, todos los documentos de referencia de docs/ y el bloque vigente antes de cambiar código. Revisar los archivos existentes y el estado de Git.
- Entregar una funcionalidad usable de extremo a extremo por bloque: migración/entidades cuando corresponda, API y permisos, agente si corresponde, interfaz real, estados de carga/vacío/error, pruebas y documentación.
- No separar el desarrollo en fases globales de base de datos, backend y frontend. Crear sólo la infraestructura transversal mínima necesaria para el bloque vigente. No crear módulos vacíos, tablas futuras ni pantallas simuladas sin indicarlo.
- Trabajar por tareas lineales; no iniciar el siguiente bloque ni ampliarlo sin aprobación explícita de Carlos.
- Al finalizar, dejar el entorno local ejecutable, indicar URL y pasos de prueba, ejecutar verificaciones y entregar evidencia. El usuario revisará visual y funcionalmente.
- Estado de bloque: NO INICIADO → EN DESARROLLO → EN REVISIÓN → APROBADO. No marcar APROBADO por cuenta propia. Fallas o ajustes mantienen el bloque en revisión.
- Corregir defectos del bloque antes de avanzar. Si una modificación posterior exige tocar un bloque aprobado, explicar impacto y probar regresión; no alterar decisiones sin autorización.
- Mantener docs/00-ESTADO.md actualizado: tarea, cambios, pruebas, pendientes, decisión y siguiente paso. Documentar desviaciones y limitaciones.
- No realizar commits ni push sin petición explícita; sugerir mensaje de commit al cierre de cada bloque. No actualizar código o dependencias de otras aplicaciones.

## Seguridad y entorno

- Desarrollo local con datos sintéticos y secretos locales fuera de Git. Se autoriza exclusivamente la conexión a la base de desarrollo rc_homelab_dev en 192.168.1.12. Carlos autorizó temporalmente usar root para esa base; sustituirlo por un usuario limitado antes del despliegue. No conectar otros servicios del Home Lab ni desplegar sin autorización expresa.
- API y frontend sin root ni socket Docker directo. El agente debe aceptar acciones tipadas y autorizadas; no exponer ejecución arbitraria por su interfaz. Terminal web en módulo separado, usuario no root, permisos explícitos y registro de sesión.
- No guardar secretos, tokens, claves privadas, archivos .env reales, dumps ni credenciales en Git, logs o respuestas. Usar placeholders en ejemplos.
- No editar configuraciones de producción, detener contenedores reales, borrar datos, aplicar migraciones sobre producción o alterar bots/timers existentes sin autorización.
- Validar entradas en servidor, aplicar permisos en API y agente, no sólo en interfaz. Confirmar explícitamente operaciones destructivas. No imponer MFA ni reautenticación como requisito; Cloudflare Access es una capa adicional propuesta.
- No construir el módulo general de mantenimiento Ubuntu: está fuera del alcance. Sólo operaciones específicas aprobadas de Docker/respaldos y consultas de monitoreo.
- Utilizar migraciones TypeORM versionadas; synchronize=false fuera de pruebas desechables. No instalar versiones arbitrarias: verificar compatibilidad y registrar las elegidas.
- No declarar funcionalidad probada sin evidencia. Las simulaciones deben ser identificables y nunca presentarse como telemetría real.

## Entrega de cada bloque

1. Objetivo y alcance.
2. Archivos, migraciones y contratos modificados.
3. Comandos de ejecución reproducibles.
4. Resultados de pruebas y fallas conocidas.
5. Recorrido visual para Carlos con escenarios y resultados esperados.
6. Estado EN REVISIÓN, mensaje de commit sugerido y solicitud explícita de aprobación.

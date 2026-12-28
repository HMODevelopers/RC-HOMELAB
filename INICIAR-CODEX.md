# Prompt inicial para Codex

Trabaja en este repositorio RC Home Lab. Lee AGENTS.md, README.md y todos los documentos de docs antes de modificar archivos. Identifica las decisiones aprobadas y el estado vigente. El desarrollo es vertical, no por capas globales.

Primero inspecciona el directorio, Git y las herramientas instaladas. Verifica las versiones compatibles de Angular, NestJS, Node, TypeORM, MariaDB, Python, Docker Compose, Tailwind, CDK y Lucide según documentación oficial y registra la selección. No actualices software del host globalmente sin autorización.

Inicia **únicamente B01 — Acceso y shell de aplicación**. Entrega una funcionalidad completa desde migraciones y API hasta interfaz: inicio/cierre de sesión y sesión persistente, identidad del usuario, shell responsive, menú expandible/colapsable y temas claro/oscuro, con el catálogo visual mínimo aplicado. Crea el mínimo necesario de infraestructura de desarrollo local, sin desarrollar módulos siguientes ni inventar funcionalidades de producción.

Usa exclusivamente la base de desarrollo rc_homelab_dev en 192.168.1.12, con usuario limitado y puerto 3306 por verificar, datos sintéticos y secreto de bootstrap fuera de Git. No conectes a otros servicios de rcserverdev, no accedas al socket Docker y no despliegues. Angular y NestJS se ejecutan localmente; Docker Compose se reserva para despliegue posterior. Incluye pruebas funcionales y de seguridad, y evidencia del flujo visual real. Mantén la app ejecutable para que Carlos la pruebe. Actualiza docs/00-ESTADO.md a EN REVISIÓN, indica las URLs y un recorrido de validación. Sugiere el commit pero no lo ejecutes ni hagas push.

No comiences B02 hasta recibir aprobación explícita de Carlos. Si una aprobación técnica o decisión relevante está pendiente, documenta la incertidumbre y pide aclaración sin sustituir decisiones aprobadas. Si existe código previo, integra sin sobrescribir trabajo ajeno.

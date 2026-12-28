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

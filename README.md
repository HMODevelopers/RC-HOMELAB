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

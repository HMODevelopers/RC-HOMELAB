# Seguridad

## Alcance aprobado
Usuario/contraseña, roles personalizables, sesiones revocables, control de intentos, auditoría y gestión cifrada de secretos. Sin MFA obligatorio ni reautenticación obligatoria; sin gestión UFW, SSH, restricciones por IP, tokens de integración, exportación auditoría o modo emergencia. Confirmación explícita de operaciones destructivas ordinaria. Proponer Cloudflare Access para proteger acceso remoto, sin sustituir autenticación de aplicación.

## Controles mínimos
- Hash de contraseña con algoritmo adecuado y parámetros revisados, no credenciales iniciales fijas. Bootstrap local documentado.
- Cookies de sesión protegidas cuando aplique, CSRF para autenticación basada en cookies, expiración y rotación apropiadas, revocación efectiva; no guardar secretos en localStorage.
- Autorizar cada endpoint y acción en servidor; validar en agente. Denegar por defecto. Pruebas de acceso sin sesión, con permisos insuficientes, sesión revocada y manipulación de IDs.
- Validación de rutas sin traversal/symlink escape, límites de archivos y archivos de respaldo, prevención de inyección y SSRF en probes (destinos explícitamente configurados por usuario autorizado; limitar metadatos y rutas que no correspondan).
- Archivos .env y Compose pueden contener secretos o privilegios: redactar, revisar y restringir quién modifica; validar cambios, no ejecutar contenido no revisado. API/frontend sin socket Docker ni root.
- La terminal web es una superficie independiente, no root, sin sudo ni Docker socket, sesiones acotadas y autorizadas; auditar metadatos y proteger registros sensibles. No publicarla hasta revisar aislamiento.
- Copias: verificar checksums, no exponer rutas arbitrarias ni descargar por URL sin sesión; restauraciones destructivas con confirmación, respaldo previo validado y pruebas aisladas; protección de retención propia no promete resistencia a ransomware.
- No incorporar token del bot existente en el código ni en archivos de respaldo sin cifrado. No reutilizar capturas de credenciales; considerar rotación antes de producción.
- Durante el desarrollo sólo se autoriza conectar a rc_homelab_dev en 192.168.1.12, con usuario limitado a esa base; no conectar otros servicios ni alterar recursos existentes. Usar datos sintéticos y secretos fuera de Git. Pruebas de seguridad específicas por bloque y revisión de amenazas antes de acciones privilegiadas.

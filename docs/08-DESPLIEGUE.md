# Despliegue futuro (no ejecutar antes de aprobación B14)

Servidor rcserverdev, Ubuntu 24.04.4 LTS según inventario previo. Rutas propuestas /data/systems/rc-homelab, /data/deployments/rc-homelab, /data/services/rc-homelab; base propuesta rc_homelab en MariaDB previa comprobación. No crear aún rutas ni redes ni modificar servicios.

1. Inventariar recursos, puertos, montajes reales y servicios vigentes; no asumir que datos históricos siguen actualizados.
2. Verificar Docker Compose, versiones y espacio, respaldos y restauración reciente; registrar configuración vigente sin secretos.
3. Aprobar cambios, credenciales independientes, imagen declarativa, plan de recuperación y ventana.
4. Desplegar primero en entorno aislado/staging, sin acceso a producción; ejecutar smoke y seguridad.
5. Desplegar aplicación productiva con cuenta DB propia, migraciones verificadas, límites, healthchecks y red aislada; agente local autenticado con permiso mínimo; nunca exponer socket/DB.
6. Configurar Cloudflare Tunnel/Access tras aprobación explícita, probar local y remoto, no publicar terminal hasta validar aislamiento.
7. Integrar respaldos de aplicación y secretos bajo protección adecuada, probar recuperación, conservar bot y jobs previos independientes. No exponer credenciales.
8. Documentar versión, endpoints, rollback y validación. Si falla, revertir componentes de aplicación de forma controlada; no prometer reversión de migraciones destructivas.

No se ha realizado ninguna de estas acciones.

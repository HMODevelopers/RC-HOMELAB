# Modelo de datos inicial (evolutivo)

No crear todas las tablas en B01. Cada bloque implementará y migrará únicamente sus entidades necesarias. Identificadores estables, timestamps UTC en persistencia, hora local America/Hermosillo en UI, índices según consultas, claves externas y unicidad revisadas.

| Bloque | Entidades conceptuales |
|---|---|
| B01 | users, sessions, login_attempts, audit_events |
| B02 | roles, permissions, role_permissions, user_roles (decidir cardinalidad al implementar), secret_refs/secret_records |
| B03 | metric_sources, metric_samples, metric_rollups, dashboard_preferences |
| B04 | hardware_devices, hardware_observations, disk_health_samples |
| B05 | monitored_endpoints, probe_results, registered_devices |
| B06 | container_refs, operations, operation_events |
| B07 | docker_projects, deployment_revisions, deployment_runs; redes/volúmenes sólo referencias cuando se requiera |
| B08 | backup_sources, backup_plans, backup_runs, backup_artifacts, retention_policies, restore_runs, protected_backups |
| B09 | alert_rules, incidents, incident_events, maintenance_windows, notification_preferences |
| B10 | notification_deliveries, report_schedules, escalation_policies |
| B11 | domain_mappings, domain_operations, terminal_sessions |
| B12 | bot_command_events e integraciones necesarias |
| B13–B14 | sin tablas nuevas salvo necesidad justificada |

Nombres provisionales. No almacenar copia de contraseñas de usuarios salvo hash, tokens de sesión en claro, secretos en auditoría, logs ni variables completas de entorno. Secretos cifrados, clave independiente de BD y del repositorio, acceso restringido y redacción de logs. Auditoría de escritura protegida por permisos; no afirmar inmutabilidad sin mecanismo específico. Las muestras históricas se borran después de 90 días mediante política documentada y probada; evitar borrar información de auditoría o backups con la misma política. Los jobs deben referenciar actor, recurso, estado y correlación.

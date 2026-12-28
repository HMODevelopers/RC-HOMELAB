# Estrategia de pruebas y evidencia

Por bloque: unitarias de reglas, integración de API y MariaDB con migraciones, UI/E2E de flujo real, casos de permisos y errores, pruebas del agente cuando aplique con adaptadores identificados y recursos desechables, regresión de bloques previos. Usar datos sintéticos. No usar producción para probar.

Evidencia mínima:
- Fecha, bloque, versión/commit si existe, entorno, comandos y resultados reales.
- Capturas del navegador claro/oscuro/escritorio/móvil, con datos de prueba identificados.
- Caso esperado/observado, pass/fail/no ejecutado, fallas pendientes.
- URL local real y pasos para Carlos. No inventar evidencias.
- Coste de refactorización: cambios a contratos/migraciones versionados, no borrar tablas ni alterar bloques aprobados sin impacto y revisión.

No pasar gate si hay fallos críticos, pérdida de datos, acceso indebido, secretos expuestos, UI no usable o flujos obligatorios sin probar. La única aprobación válida es la del usuario.

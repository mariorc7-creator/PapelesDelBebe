# Registro de cambios y decisiones
Registro incremental, técnico y publicable. No guardar datos privados.
| Fecha | Cambio | Evidencia | Estado / límites |
| --- | --- | --- | --- |
| 2026-11-25 | V4.6–V4.8: refuerzo HUB territoriales | 337b1f2 | Integrado en main |
| 2026-11-25 | V4.9: Cantabria y Castilla y León | 0007e34 | Integrado en main |
| 2026-11-25 | V5.0–V5.6: estándar editorial, cuatro HUB, 13 guías y auditoría territorial | PR #91, 8fc4952; QA 45613987049 | Integrado; QA correcto; no prueba de impacto SEO |
| 2026-11-30 | Responsive de tablas territoriales | 111163c | Integrado en main; verificar visualmente |
| 2026-11-30 | Piloto BDNS/BOE y corrección paginación | PR #92; CI 46515181301 | En rama, seis tests y consultas correctas; sin publicación |
| 2026-12-01 | Filtro de contratación y revisión de candidatos | PR #92, 922aa44 | En rama; CI final correcto; bases pendientes |
| 2026-12-01 | Vigilancia web quincenal, días 1 y 16 | a5697d5 | Configuración main; no cambio de contenido |
| 2026-12-01 | Centralización documental y protocolo de continuidad | rama batch/project-memory-20261201 | Solo documentación; conservar histórico y no publicar información privada |
| 2026-12-01 | Sincronización de estado y pruebas API | CI 46601927416; Vercel dpl_6HHRDexaPoNVRmDLPYFGJzWxiXDE | 7 tests, 860 registros, 0 candidatos, caché restaurada; PROD READY para a5697d5; HTTP público pendiente |
## Plantilla para nuevas entradas
Fecha, cambio, motivo, evidencia (PR/SHA/ejecución), estado real, pruebas, limitaciones y próximo paso. Enlazar documento específico en vez de copiarlo.

## Actualización 2026-12-01 — V6.1–V6.5
PR #92 fusionada con autorización, main fb6e97a7bf1b8ca84dc960ca795d829a62be681d; Vercel dpl_CWW3KLEPoSi6tGyhSvQxmNawoz5L READY, alias www.papelesdelbebe.es confirmado. CI final 46612370064, 46612370080, 46612370171 success. Playwright local 390/1280 px superado con y sin fallo de índice. Cron API diario 05:37 UTC; escritura histórica solo en schedule main a rama batch/official-api-history, primer ciclo pendiente. Catálogo aprobado vacío, sin nuevas ayudas publicadas. Documentación técnica detallada en docs/INTEGRACION-API-OFICIALES-V60.md de main. Esta actualización sustituye referencias anteriores al piloto no fusionado.

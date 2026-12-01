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
| 2026-12-01 | V6.1–V6.5 integración y activación diaria | PR #92, fb6e97a; CI 46612370064/46612370080/46612370171 | PROD READY, HTTP 200, Playwright local 390/1280; histórico programado pendiente; sin nuevas ayudas aprobadas |
| 2026-12-01 | Consolidar memoria y cola técnica | PR #93 | Priorizar primer ciclo, cobertura, validación legal y primera alta real |
| 2026-12-01 | V6.6–V6.9: recuperación API, control documental y catálogo nacional | PR #94, ea0a935; CI 46623008301/46623008686 | PROD READY; cinco auditorías; HTTP 200 y filtro de caducidad; cero altas reales aprobadas |
| 2026-12-01 | V7.0: fusión autónoma factual con QA | PR #95, ca442af; CI 46624841821/46624842067/46624842114/46624842149 | PROD READY dpl_43WdYuuACAuiTy1oLNwTA9CmAv7y; 73 pruebas; fusión simulada superada; primer ciclo y publicación real pendientes |
| 2026-12-01 | Cierre de desarrollo y estabilización del SuperAgente | PR #93, documentación consolidada | No añadir módulos por rutina; seguimiento de ejecución, errores y SEO sin modificaciones innecesarias |
## Plantilla para nuevas entradas
Fecha, cambio, motivo, evidencia (PR/SHA/ejecución), estado real, pruebas, limitaciones y próximo paso. Enlazar documento específico en vez de copiarlo.


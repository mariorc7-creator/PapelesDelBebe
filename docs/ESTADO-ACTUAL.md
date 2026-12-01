# Estado actual y punto de reanudación
Corte: 2026-12-01. No es un informe de métricas.
## Base técnica verificada
- Repositorio público mariorc7-creator/PapelesDelBebe, main, dominio https://www.papelesdelbebe.es/.
- V5.6 integrada por PR #91 (8fc4952); posteriormente main incorpora tarjetas responsive de tablas territoriales (111163c) y vigilancia web quincenal (a5697d5). Vercel confirma READY para a5697d5, deployment dpl_6HHRDexaPoNVRmDLPYFGJzWxiXDE; comprobación HTTP/alias público pendiente.
- Ocho HUB reforzados en los lotes anteriores: Asturias, Comunidad Valenciana, Andalucía, Cataluña, Madrid, Cantabria, Castilla y León y La Rioja. V5.6 añade resumen en cuatro y 13 enlaces de retorno tempranos en guías; QA de 25 relaciones.
- No hay autorización para reactivar Premium, Stripe ni gestoría. No cambiar SEO rutinariamente.
## Trabajo en curso
- PR #92, rama batch/official-api-v60: conectores BDNS/BOE, normalización, historial por caché, exclusión de contratación pública y registro de revisión. No fusionada; HEAD 922aa44, CI 46601927416 correcto (7 tests, 266 BDNS, 594 BOE, 0 candidatos, caché recuperada). Ver [SuperAgente](SUPERAGENTE.md).
## Cola técnica
| Prioridad | Tarea | Criterio de cierre |
| --- | --- | --- |
| P0 | Corregir errores técnicos o datos legales incorrectos si se detectan | Evidencia, QA y autorización aplicable |
| P1 | Validar PR #92 completa, incluidos filtros e histórico | CI final y recuperación de caché comprobados; pendiente cobertura temporal, persistencia durable y validación de fuentes |
| P1 | Validar documentalmente candidatos y adaptar catálogo existente | Requisitos, ámbito, cuantía, fechas y fuente primaria |
| P1 | Verificar responsive y páginas públicas tras cambios | Pruebas visuales y HTTP documentadas |
| P2 | Medir indexación y resultados SEO | Datos reales fechados de Search Console; no inventar métricas |
| P2 | Mejoras editoriales restantes | Solo cuando exista evidencia y aprobación; mantener estabilidad |
## Reanudación
Leer PR #92, comprobar que el HEAD no ha cambiado, no reimplementar conectores existentes. La publicación y frecuencia diaria de APIs siguen pendientes de autorización/activación y validación. Los objetivos empresariales y métricas privadas no se registran aquí.

## Actualización 2026-12-01 — V6.1–V6.5
PR #92 fusionada con autorización, main fb6e97a7bf1b8ca84dc960ca795d829a62be681d; Vercel dpl_CWW3KLEPoSi6tGyhSvQxmNawoz5L READY, alias www.papelesdelbebe.es confirmado. CI final 46612370064, 46612370080, 46612370171 success. Playwright local 390/1280 px superado con y sin fallo de índice. Cron API diario 05:37 UTC; escritura histórica solo en schedule main a rama batch/official-api-history, primer ciclo pendiente. Catálogo aprobado vacío, sin nuevas ayudas publicadas. Documentación técnica detallada en docs/INTEGRACION-API-OFICIALES-V60.md de main. Esta actualización sustituye referencias anteriores al piloto no fusionado.

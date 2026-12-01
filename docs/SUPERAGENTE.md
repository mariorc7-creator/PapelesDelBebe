# SuperAgente: estado operativo y contratos
Corte: 2026-12-01.
## En main
- .github/workflows/superagente-safe-watch.yml: cron 17 6 1,16 * * (06:17 UTC, días 1 y 16). Es quincenal aproximado, no exactamente cada 15 días. También puede ejecutarse manualmente y por PR aplicable.
- Vigilancia oficial de solo lectura con versión fijada, hasta cuatro workers, clasificación rápida, evidencia semántica y cola editorial; informes 14 días. Auditoría territorial sobre checkout separado.
- superagente/territorial-editorial-policy.json y scripts/superagente_territorial_audit.py: control HUB–guía, no certificación jurídica.
- superagente/autopublish-rules.json: publication_allowed=false. Workflows factual, Cataluña y Gencat tienen jobs de escritura condicionados a dispatch manual; no afirmar publicación automática general. Revisar contratos y autorizaciones antes de cualquier ejecución.
- Política SEO: no cambiar estructura, títulos, URLs, fechas ni diseño por calendario.
## Piloto API (PR #92, no fusionada)
BDNS convocatorias públicas y BOE sumario diario. Tres días completos por consulta, máximo 30 páginas BDNS de 50; detección de repetición y truncado. ID fuente+identificador, huella SHA256, filtro de títulos, histórico de candidatos por caché. Los datos no prueban vigencia ni elegibilidad.
Ejecución 46515181301: 260 BDNS, 555 BOE, tres candidatos, seis pruebas correctas y caché guardada. Después se añadió filtro de contratación y registro de revisión; CI 46601927416 del HEAD 922aa44: siete tests correctos, 266 BDNS y 594 BOE, cero candidatos, caché restaurada y guardada. No implica ausencia de todas las ayudas: filtro y cobertura requieren revisión. Caché no es almacenamiento durable.
Pendiente: comprobar fechas y cobertura, establecer persistencia durable, validar fuentes completas, mapear candidatos aprobados al catálogo existente y definir publicación controlada. Sin cron diario activo para APIs en main. No sustituir catálogo por resultados incompletos.
Documentación de implementación: docs/INTEGRACION-API-OFICIALES-V60.md en rama batch/official-api-v60 (puede contener detalles iniciales superados; preferir código).
## Responsabilidad
Las API detectan novedades, las fuentes oficiales completas determinan condiciones. La revisión de webs complementa trámites y cambios no cubiertos por API. Nunca confundir candidato con ayuda abierta.

## Actualización 2026-12-01 — V6.1–V6.5
PR #92 fusionada con autorización, main fb6e97a7bf1b8ca84dc960ca795d829a62be681d; Vercel dpl_CWW3KLEPoSi6tGyhSvQxmNawoz5L READY, alias www.papelesdelbebe.es confirmado. CI final 46612370064, 46612370080, 46612370171 success. Playwright local 390/1280 px superado con y sin fallo de índice. Cron API diario 05:37 UTC; escritura histórica solo en schedule main a rama batch/official-api-history, primer ciclo pendiente. Catálogo aprobado vacío, sin nuevas ayudas publicadas. Documentación técnica detallada en docs/INTEGRACION-API-OFICIALES-V60.md de main. Esta actualización sustituye referencias anteriores al piloto no fusionado.

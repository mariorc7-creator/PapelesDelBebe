# SuperAgente: estado operativo y contratos
Corte: 2026-12-01.
## En main
- .github/workflows/superagente-safe-watch.yml: cron 17 6 1,16 * * (06:17 UTC, días 1 y 16). Quincenal aproximado; vigilancia oficial de solo lectura, hasta cuatro workers, cola editorial e informes 14 días. Revisar continuidad entre informes, pues la retención es inferior a algunos intervalos.
- .github/workflows/superagente-official-api.yml: cron 37 5 * * * (05:37 UTC), manual/PR para QA. PR #92 integrada en fb6e97a. El job de escritura del histórico solo se ejecuta en schedule main, rama batch/official-api-history, no modifica main ni el sitio. Primer ciclo previsto 2026-12-02, aún no verificado.
- superagente/territorial-editorial-policy.json y scripts/superagente_territorial_audit.py: control HUB–guía, no certificación jurídica.
- superagente/autopublish-rules.json: publication_allowed=false. Workflows factual, Cataluña y Gencat tienen jobs de escritura condicionados a dispatch manual; no afirmar publicación automática general.
- Política SEO: no cambiar estructura, títulos, URLs, fechas ni diseño por calendario.
## API V6.1–V6.5
BDNS convocatorias públicas y BOE sumario diario. Tres días completos por consulta, máximo 30 páginas BDNS de 50; detección de repetición y truncado. ID fuente+identificador, huella SHA256, filtro de contratación y caché complementaria al histórico versionado. Los datos no prueban vigencia ni elegibilidad.
CI final 46612370080 success. En CI 46608151523 se verificaron 266 registros BDNS y 594 BOE, 0 candidatos, 7 tests del conector y 5 del catálogo, caché restaurada y guardada. No implica ausencia de todas las ayudas. QA de navegador local 390 y 1280 px validó registros ficticios aprobados, exclusiones y degradación del índice. Producción HTTP 200 para ambos consumidores y catálogo vacío.
Observatorio y buscador consumen datos/ayudas-oficiales-verificadas.js junto a sus fuentes existentes. Solo incorporar ayudas aprobadas con evidencia oficial, ventana fija vigente, territorio, requisitos, importe y guía válida. No hay altas nuevas aprobadas. V6.4 genera propuestas factuales de solo lectura, no actualiza guías automáticamente.
## Próxima validación
1. Confirmar ejecución programada y escritura/recuperación del snapshot Git; comprobar artefactos y commit en rama aislada. No equiparar caché con histórico durable.
2. Verificar cobertura de fechas, paginación, ediciones extraordinarias BOE, interrupciones de más de tres días y tratamiento de errores; conservar último estado correcto. Revisar coste/tiempo real y alertar solo ante fallo relevante.
3. Revisar candidatos 945387 y 945404 contra bases oficiales; no dar por confirmado el territorio ni las condiciones de la primera convocatoria hasta verificar. Validar duplicados con catálogo existente.
4. Probar una primera alta real aprobada antes de ampliar automatización factual. Evitar cambios legales sin evidencia o autorización.
## Responsabilidad
Las API detectan novedades, las fuentes oficiales completas determinan condiciones. La revisión de webs complementa trámites y cambios no cubiertos por API. Nunca confundir candidato con ayuda abierta.
Contrato detallado: [INTEGRACION-API-OFICIALES-V60](INTEGRACION-API-OFICIALES-V60.md).

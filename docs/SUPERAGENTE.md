# SuperAgente: estado operativo y contratos
Corte: 2026-12-01. V7.0 desplegada en main ca442af31b8ac92011f8a2b12604b11663251702, PR #95.
## Programación
- .github/workflows/superagente-official-api.yml: cron 37 5 * * * (05:37 UTC; 06:37 CET/07:37 CEST). Consulta diaria, histórico durable aislado, auditoría documental, cola nacional y catálogo. Primer ciclo programado V7.0 previsto 2026-12-02; aún no verificado.
- .github/workflows/superagente-safe-watch.yml: cron 17 6 1,16 * * (06:17 UTC). Vigilancia web quincenal aproximada de fuentes configuradas, hasta cuatro workers; informes 14 días. Los actualizadores CAT y EXT consumen capturas oficiales de este flujo.
- El informe semanal de seguimiento debe distinguir detección, revisión, propuesta, fusión y publicación pública efectiva.
## Capacidades y límites
- BDNS y BOE: recuperación acotada de ventanas, control de paginación, fechas y totales, huellas e histórico en batch/official-api-history. Detección no equivale a elegibilidad ni cobertura exhaustiva.
- Cola nacional para 17 CCAA y Ceuta/Melilla: rutas y posibles páginas afectadas. No reescribe arbitrariamente las guías HTML.
- Control jurídico: bases, convocatoria, extracto cuando proceda, citas literales, huellas SHA-256 y revalidación de HTML completo previamente revisado. No interpreta legislación arbitraria ni extrae PDF automáticamente.
- Catálogo nacional: datos/ayudas-oficiales-verificadas.js alimenta Observatorio y buscador; solo expedientes autorizados, con revisión de duplicidad, huella coincidente y vigencia. Se ocultan revisiones caducadas a los 30 días. Catálogo añadido vacío; dos expedientes pendientes.
- V7.0: fusión automática de PR factuales acotadas (catálogo, cuantías CAT y estado EXT) tras QA y comprobación del commit, base, archivos y árbol limpio. Sin bypass de protecciones. GitHub/Vercel deben aceptar los cambios del bot; todavía no comprobado en un ciclo real.
- Política SEO: no cambiar estructura, títulos, URLs, fechas ni diseño por calendario. Las normas ambiguas, fallos de fuentes y contradicciones se bloquean.
## Evidencias
V6.9 QA final: 46623009186, 46623008261, 46623008199, 46623008686, 46623008301 (success); PR #94 desplegada, HTTP 200 confirmado en consumidores y catálogo.
V7.0 QA: 46624841821, 46624842067, 46624842114, 46624842149 (success). 73 pruebas, 860 registros oficiales, cero candidatos nuevos, dos expedientes bloqueados. Prueba de fusión con Git local y CLI simulada; dos referencias EXT aún no cubiertas. Vercel dpl_43WdYuuACAuiTy1oLNwTA9CmAv7y READY, dominio oficial asignado.
## Próxima validación
1. Confirmar ejecución programada y escritura/recuperación del snapshot Git; comprobar artefactos y commit en rama aislada.
2. Verificar primera fusión autónoma real y publicación Vercel; no afirmar éxito por configuración o QA simulado.
3. Revisar candidatos 945387 y 945404 contra bases oficiales y duplicidad; resolver referencias EXT antes de publicar.
4. Estabilizar sin ampliar módulos ni cambiar SEO por rutina.
Contrato detallado: [INTEGRACION-API-OFICIALES-V60](INTEGRACION-API-OFICIALES-V60.md).

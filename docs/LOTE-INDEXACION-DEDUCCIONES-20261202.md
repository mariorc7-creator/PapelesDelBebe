# Lote 1 — Recuperación de indexación de deducciones autonómicas

Fecha: 2026-12-02. Base: f57b776e397698e36fe3a63d0d42ec66f3a4bad6. Estado: candidato a revisión; sin merge ni producción.

## Evidencia y decisión
El informe aportado por el propietario registra 0/7 deducciones indexadas. No se ha reproducido la inspección de URL en Search Console ni se conoce si usaba URLs antiguas o definitivas. Las siete páginas fuente existen, tienen canonical propia e index,follow. El build genera seis rutas perennes a partir de archivos con año, reescribe canonicals, genera sitemap desde dist y excluye las rutas históricas. Vercel declara redirecciones permanentes de las seis rutas antiguas a las nuevas. Andalucía ya tiene ruta perenne. El sitemap fuente es histórico y no es el que se publica. No cambiar canonicals, sitemap fuente ni redirecciones por esta aparente discrepancia.

Los siete hubs autonómicos ya contienen enlaces HTML directos a rutas perennes (respectivamente 5,1,1,2,1,4,2 ocurrencias en fuente). El hub nacional ayudas-nacimiento solo enlazaba directamente a La Rioja de las siete. Se añade una sección contextual de IRPF autonómico con las siete rutas, seis nuevos destinos únicos, usando estilos existentes, sin añadir cifras legales ni cambiar fechas. Las guías ya contienen contenido fiscal diferencial (pago anticipado balear, orden de hijos en Canarias/Valencia, varios ejercicios en Cantabria, parto múltiple en CLM, despoblación en Andalucía, incrementos en Rioja). No se justifica reescritura masiva sin verificar fuentes y solapamiento real.

## URLs a medir (canónicas previstas)
- Andalucía: https://www.papelesdelbebe.es/deduccion-nacimiento-andalucia/
- Illes Balears: https://www.papelesdelbebe.es/deduccion-nacimiento-baleares/
- Canarias: https://www.papelesdelbebe.es/deduccion-nacimiento-canarias/
- Cantabria: https://www.papelesdelbebe.es/deduccion-nacimiento-cantabria/
- Castilla-La Mancha: https://www.papelesdelbebe.es/deduccion-nacimiento-castilla-la-mancha/
- Comunitat Valenciana: https://www.papelesdelbebe.es/deduccion-nacimiento-comunitat-valenciana/
- La Rioja: https://www.papelesdelbebe.es/deduccion-nacimiento-la-rioja/

## QA y publicación
Aplicar control unificado por lotes y build existente. Verificar dist/sitemap.xml, respuesta HTTP 200, canonical propia, robots, redirecciones de antiguas URLs y enlaces desde hubs en preview. No fusionar hasta revisión y autorización. La prueba real de HTTP, comparación de similitud y cobertura GSC por URL canónica siguen pendientes. No se afirma que la indexación esté resuelta.

## Seguimiento
Antes de publicar: obtener baseline GSC de las siete rutas definitivas, comparar con las históricas, registrar lastCrawlTime, canonical de Google y estado de descubrimiento. Tras publicación autorizada: revisar a 7/15/30 días, sin cambios diarios, medir páginas descubiertas/indexadas, impresiones y clics. Solicitud de indexación manual solo para URLs verificadas si procede. Si no mejora, revisar calidad, cobertura y arquitectura antes de consolidar páginas. No atribuir causalidad sin evidencia.

## Ampliación: tarjetas sanitarias y títulos de familia numerosa
QA del primer commit e8c4a3812929c359c31a943ad22645264b50bcc7: publicación por lotes 46878152280 success; auditoría SEO/UX 46878152274 success. No se ha desplegado.
Se revisaron los 19 hubs territoriales en fuente. Las 17 tarjetas y los 19 títulos ya tienen enlaces desde guias-familias-territorios; las 17 tarjetas también desde tarjeta-sanitaria-bebe. Faltaban enlaces directos de título desde ocho hubs: Asturias, Canarias, Cataluña, Comunitat Valenciana, Extremadura, País Vasco, Ceuta y Melilla. Extremadura también carecía de enlace a su tarjeta sanitaria. Añadidos nueve enlaces útiles en ocho hubs. No se inventan rutas de tarjeta sanitaria para Ceuta/Melilla. Reparadas 16 etiquetas de enlace incompletas en directorio territorial: tarjeta-sanitaria-bebe-aragon, tarjeta-sanitaria-bebe-asturias, tarjeta-sanitaria-bebe-baleares, tarjeta-sanitaria-bebe-canarias, tarjeta-sanitaria-bebe-cantabria, tarjeta-sanitaria-bebe-extremadura, tarjeta-sanitaria-bebe-galicia, tarjeta-sanitaria-bebe-murcia, tarjeta-sanitaria-bebe-navarra, titulo-familia-numerosa-aragon, titulo-familia-numerosa-asturias, titulo-familia-numerosa-baleares, titulo-familia-numerosa-canarias, titulo-familia-numerosa-cantabria, titulo-familia-numerosa-extremadura, titulo-familia-numerosa-galicia. No se alteran importes, plazos, fechas, títulos SEO, canonicals ni rutas. Nuevo QA obligatorio sobre el SHA ampliado; preview móvil y baseline GSC pendientes. La similitud editorial y la indexación efectiva siguen sin verificarse.

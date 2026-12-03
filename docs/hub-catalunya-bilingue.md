# Hub bilingüe de Cataluña

## Arquitectura
- ES: `/comunidades/cataluna/`.
- CA: `/ca/comunitats/catalunya/`.
- Canonical propia, hreflang recíproco y selector HTML. Sitemap generado por build.
- Guía específica CA: `/ca/ajut-naixement-catalunya/` (generada desde la URL histórica).

## Mantenimiento editorial y SuperAgente
Toda modificación de cuantías, requisitos, plazos, compatibilidades o fuentes en cualquiera de los dos hubs debe revisar su equivalente en el otro idioma y la guía específica. Mantener la redacción e intención de búsqueda propias de cada idioma. No actualizar fechas de revisión jurídica sin contraste oficial. Este protocolo es documental: no implica que el agente ya lo ejecute automáticamente.

## QA y publicación
PR #112. El commit 13469ce8498a7385b2073f4e2b6008cc93e580d9 superó los tres workflows; build con 180 URLs, 16 pruebas unitarias y cero problemas bloqueantes del lote. El commit 2d94200081b3c3cc40dc6d7b09de0c09b80004c3 incorpora ajustes de accesibilidad y redacción y requiere nuevo QA. Pendientes: contraste jurídico con fuentes oficiales, QA visual, interfaz global localizada en paquete técnico independiente, automatización de sincronización, investigación cuantitativa de consultas CA. No fusionar sin autorización de publicación.

## Alcance autorizado del catalán
Exclusivamente el hub de Cataluña y sus guías autonómicas específicas. Mantener las versiones ES existentes y añadir CA como URL independiente con selector solo cuando exista una pareja real. Inicio, otros hubs, guías nacionales, herramientas, panel, checklist y demás páginas permanecen en castellano. Sin redirección automática por idioma. La interfaz localizada se limita a las páginas CA autorizadas; sus enlaces a secciones generales conservan los destinos ES. Las futuras traducciones de guías requieren implementación y QA específicos.

## Lote de guías
Nuevas parejas ES/CA: ayudas-nacimiento-cataluna/ ↔ ca/ajuts-naixement-catalunya/; tarjeta-sanitaria-bebe-cataluna/ ↔ ca/targeta-sanitaria-nado-catalunya/; titulo-familia-numerosa-cataluna/ ↔ ca/titol-familia-nombrosa-catalunya/; titulo-familia-monoparental-cataluna/ ↔ ca/titol-familia-monoparental-catalunya/. PR #113 contiene la interfaz dinámica limitada a seis rutas. QA editorial y SEO del commit 7fbc889 superados; auditoría técnica de da15f7b superada. Se añade validación de las cuatro parejas nuevas en dist y retorno de la guía histórica al hub CA. Pendiente QA de estos cambios, contraste oficial, QA visual integrado y automatización del agente. No desplegado.

## Incidencia QA
El build del commit 1126284 falló en el selector de la prestación histórica: los enlaces conservaban el año. Se corrigen ambos selectores hacia las URLs evergreen publicadas. Pendiente comprobar nuevo CI. El lote anterior a este cambio superó 16 tests, 11 páginas y sitemap de 184 URLs.

## Estado de integración — 2026-12-03
- PR #112 editorial y #113 interfaz: mantener separación; el CI editorial bloquea global-ui.js. El QA de navegador superpone el SHA técnico da15f7b únicamente en el runner local, sin desplegar.
- Contrato de cuantías ampliado a nueve páginas, reutilizando validación de captura y ámbito jurídico Gencat. CI confirmado en bd7c797 (run 47065308394). Cambios de requisitos/plazos bloquean y requieren revisión; no se traducen automáticamente.
- Ambos publicadores de cuantías permanecen desactivados en la rama de desarrollo. No fusionar hasta autorización y decisión explícita de reactivación segura.
- Correcciones de residencia, plazo transitorio y deducción de maternidad incorporadas en ES/CA. Fuentes: ficha oficial Gencat, CatSalut, AEAT y títulos familiares Gencat. La revisión jurídica completa de cada detalle sigue pendiente.
- QA Chromium: 12 rutas en tres resoluciones más portada de control, capturas y resultados JSON; pendiente ejecución e inspección visual real. No equivale a aprobación de producción.

## QA final y correcciones estéticas
- CI 6/6 verde en adea6e6; Chromium 39/39 (run 47066012243), 36 capturas. Revisión móvil detectó selector sin estilo y consentimiento ES en CA; se corrigen de forma acotada. Nuevo QA obligatorio.
- Publicación autorizada por el propietario el 03/12/2026. Los dos publicadores de cuantías se mantienen desactivados hasta validar un único motor de escritura; la vigilancia sigue separada. No declarar reactivación ni cobertura jurídica integral.

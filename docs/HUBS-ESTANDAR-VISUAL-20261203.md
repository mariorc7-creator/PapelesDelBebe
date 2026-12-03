# Estándar visual territorial — cinco hubs prioritarios

Referencia: Aragón, versión de producción bf5e90a. Alcance: Cataluña (ES y CA), Madrid, Comunidad Valenciana, Andalucía y Asturias, seis documentos HTML. No se modifican Aragón, otras comunidades, estilos compartidos, rutas ni calculadoras.

## Diseño
- Insignias regionales estilizadas (no reproducciones heráldicas oficiales), H1 original y compacto, SVG decorativos originales con etiquetas territoriales, subtítulo y CTA al panel vigente.
- Cataluña: Sagrada Familia, Seu Vella, casas del Onyar, anfiteatro de Tarragona. Cuatro ilustraciones en dos columnas en pantallas estrechas. Etiquetas catalanas en CA.
- Madrid: Puerta de Alcalá, oso y madroño, Cibeles. Comunidad Valenciana: palmeral de Elche, castillo de Peñíscola, Ciudad de las Artes. Andalucía: ocho provincias en orden alfabético, con Alcazaba de Almería, catedral de Cádiz, Mezquita-Catedral de Córdoba, Alhambra de Granada, muelle del Tinto de Huelva, catedral de Jaén, Alcazaba de Málaga y Giralda de Sevilla. Asturias: Covadonga, Picos de Europa y hórreo.
- Breadcrumb discreto, índice tras presentación, enlaces existentes conservados salvo duplicado del panel (CTA sigue vigente) y antiguos accesos de checklist sustituidos por panel. Nuevos saltos locales a secciones existentes, sin crear guías.
- Enlace flotante de retorno al índice, alternativa sin JS al final, foco visible, áreas táctiles y preferencias de movimiento reducido. Estilos de tabla locales compatibles con las tablas responsive existentes.
- Se preservan metadatos, H1, hreflang, contenido legal, avisos de convocatorias y scripts de calculadoras. No se pretende nueva revisión jurídica de contenido preexistente.

## Validación
QA estático: H1 único e idéntico, IDs no duplicados y destinos del índice existentes, retorno presente. Pendientes CI, verificación HTML compilado y revisión visual/funcional real en móvil y escritorio. Los SVG son interpretaciones artísticas simplificadas; no se ha validado su fidelidad arquitectónica en navegador. No publicar sin autorización del usuario.

## Criterio de representación territorial
A petición del usuario, representar todas las provincias en comunidades pluriprovinciales, con el mismo peso visual y orden alfabético; en uniprovinciales, tres motivos representativos. Andalucía pasa de tres a ocho SVG originales: conserva las tres ilustraciones existentes y añade cinco. Cuadrícula compacta de cuatro columnas y dos filas, con dos columnas en pantallas muy estrechas. No se toca el contenido a partir del subtítulo ni otras páginas. QA estático superado; pendiente CI y comprobación visual.

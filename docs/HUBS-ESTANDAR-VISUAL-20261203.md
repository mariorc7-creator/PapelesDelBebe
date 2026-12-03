# Estándar visual territorial — cinco hubs prioritarios

Referencia: Aragón, versión de producción bf5e90a. Alcance: Cataluña (ES y CA), Madrid, Comunidad Valenciana, Andalucía y Asturias, seis documentos HTML. No se modifican Aragón, otras comunidades, estilos compartidos, rutas ni calculadoras.

## Diseño
- Insignias regionales estilizadas (no reproducciones heráldicas oficiales), H1 original y compacto, SVG decorativos originales con etiquetas territoriales, subtítulo y CTA al panel vigente.
- Cataluña: Sagrada Familia, Seu Vella, casas del Onyar, anfiteatro de Tarragona. Cuatro ilustraciones en dos columnas en pantallas estrechas. Etiquetas catalanas en CA.
- Madrid: Puerta de Alcalá, oso y madroño, Cibeles. Comunidad Valenciana: palmeral de Elche, castillo de Peñíscola, Ciudad de las Artes. Andalucía: Giralda, Mezquita-Catedral y Alhambra (selección representativa, no exhaustiva de provincias). Asturias: Covadonga, Picos de Europa y hórreo.
- Breadcrumb discreto, índice tras presentación, enlaces existentes conservados salvo duplicado del panel (CTA sigue vigente) y antiguos accesos de checklist sustituidos por panel. Nuevos saltos locales a secciones existentes, sin crear guías.
- Enlace flotante de retorno al índice, alternativa sin JS al final, foco visible, áreas táctiles y preferencias de movimiento reducido. Estilos de tabla locales compatibles con las tablas responsive existentes.
- Se preservan metadatos, H1, hreflang, contenido legal, avisos de convocatorias y scripts de calculadoras. No se pretende nueva revisión jurídica de contenido preexistente.

## Validación
QA estático: H1 único e idéntico, IDs no duplicados y destinos del índice existentes, retorno presente. Pendientes CI, verificación HTML compilado y revisión visual/funcional real en móvil y escritorio. Los SVG son interpretaciones artísticas simplificadas; no se ha validado su fidelidad arquitectónica en navegador. No publicar sin autorización del usuario.

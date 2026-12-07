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

## Renovación de las galerías territoriales

La galería común se aplica a diez hubs: Cataluña (ES y CA), Madrid, Comunidad Valenciana, Asturias, Aragón, Andalucía, Cantabria, Castilla y León, Galicia y País Vasco. El inventario de partida contenía 43 motivos distintos y 47 apariciones en 11 páginas. Cataluña comparte cuatro archivos entre sus dos idiomas.

- Referencia gráfica: la Seu Vella de Lleida del material facilitado, con línea violeta, piedra cálida, vegetación y cielo en tonos suaves. Se reutilizan las cuatro ilustraciones de Cataluña, se extraen motivos individuales de las láminas y se completan o redibujan los que faltan o no dan un recorte limpio. La galería gallega incluye el santuario de la Virgen Peregrina de Pontevedra.
- En regiones pluriprovinciales la leyenda identifica cada capital. Madrid presenta la Puerta de Alcalá, el Palacio Real y el Oso y Madroño. Las galerías uniprovinciales incluyen su capital y pueden incorporar otros motivos de la comunidad.
- Cada motivo es un WebP transparente de 360 × 220 px en `public/ilustraciones-territoriales/`. El ancho visible máximo es 180 px y se declaran dimensiones para reservar el espacio. Las primeras cuatro imágenes cargan sin diferir, las siguientes usan carga diferida y todas usan decodificación asíncrona.
- Las leyendas son texto en HTML, dentro de `figure` y `figcaption`. Identifican ciudad y monumento. El ALT añade una descripción visual breve en el idioma de la página. Este marcado vincula cada imagen a su entidad local y hace que el contexto sea legible por buscadores, herramientas de respuesta y lectores de pantalla. Se conservan las URLs, las entidades de datos estructurados y el texto jurídico.
- SuperAgente audita en modo lectura la cobertura, los ALT, las leyendas, los WebP, las dimensiones y la carga. Los límites son 30 KiB por archivo y 180 KiB por galería. El flujo de lotes pasa el mismo control sobre `dist`.

### Verificación

Desde la raíz del proyecto:

```sh
node scripts/build-static.cjs
python3 scripts/superagente_territorial_images.py --root dist --output /tmp/territorial-images-audit.json
python3 scripts/audit_site.py --root dist --strict --report /tmp/site-audit.json
```

Para QA visual, servir `dist` y revisar las 11 galerías en móvil, tablet y escritorio. Confirmar que todas las imágenes se decodifican y que los pies son legibles, las proporciones se mantienen y no aparece desplazamiento horizontal. Revisar también el recorte de cada motivo sobre el fondo del hub.

### Referencia visual de Pontevedra

La ilustración del santuario de la Virgen Peregrina es la referencia de acabado de las diez galerías. El conjunto usa un contorno violeta fino, tonos piedra cálidos y poco saturados, vegetación verde salvia, sombras discretas y detalles que identifican cada monumento. Mantener el fondo transparente, el motivo completo y un margen de aire dentro del lienzo. Los paisajes y las estructuras horizontales conservan sus proporciones.

Al revisar un cambio, comparar la lámina completa con Pontevedra y comprobar también las tarjetas en el sitio compilado. La auditoría automática comprueba formato, pesos, cobertura y marcado. La coherencia de trazo, paleta, encuadre y detalle se comprueba visualmente.

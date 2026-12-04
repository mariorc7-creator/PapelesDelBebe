# Arquitectura editorial V4 — Papeles del Bebé
Fecha de definición: 2026-11-24. Esta guía define jerarquía y enlaces; no ordena mover URL existentes.

## Primer nivel y función principal

| Sección | Hub estable | Intención de usuario |
| --- | --- | --- |
| Trámites | /tramites-bebe/ | Qué gestionar y en qué orden después del nacimiento |
| Guías | /guias-familias/ | Cómo realizar trámites o resolver casos concretos |
| Ayudas | /ayudas-nacimiento/ | Localizar prestaciones, deducciones y ayudas |
| Comunidades | /comunidades/ | Localizar el contenido aplicable al territorio |
| Herramientas | /herramientas/ | Calculadoras, buscadores y flujos interactivos |
| Preparativos | /preparativos-bebe/ | Listas, comparativas y planificación de compras |

Mi panel (/mi-panel/) es una acción transversal, no un clúster informativo.
El Observatorio (/observatorio/) es un recurso editorial transversal; se enlaza desde Ayudas y Comunidades.

## Guías: segundo nivel
- Documentación: /guias-documentacion-bebe/ → registro, padrón, tarjeta sanitaria, certificados y DNI.
- Permisos: /guias-permisos-nacimiento/ → permisos, conciliación, lactancia, casos especiales.
- Fiscalidad y ayudas: /guias-fiscalidad-ayudas-bebe/ → IRPF, deducciones, IMV y prestaciones.
- Territorios y familias: /guias-familias-territorios/ → títulos de familia numerosa/monoparental.

La misma URL de guía puede tener enlaces desde Trámites, Ayudas o Comunidades, pero debe responder a UNA intención principal. La página guía tiene un único canonical y un único breadcrumb editorial. Un hub no sustituye a la ficha del trámite.

## Plantillas editoriales
- Hub: resumen de intención, categorías y enlaces descriptivos, preguntas relevantes, metodología, fecha final.
- Guía: breadcrumb visible, respuesta inicial, requisitos y documentación contrastados, pasos, incidencias, fuentes, enlaces relacionados y UNA fecha de revisión al final del contenido.
- Herramienta: qué resuelve, formulario/resultado accesibles, explicación de límites de precisión, enlaces a fuentes y guías.
- Comparativa: criterios explícitos, productos reales, fotografías autorizadas, metodología, limitaciones y enlaces de afiliación identificados.
- Territorio: administración competente, requisitos vigentes verificados, enlaces a los hubs de ayudas y guías.

## Reglas innegociables SEO/GEO
1. Las URL ya publicadas NO se migran por motivos cosméticos. Antes de mover una URL: inventario de tráfico e indexación, matriz 301 uno a uno, canonicals, enlaces, sitemap, pruebas y seguimiento.
2. Una sola URL canónica por intención; noindex solo cuando esté motivado. Las URL antiguas deben redirigir directamente al destino.
3. Breadcrumb visible consistente con BreadcrumbList cuando se incorpore y verifique el marcado. No hacer coincidir por obligación carpetas y jerarquía editorial.
4. Los enlaces importantes deben existir en HTML inicial y tener texto descriptivo; nunca depender exclusivamente de JavaScript.
5. Un solo H1; la revisión editorial es ÚNICA y termina el artículo. No modificar fechas por despliegue sin revisar el contenido.
6. Los importes, plazos, requisitos y fuentes deben estar contrastados por administración y fecha, no deducidos de otra comunidad.
7. El auditor debe inspeccionar el artefacto compilado dist y el menú estático; validar sitemap, canonicals, enlaces y referencias.
8. La clasificación temática se prueba con Search Console. No fusionar ni eliminar URL basándose solo en longitud o cero clics.
9. Priorizar UX móvil, accesibilidad y rendimiento sobre adiciones decorativas.
10. El SEO técnico facilita la comprensión, pero no garantiza indexación ni posición.

## Despliegue gradual
- Fase A: fuente única de navegación con HTML generado en build, mismas rutas en JavaScript, sin cambiar URL/canonical/sitemap.
- Fase B: normalizar plantillas y breadcrumbs mediante catálogo de rutas explícito; evitar inyección automática indiscriminada.
- Fase C: analizar canibalización con consultas reales y aplicar consolidaciones puntuales respaldadas por datos.
- Fase D: estudiar una migración de URL únicamente si su beneficio neto supera el riesgo.


## Estándar visual y editorial obligatorio — Aragón V2.2 (04/12/2026)

Decisión del propietario: todas las páginas de Papeles del Bebé deben respetar el sistema visual de `comunidades/aragon/index.html`. Aplicar a cada intervención del SuperAgente de Contenido y a cualquier edición manual. No crear variantes estéticas arbitrarias. En guías individuales, eliminar imágenes territoriales y banderas; conservar identidad, tipografía, escala H1, breadcrumb discreto, subtítulo específico, CTA pertinente, índice compacto cuando proceda, bloques editoriales, tablas responsive y FAQ. Las herramientas, portada y páginas funcionales conservan su propósito y componentes específicos, usando la misma identidad visual; no imponer contenido editorial artificial.

Orden obligatorio para artículos y hubs: presentación e índice, respuesta rápida, desarrollo y trámites relacionados, FAQ, **bloque de fuentes oficiales al final del contenido**, autoría y fecha editorial única visible, regreso al índice y footer global. No colocar el bloque de fuentes antes de FAQ ni intercalarlo en el desarrollo. Los enlaces oficiales contextuales necesarios para acreditar una afirmación o realizar un trámite sí pueden permanecer junto a ella; el listado consolidado de fuentes siempre va abajo. No añadir una fecha de revisión ficticia por cambios de diseño: conservar la última fecha editorial real. Sin nuevas URL ni cambios de canonical por estilo.

QA de cada lote: comprobar orden de bloques, una fecha visible con time y dateModified coherente cuando exista, equivalencia de CSS con Aragón, anclas/IDs, enlaces oficiales, ausencia de imágenes territoriales en guías, compilación y prueba visual móvil/escritorio. Si falta evidencia, registrar pendiente; no certificar visualmente ni publicar por esta regla sin autorización aplicable. Corregir progresivamente páginas existentes al intervenir en ellas, sin reescritura masiva automática.

## Aragón V2.3 — CTA G obligatorio (04/12/2026)
Elección explícita del propietario: estilo G, fondo lavanda pastel orgánico, icono lineal dibujado, texto oscuro y compacto, sin sombra pesada. Todos los CTA principales editoriales usan la familia compartida `main .hero a.cta-enlace` de style.css, sin CSS local que la sustituya. Organizar mis trámites / Abrir mis trámites: portapapeles; empadronamiento: casa; acción genérica: carrito infantil. Variantes por destino, misma geometría y tipografía. Mantener el enlace y su texto accesible, foco visible, área táctil mínima 44 px, sin recursos remotos ni JS. No modificar botones de formularios, pagos, acciones destructivas o navegación por esta regla. No alterar fechas editoriales por CSS. El SuperAgente de Contenido debe reutilizar este componente y verificar contraste, tamaños, desbordamiento y enlaces en móvil y escritorio antes de publicar.

**Corrección de contraste V2.3:** texto del CTA G en negro #171717 en todos los estados, incluido hover y foco. Nunca texto blanco sobre el fondo pastel. Verificar color computado y contraste en navegador; no basta con el QA estático.

## Herramientas V2.0 — catálogo y distribución
Mantener URLs existentes, catálogo indexable visible, búsqueda global, CTA pastel con texto negro y fuentes oficiales. Digital PR: ofrecer calculadora a clínicas, gestorías y blogs mediante integración voluntaria; evitar atribución obligatoria SEO y envío masivo. Medir aperturas, envíos y resultados con consentimiento, nunca fechas o datos familiares como parámetros de eventos. Comprobar RDL 42/2026 y convalidación en BOE/Congreso antes de modificar reglas, con revisión de casos frontera y régimen transitorio. Pendiente comprobar iframe real y QA visual antes de producción.

## Estándar común de herramientas V2.3
Las trece herramientas del catálogo y su página índice deben cargar `/herramientas/estandar-v23.css` y usar `pb-tool-standard` en body. Referencia visual: Guías, Trámites y Ayudas. Acciones principales de herramientas: `pb-g-action`, derivada del CTA G original con texto negro y fondo orgánico pastel; conservar botones secundarios y destructivos diferenciados. No alterar lógica de formularios, canvas, impresión o descarga por estética. Integración profesional plegada por defecto. QA obligatorio: revisar escritorio y móvil, navegación, contraste computado, formulario y resultado, descargas y generadores; no declarar validación visual sin evidencia. Las nuevas herramientas deben reutilizar esta hoja y no crear estilos alternativos para hero, ancho y CTA. El SuperAgente debe aplicar este contrato. Pendiente QA real de las 14 páginas y widget.

## Secciones principales V2.3 — siete páginas
Portada, Mi panel, Trámites, Guías, Ayudas, Herramientas y Preparativos comparten `/main-sections-v23.css` y `pb-main-section`. Portada conserva su composición de entrada y selector territorial. Referencia Guías: ancho máximo 1120 px, márgenes y escalas tipográficas comunes, buscadores y tarjetas coherentes, CTA G pastel orgánico con texto negro. Mantener enlaces secundarios, estados de revisión, formularios, selectores y funciones de impresión; no aplicar G a acciones destructivas. El SuperAgente debe conservar el contrato y verificar escritorio/móvil y funciones antes de publicar. No modificar fechas de revisión factual por cambios visuales.

**Escala H1 de secciones principales (04/12/2026):** `clamp(2.4rem,4.6vw,3.8rem)` en escritorio y `clamp(2.1rem,9vw,2.9rem)` hasta 760 px, ancho máximo de título 880 px. Mantener jerarquía respecto de H2 y selector territorial compacto. No extender a guías individuales sin revisión específica.

## Herramientas V2.4 — continuidad visual del catálogo
Las nueve herramientas principales solicitadas el 04/12/2026 y el resultado HTML de `/api/calcular-permiso` usan `pb-tool-detail pb-main-section pb-tool-standard`, cabecera y pie comunes, `tools-hero`, escala H1 de catálogo y CTA G. Mantener funciones y rutas, resultados personalizados noindex/no-store, y estilos específicos de impresión. El aspecto de formularios, mapas y resultados requiere comprobación en navegador; la inspección estática no certifica el renderizado. No cambiar fechas de revisión factual ni reglas de prestaciones por una intervención visual. Extender este contrato a nuevas herramientas y resultados generados por servidor.

**Corrección V2.4 (04/12/2026):** conservar el fondo global crema con degradados pastel de `legacy-style.css`; nunca forzar blanco en el body de herramientas. Etiquetas de bloques de formulario a 1rem y H2 a 1.45–1.8rem. Verificar contraste visual entre fondo y tarjetas y escala de etiquetas antes de publicar.

**Calculadora V3:** plantilla aislada `pb-permit-v3`, CSS y JS propios, un formulario POST, GET anterior compatible, respuesta no-store/noindex/no-referrer. Sin carga de analytics ni automatismos de persistencia en esta herramienta; se sacrifica temporalmente medición y recuperación automática del escenario. Preservar el motor normativo y validar en navegador antes de publicar.

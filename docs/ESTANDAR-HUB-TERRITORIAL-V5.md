# Estándar territorial V5.0 — Papeles del Bebé
Complementa ARQUITECTURA-EDITORIAL-V4.md. Fecha: 2026-11-25.
## Intenciones
El HUB /comunidades/{territorio}/ responde a la visión general de ayudas y trámites. La guía específica responde a una única prestación o trámite con requisitos, documentación y pasos. Cataluña mantiene su intención principalmente procedimental; sus guías de ayudas cubren la intención económica. No migrar URLs ni cambiar canonicals por estética.
## Plantilla definitiva

Aragón es la referencia visual. Aplicar los bloques en este orden en los 19 hubs y en la versión catalana de Cataluña.

1. Cabecera con migas de pan, bandera, H1, entradilla y galería existente. H1, entradilla y galería son elementos consecutivos. Conservar las ilustraciones aprobadas y sus textos alternativos. En los territorios sin galería aprobada, la cabecera termina en la entradilla.
2. Respuesta rápida con la decisión principal, los importes, las condiciones y el estado que puedan documentarse.
3. Tarjetas de ayudas y deducciones en verde, guías territoriales en violeta y trámites estatales en naranja. Usar el componente estático que inserta el build en `<!-- pb-territorial-links -->`, inmediatamente después de la respuesta rápida.
4. Resumen económico accesible con seis columnas: medida, importe, organismo, estado y vigencia, fuente oficial y siguiente paso. Usar encabezados de fila y columna y un contenedor desplazable enfocable. Las tablas de detalle pueden conservar sus columnas propias cuando explican un cálculo o plazo concreto.
5. «Encuentra tu situación», un único índice con anclas internas y el componente compartido `pb-hub-situation` de Aragón. Los enlaces a guías y servicios se mantienen en las tarjetas o en el contexto pertinente.
6. Desarrollo territorial de prestaciones, deducciones, normativa, requisitos y procedimientos. Distinguir ayudas autonómicas, municipales y estatales.
7. Herramientas y Mi panel. Usar «Herramientas y calculadoras» cuando el bloque incluya una calculadora. Mantener el comportamiento de las herramientas al moverlas.
8. Checklist en orden práctico, con enlaces a los trámites.
9. Preguntas frecuentes específicas con respuestas verificables.
10. Fuentes oficiales en una lista visualmente sencilla y una sola fecha editorial visible. Actualizar la fecha únicamente después de una revisión real.

Cada guía territorial enlaza al hub mediante migas de pan o un enlace contextual. Mantener URL, canonical, H1, metadatos y correspondencias ES/CA salvo evidencia que justifique un cambio deliberado.

### Mantenimiento por DOT y Codex

DOT mantiene las fuentes, vigencia y revisión de cada ficha con evidencia primaria. Codex mantiene la estructura estática, los componentes de `regional-hubs.css`, el componente de tarjetas de `scripts/territorial-architecture.cjs` y los controles del build. Los atributos `data-hub-block` marcan los diez bloques y el build valida su orden y la tabla en los 20 documentos. Los cambios al contenido jurídico, fechas y estructura se revisan de acuerdo con los permisos vigentes. La revisión de una PR y la autorización de producción son pasos distintos.

## Especialización
Cataluña: trámites y CatSalut; Madrid: autonómica vs municipal; Andalucía: múltiples y tercer hijo; Asturias: concejos y plazos; Valencia: fiscalidad y municipio; Cantabria: natalidad y rural; Castilla y León: Bono y tarjeta; La Rioja: fiscalidad y cuidado infantil.
## Control y mantenimiento
Verificar cifras, vigencia, ámbito, fuentes y compatibilidades; distinguir ejercicio fiscal 2025 de 2026/2027. No afirmar convocatorias futuras. Fecha de revisión no equivale a vigencia. Validar accesibilidad móvil, enlaces, canonical, sitemap y redirecciones en dist. Contrastar canibalización con Search Console por consulta/página antes de consolidar. No prometer posiciones ni citas IA.
SuperAgente: vigilancia factual y revisión de impacto transversal. No modificar estructura SEO, títulos, enlaces, fechas o plantilla por calendario. Mantener política de estabilidad y controles de publicación existentes. Cambios legales únicamente por evidencia y reglas de aprobación vigentes.

## Fuentes oficiales — estándar minimalista de guías (2026-12-07)
En guías con #accesos-guia, usar section.bloque-confianza después de FAQ y antes de revision-sitio. Título H2 discreto, enlaces descriptivos en líneas independientes, texto de revisión breve y fecha real. Sin tarjetas, fondos coloreados, columnas ni botones. CSS común en style.css; no replicar estilos inline. Conservar fuentes y advertencias jurídicas necesarias. Validar en móvil y escritorio; no alterar bloques promocionales de hubs.

Referencia visual obligatoria: /titulo-familia-numerosa-baleares/. Las listas de fuentes deben ser visualmente equivalentes a párrafos de enlaces: sin relleno, bordes, fondos, viñetas ni tarjetas, incluso si la plantilla antigua usa ul/li. Fecha editorial con tipografía y espaciado comunes. No eliminar información jurídica por estética.

## Entradillas y trazabilidad territorial (2026-12-07)

Los 19 hubs y la versión catalana de Cataluña usan una sola entradilla después del H1 y antes de las ilustraciones. Resume una decisión y enlaza la sede o ficha que el hub ya cita. El bloque de respuesta rápida continúa como explicación detallada. La tipografía móvil deja visible la entradilla. El índice de situación se sitúa después de la tabla económica. Se completa el Open Graph textual de Canarias, Castilla-La Mancha, Baleares, Navarra y Murcia a partir del título, descripción y canonical existentes. Se conservan las imágenes aprobadas, URLs, fechas editoriales, H1, canonicals, hreflang, FAQ y contenido jurídico de detalle.

El SuperAgente audita la posición, longitud, unicidad, enlaces de las entradillas y sintaxis JSON-LD. El informe enumera las fuentes cerca de las afirmaciones y el control se repite sobre el HTML compilado. El audit de sitio comprueba enlaces y sitemap, el audit territorial conserva los pares hub/guía y el audit de imágenes mantiene sus presupuestos. La auditoría de entradillas trabaja en modo lectura y no certifica vigencia jurídica, disponibilidad externa ni datos de rendimiento.

### Evidencia y pendientes

- Se usaron las referencias oficiales citadas en los hubs. La comprobación HTTP de 22 enlaces de las entradillas recibió un 403 del proxy. Esto deja pendiente su revisión jurídica en las sedes, sin cambiar importes, plazos ni fechas de verificación.
- Sin acceso a Search Console, el solapamiento se mantiene como hipótesis. Comparar por consulta, página, país y dispositivo los clics, impresiones y cambios de URL de destino antes de ajustar títulos orgánicos o redirecciones.

| Consultas a revisar | Hub y guía |
| --- | --- |
| ayudas por nacimiento Galicia, Tarxeta Benvida, requisitos Tarxeta Benvida | /comunidades/galicia/ y /tarxeta-benvida/ |
| ayudas por nacimiento Castilla y León, Bono Nacimiento, solicitud Bono Nacimiento | /comunidades/castilla-y-leon/ y /bono-nacimiento-castilla-leon/ |
| ayudas nacimiento Madrid, ayuda autonómica natalidad Madrid, cheque bebé Ayuntamiento | /comunidades/comunidad-de-madrid/, /ayuda-natalidad-madrid/ y /cheque-bebe-madrid/ |
| ayudas nacimiento Comunidad Valenciana, deducción por nacimiento, cheque bebé València | /comunidades/comunidad-valenciana/, /deduccion-nacimiento-comunitat-valenciana/ y /ayuda-nacimiento-valencia/ |
| ayudas nacimiento Asturias, convocatoria Principado | /comunidades/asturias/ y /ayuda-nacimiento-asturias/ |

Medir Core Web Vitals de campo cuando haya datos y contrastar LCP, INP y CLS por dispositivo. La revisión de navegador comprueba visibilidad, orden y desbordamiento de la entradilla y no sustituye los datos de campo. Las ilustraciones y su carga permanecen según el estándar visual aprobado. Las tarjetas sociales que carecen de imagen específica pueden abordarse con un recurso editorial común cuando esté disponible.

La validación local del lote cubrió 20 páginas con una entradilla válida y 28 pares hub-guía sin incidencias. Compilar y auditar el sitio dio 0 errores y 19 avisos SEO. La auditoría de imágenes comprobó 43 WebP y 47 apariciones. Chromium pasó 80 comprobaciones específicas y 133 casos en el control general de diseño. También pasaron 115 pruebas de Python y 8 del calculador. La PR #156 incorpora el contraste posterior descrito a continuación.

### Contraste posterior de las fuentes (2026-12-07)

Una vez habilitado el acceso, respondieron 19 de las 22 referencias del lote inicial. Las fichas de Asturias y Aragón confirmaron el cierre de los plazos ordinarios; la Junta de Extremadura marcó su convocatoria fuera de plazo, y Navarra mostró la ayuda monoparental en resolución. En Murcia, la publicación del 30 de septiembre y el plazo de diez días hábiles confirman el cierre del plazo ordinario. Las fichas de Madrid y València distinguen el ámbito municipal del autonómico. El portal cántabro de natalidad devolvió un 403 y la entradilla enlaza ahora el manual de Renta 2025 de la Agencia Tributaria, consultado correctamente. Las dos referencias de Cataluña redirigen a la sede electrónica del nuevo dominio `web.gencat.cat`, pendiente de comprobación en este entorno.

Las entradillas de Cataluña (ES y CA) enlazan al trámite estatal de deducción por maternidad, que la Agencia Tributaria documenta con sus requisitos y la opción de abono anticipado. La referencia de Gencat queda en el apartado previo sobre la prestación catalana. Su destino no se pudo consultar en este entorno.

### Verificación de la referencia de Aragón

La comprobación en producción del hub de Aragón a 390 y 1440 px confirmó el orden de los bloques, siete enlaces oficiales en la tabla y ausencia de desbordamiento horizontal de página. Los dos anuncios municipales de Zaragoza respaldan los importes de 300 y 400 € como medida anunciada. La ficha de Teruel confirma el periodo de nacimientos o adopciones cubierto y el plazo individual ordinario de 30 días. El enlace a la noticia de Teruel devolvió HTTP 403 en este entorno.

### Créditos de las banderas incorporadas

Las banderas se sirven localmente como PNG de 90 × 60 píxeles, rasterizados a partir de los SVG de Wikimedia Commons. Cada ficha identifica los autores y las condiciones de reutilización del archivo original.

- [Canarias — Zirland, atribución indicada en la ficha](https://commons.wikimedia.org/wiki/File:Flag_of_the_Canary_Islands.svg)
- [Castilla-La Mancha — Xinese-v](https://commons.wikimedia.org/wiki/File:Flag_of_Castile-La_Mancha.svg)
- [Ceuta — Ulaidh, con trabajo previo de HansenBCN, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Flag_of_Ceuta.svg) · [Licencia](https://creativecommons.org/licenses/by-sa/4.0/)
- [Extremadura — IgnisFatuus](https://commons.wikimedia.org/wiki/File:Flag_of_Extremadura,_Spain.svg)
- [Islas Baleares — ficha del archivo original](https://commons.wikimedia.org/wiki/File:Flag_of_the_Balearic_Islands.svg)
- [La Rioja — jynus, CC BY 2.5](https://commons.wikimedia.org/wiki/File:Flag_of_La_Rioja_(with_coat_of_arms).svg) · [Licencia](https://creativecommons.org/licenses/by/2.5/)
- [Melilla — ficha y atribuciones del original, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Flag_of_Melilla.svg) · [Licencia](https://creativecommons.org/licenses/by-sa/3.0/)
- [Navarra — Miguillen](https://commons.wikimedia.org/wiki/File:Bandera_de_Navarra.svg)
- [Región de Murcia — ficha del archivo original](https://commons.wikimedia.org/wiki/File:Flag_of_the_Region_of_Murcia.svg)

## Ilustraciones de los nueve hubs restantes

La galería se inserta en la cabecera inmediatamente después de la entradilla. La referencia de escala, contorno y gama de color es Aragón. Las galerías de una o dos ilustraciones se centran con variantes de la cuadrícula compartida. Todas las figuras tienen un pie con ciudad y monumento, texto alternativo descriptivo e imagen WebP de 360 × 220 px. La quinta figura y las siguientes se cargan de forma diferida. El control de imágenes comprueba hasta 30 KiB por archivo y 180 KiB por galería.

| Hub | Cobertura |
| --- | --- |
| Navarra | Ciudadela de Pamplona |
| La Rioja | Concatedral de la Redonda, Logroño |
| Castilla-La Mancha | Pasaje de Lodares, Albacete · Puerta de Toledo, Ciudad Real · Casas Colgadas, Cuenca · Palacio del Infantado, Guadalajara · Alcázar de Toledo |
| Extremadura | Torre de Bujaco, Cáceres · Puerta de Palmas, Badajoz |
| Región de Murcia | Catedral de Murcia |
| Islas Baleares | Catedral de Mallorca, Palma |
| Canarias | Catedral de Santa Ana, Las Palmas de Gran Canaria · Auditorio de Tenerife, Santa Cruz de Tenerife |
| Ceuta | Murallas Reales |
| Melilla | Melilla la Vieja |

La comprobación visual compara los rasgos del monumento, su silueta y su legibilidad a tamaño de tarjeta. Entre las referencias de detalle figuran la [Ciudadela de Pamplona](https://commons.wikimedia.org/wiki/File:Ciudadela_de_Pamplona.JPG), la [Catedral de Palma](https://commons.wikimedia.org/wiki/File:Kathedrale_von_Palma_II.jpg), la [Torre de Bujaco](https://commons.wikimedia.org/wiki/File:Caceres_torre_de_Bujaco_ermita_de_la_Paz.jpg) y el [frente de la Marina de Melilla](https://commons.wikimedia.org/wiki/File:Frente_de_La_Marina.jpg). Las fotografías de referencia quedan fuera del sitio publicado.

### Revisión editorial y control

Se contrastaron 15 páginas oficiales enlazadas desde las respuestas rápidas y las tablas. La sede navarra indica que la ayuda monoparental de 2026 está en resolución. El Gobierno de La Rioja marca el Bono Infantil 2026/27 fuera de plazo de solicitud. La Junta de Extremadura confirma que su convocatoria rural de 500 € cerró el 30 de septiembre de 2026. La orden de Murcia establece diez días hábiles desde el día siguiente a su publicación. Se conservan las fechas editoriales, el título principal, los metadatos y las URLs de los nueve hubs. En el control de 42 destinos externos, el único 404 fue el enlace antiguo a la guía sanitaria de Extremadura. Se sustituyó por el Centro de Salud Online del SES, cuya respuesta HTTP 200 se verificó.

La comprobación GEO/AEO revisa si la respuesta identifica organismo, ámbito, ejercicio, estado y fuente, así como la sucesión de bloques y la validez del JSON-LD compilado. Los controles locales aportan evidencia técnica. El rendimiento de campo, la indexación efectiva y las métricas de búsqueda se validan en su entorno correspondiente cuando se publique.

En esta tanda, la auditoría del sitio revisó 222 documentos y mantuvo 184 URLs en el sitemap, con 0 errores y 19 avisos. El control de imágenes cubrió 20 galerías, 58 archivos y 62 apariciones. Las nueve páginas y el hub de Aragón se comprobaron en 390, 768 y 1440 px, con 30 casos sin desbordamiento de página ni incidencias automáticas de axe en el contenido principal. Pasaron 115 pruebas de Python, 8 de Node y 133 de diseño global.

En coordinación, DOT mantiene la vigilancia de convocatorias y la correspondencia entre resumen, tabla, guía y fuente oficial. Codex mantiene la galería compartida, los presupuestos de imágenes y las pruebas del build. Esta tanda se prepara en una única PR. La publicación en producción queda pendiente de la autorización del propietario.

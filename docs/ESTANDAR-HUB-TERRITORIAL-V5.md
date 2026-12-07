# Estándar territorial V5.0 — Papeles del Bebé
Complementa ARQUITECTURA-EDITORIAL-V4.md. Fecha: 2026-11-25.
## Intenciones
El HUB /comunidades/{territorio}/ responde a la visión general de ayudas y trámites. La guía específica responde a una única prestación o trámite con requisitos, documentación y pasos. Cataluña mantiene su intención principalmente procedimental; sus guías de ayudas cubren la intención económica. No migrar URLs ni cambiar canonicals por estética.
## Plantilla flexible
1. H1 único, entradilla territorial y acceso a Mi panel. Title y descripción adaptados a intención, sin años ni cifras obligatorios.
2. Respuesta rápida visible: importe, naturaleza, ámbito, condición y ejercicio cuando se conozcan. No confundir deducción, subvención, tarjeta o pago mensual.
3. Tabla resumen accesible, con fuentes y fechas por medida; columnas medida, tipo, cuantía, condición y plazo. No duplicar tablas existentes ni inventar datos para rellenar huecos.
4. Desarrollo territorial: ejemplo orientativo, excepciones, compatibilidad únicamente contrastada, ayudas municipales solo verificadas. Enlaces descriptivos a guías existentes.
5. Ruta práctica breve con servicio de salud territorial y enlaces a trámites estatales. Priorizar vencimientos individuales.
6. Situaciones familiares y FAQ específicas según necesidad, sin número mínimo. Fuentes primarias directas y una fecha editorial real coherente con dateModified.
7. Cada guía territorial debe enlazar al HUB mediante breadcrumb o enlace contextual temprano. Mantener la jerarquía de navegación existente y verificar HTML compilado. No crear guías sin intención diferenciada.
## Especialización
Cataluña: trámites y CatSalut; Madrid: autonómica vs municipal; Andalucía: múltiples y tercer hijo; Asturias: concejos y plazos; Valencia: fiscalidad y municipio; Cantabria: natalidad y rural; Castilla y León: Bono y tarjeta; La Rioja: fiscalidad y cuidado infantil.
## Control y mantenimiento
Verificar cifras, vigencia, ámbito, fuentes y compatibilidades; distinguir ejercicio fiscal 2025 de 2026/2027. No afirmar convocatorias futuras. Fecha de revisión no equivale a vigencia. Validar accesibilidad móvil, enlaces, canonical, sitemap y redirecciones en dist. Contrastar canibalización con Search Console por consulta/página antes de consolidar. No prometer posiciones ni citas IA.
SuperAgente: vigilancia factual y revisión de impacto transversal. No modificar estructura SEO, títulos, enlaces, fechas o plantilla por calendario. Mantener política de estabilidad y controles de publicación existentes. Cambios legales únicamente por evidencia y reglas de aprobación vigentes.

## Fuentes oficiales — estándar minimalista de guías (2026-12-07)
En guías con #accesos-guia, usar section.bloque-confianza después de FAQ y antes de revision-sitio. Título H2 discreto, enlaces descriptivos en líneas independientes, texto de revisión breve y fecha real. Sin tarjetas, fondos coloreados, columnas ni botones. CSS común en style.css; no replicar estilos inline. Conservar fuentes y advertencias jurídicas necesarias. Validar en móvil y escritorio; no alterar bloques promocionales de hubs.

Referencia visual obligatoria: /titulo-familia-numerosa-baleares/. Las listas de fuentes deben ser visualmente equivalentes a párrafos de enlaces: sin relleno, bordes, fondos, viñetas ni tarjetas, incluso si la plantilla antigua usa ul/li. Fecha editorial con tipografía y espaciado comunes. No eliminar información jurídica por estética.

## Entradillas y trazabilidad territorial (2026-12-07)

Los 19 hubs y la versión catalana de Cataluña usan una sola entradilla después del H1 y antes de las ilustraciones. Resume una decisión y enlaza la sede o ficha que el hub ya cita. El bloque de respuesta rápida continúa como explicación detallada. En los hubs con la plantilla anterior, los accesos rápidos siguen disponibles tras la presentación y la tipografía móvil deja visible la entradilla. Se completa el Open Graph textual de Canarias, Castilla-La Mancha, Baleares, Navarra y Murcia a partir del título, descripción y canonical existentes. Se conservan las imágenes aprobadas, URLs, fechas editoriales, H1, canonicals, hreflang, FAQ y contenido jurídico de detalle.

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


## Continuidad técnica — 2026-12-07

- Main verificado en `6d9b4e634f958473148e81d71c526132bb26c136` (PR #156), estado Vercel success. PR #154 y #155 fusionadas: renovación y unificación de ilustraciones territoriales.
- PR #157 abierta y fusionable, head `b1bafe3f37e43fac0186b39d7390ec9e7cf065e1`: adelanta respuesta y tabla de Aragón, índice único, título territorial y fuente/siguiente paso en siete filas. Según su descripción, build, auditoría, 115 pruebas Python, 8 del calculador y Chromium en cuatro tamaños superados. Zaragoza y Teruel pendientes de comprobación externa por bloqueo del proxy.
- Retomar revisando PR #157 y sus checks, validar visualmente y contrastar fuentes pendientes; fusionar únicamente con autorización. Después documentar el patrón definitivo y adaptar los restantes hubs sin crear URLs ni duplicar contenido. Revisar Search Console antes de cambios de títulos adicionales.
- Mantener auditorías automáticas de solo lectura y reglas de publicación factual existentes. Evitar duplicar tareas entre desarrollo asistido y SuperAgente. No afirmar revisión jurídica ni despliegue sin evidencia.
- Revisar si PR #153 quedó sustituida por #154/#155 y si #147 sigue siendo necesaria; no cerrar ni fusionar automáticamente.

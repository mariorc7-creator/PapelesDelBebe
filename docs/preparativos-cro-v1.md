# Preparativos CRO v1

Fecha: 2026-12-03. PR #116, rama batch/preparativos-cro-v1. No desplegar sin autorización.

## Objetivo
Aumentar navegación comercial y clics de afiliación desde el contenido de embarazo sin deteriorar SEO, confianza ni seguridad infantil.

## Cambios
- Hub Preparativos: hero, comparativas por encima del contenido informativo, CTA por etapa y acceso por presupuesto a guías existentes.
- Seis guías comerciales: acceso directo a modelos y CTA Amazon con mayor contraste. Se conservan destinos, identificadores y avisos publicitarios; no se añaden precios ni rankings.
- Captación contextual desde Antes del parto y Lista de nacimiento; lista mínima enlaza las comparativas y distingue cinco categorías analíticas de afiliación.
- Evento preparativos_cta_click del hub únicamente con consentimiento GA4. Eventos affiliate_click de enlaces existentes; compras reales se miden en Amazon Afiliados, no en GA4.

## QA y medición
CI editorial y SEO en verde para 71f42f7. Cambios posteriores pendientes de CI y navegador. Medir sesiones, CTR interno, clics afiliados por categoría, pedidos y comisiones reales. Sin previsiones como hechos. No se han añadido imágenes: validar derechos y recursos antes de hacerlo. Pendiente QA de móvil/tablet/escritorio y revisión del funnel. Mantener separación entre contenido informativo y comercial.

## Sprint 4
CI editorial y SEO superado en 491042c. Se añaden seis ilustraciones SVG originales, decorativas y sin dependencia de imágenes externas en el hub. QA Chromium: diez rutas en tres resoluciones, controles de desbordamiento, enlaces de afiliación, CTA y navegación; captura de evidencia. Pendiente resultado e inspección visual. Sin despliegue.

## V2 comercial (PR #117, sin despliegue)
Seis comparativas de cuatro modelos (24), tablas de decisión y enlaces por producto. Nuevos modelos con ficha de fabricante; no fotos nuevas ni precios verificados. El hub sigue el estilo Trámites/Herramientas. Segmentación por perfil, regalos con tres rangos orientativos, CTA viral para invitados de lista de nacimiento y medición de compartición con consentimiento. Pendientes: QA, verificación visual, cálculo interactivo de presupuesto, validación de demanda, canales externos (Pinterest), acuerdos con tiendas y afiliación adicional. No se publica sin autorización.

## Presupuesto y control de publicación
Calculadora con importes introducidos por el usuario, saldo y exceso; sin precios inventados ni almacenamiento. El QA editorial bloqueó lista-nacimiento/app.js por alcance técnico. Se restaura ese archivo de main y se trasladan las mejoras de interfaz y medición a la página HTML; los eventos share_*_intent miden intención, no compartición completada. No se altera ni se debilita el validador. Pendiente nueva ejecución y contraste de fichas de modelos nuevos antes de publicar.

## Plantilla común
Hub basado en tools-main, tools-hero, tool-panel, tools-grid y tool-card de Herramientas, navegación común; se eliminan reglas y scripts antiguos del asistente inexistente. CSS local reducido de 33090 a 3615 caracteres. QA anterior: SEO/editorial correcto; navegador falló al restablecer calculadora en tres resoluciones. Se corrige temporización de reset y se comprueba estado resultante. Autorización explícita de publicación del usuario, condicionada a QA.

## Comparativas horizontales
Cuatro tarjetas por fila en escritorio (más de 900 px), dos en tablet, una en móvil estrecho. Fotografías contenidas en 165–175 px, sin recortes; misma estructura para 24 referencias. Se conservan fotografías existentes; los 14 modelos sin foto muestran indicación explícita de imagen pendiente de autorización y enlace al fabricante. No se inventan fotos ni derechos de uso. QA incluye comprobación de fila y alturas en escritorio. Pendiente completar imágenes autorizadas y revisar visualmente. Sin publicación automática.

## Imágenes candidatas de los 14 modelos
Se integran en PR borrador referencias exactas obtenidas de fichas de fabricante y distribuidores públicos, con atribución y sin descargar/republicar archivos localmente. La disponibilidad pública no acredita licencia comercial: autorización y comprobación de carga de todos los CDN siguen pendientes. Algunas URL de Chicco y Hauck se obtuvieron de enlaces de sus fichas pero el navegador de investigación no pudo recuperar sus bytes. El QA local aísla tráfico externo y solo verifica estructura; no demuestra carga remota. No publicar sin resolver estas comprobaciones.
- CYBEX Sirona Gi i-Size: CYBEX — https://www.cybex-online.com/dw/image/v2/BFHM_PRD/on/demandware.static/-/Sites-cybex-master-catalog/default/dw796882ba/images/products/10104677/cyb_24_eu_y045_sironagi_mgbl_1921ee2aa7d1de70.jpeg?q=85&sh=815&sm=fit&strip=false&sw=815
- Maxi-Cosi Mica 360 Pro — [idealo](https://www.idealo.de/preisvergleich/OffersOfProduct/204850076_-mica-360-pro-authentic-black-maxi-cosi.html)
- Joie Signature finiti: Pikolin — https://cdn.myshopamine.com/images/1123/iimg/original/image_36776.jpg?fors3=yes
- Joie versatrax: Safe 'n Sound — https://www.safensound.com.my/cdn/shop/files/S1803EAPEB000_Versatrax_Pebble_RtAng_Cs_cc_HR.jpg?v=1772417681&width=1024
- Medela Harmony: Medicaleshop — https://cdn.medicaleshop.com/3b5e944b-eb4b-4694-9e79-473b3b6d6c92_2d38bb14-95e9-4e3b-a191-10a7f2c33db5_image-3.jpg
- Philips Avent SCF395/01 — [idealo](https://www.idealo.de/preisvergleich/OffersOfProduct/209648858_-scf395-01-philips.html)
- Chicco Crescendo Up: Chicco — https://cdn.artsana.com/assets/chicco/images/00087046100000_000_01_08704610026052000_1280x1280.jpg?ts=1789132220197
- Chicco Meraviglia: Chicco — https://cdn.artsana.com/assets/chicco/images/00087149320000_000_01_08714903225062300_1280x1280.jpg?ts=1756802410484
- Chicco Next2Me Essential: Chicco — https://cdn.artsana.com/assets/chicco/images/08087042670000_000_01_08704286722061300_1280x1280.jpg?ts=1677082511605
- Chicco Next2Me Magic Evo: Chicco — https://cdn.artsana.com/assets/chicco/images/05087041400000_000_01_08704154022112803_1280x1280.jpg?ts=1674555312314
- Chicco Next2Me Forever: Chicco — https://cdn.artsana.com/assets/chicco/images/08079650610000_000_01_07965086122060807_1280x1280.jpg?ts=1666772160556
- Chicco Next2Me Armonia: Chicco — https://cdn.artsana.com/assets/chicco/powerimages/07087142610000_000_07087142610000_000_01_087140761240822_0_1280x1280.jpg?ts=1732790416927
- Hauck Dream N Play Plus: Hauck — https://www.hauck.de/cdn/shop/files/0ea6655f6e92d9834_f6b4ec6a-a96e-4830-90d0-4a9b826bf4e7.jpg?v=1793027579&width=416
- Hauck Sleep N Play Go Plus: Hauck — https://www.hauck.de/cdn/shop/files/fa926595317a6b6da.jpg?v=1793026144&width=416

## QA remoto de fotografías
Se añade una segunda comprobación Chromium que habilita únicamente recursos de imagen de los servidores de las referencias y valida decode/naturalWidth/naturalHeight de las 24 fotos, con capturas de las tarjetas. No equivale a comprobar derechos de uso comercial, que siguen pendientes. No se debilita el QA estructural.

## Integración tras restauración del diseño original
Se integra main 38548af8 sin cambios en desktop-compact.css ni en la escala 85%. Comparación de cambios desde base ba778455: ningún archivo compartido entre ambos lotes. Se conservan las diez rutas del PR y se repite QA en la versión combinada. La disponibilidad de imágenes pasó en el QA anterior; derechos comerciales y correspondencia visual no acreditados. No publicar fotos nuevas sin resolver ese control.

## QA de escala combinada
Las seis comparativas pasan geometría de tarjetas pero el control de altura de CTA de 44px físicos falla en desktop al aplicar zoom 0.85. Se conserva mínimo de 44px de diseño antes del zoom, 44px efectivos en móvil y mínimo absoluto de 24x24px; no se cambia CSS ni se agrandan botones. Pendiente ejecución. Los derechos y correspondencia de imágenes siguen sin acreditarse.

## Sustitución Sleep N Easyfold
QA 47078208488: estructura aprobada, 23/24 fotos decodificadas; Autour de Bébé devuelve imagen no decodificable. Sustituida por referencia visual de la ficha oficial Hauck (EAN 4007923600924): https://media.hauck.de/alterra-base/mimes/get/c31568f5f2c3240c9?type=webp&width=1946. Imagen oficial localizada visualmente, no implica licencia comercial. Usuario autoriza publicar paquete completo; pendiente nuevo QA y permisos de terceros.

## Revisión de cuatro fotos externas de Preparativos

Las imágenes de Philips devolvían HTTP 403. Las de El Corte Inglés presentaban fallos intermitentes en Chromium. La imagen del fabricante de la Mica 360 Pro falló en GitHub Actions. Para Mica 360 Pro y SCF395/01 se actualizaron las fuentes de la lista anterior. Las otras dos referencias son las siguientes.

- CYBEX Balios S Lux — [CYBEX](https://www.cybex-online.com/es/es/p/st-go-balios-s-lux-4.html)
- Philips Avent SCF532/11 — [idealo](https://www.idealo.de/preisvergleich/OffersOfProduct/206829439_-hands-free-elektrische-doppelmilchpumpe-scf532-11-philips-avent.html)

Las cuatro tarjetas identifican la fuente y solicitan la imagen sin enviar el referente. La prueba `scripts/qa-preparativos-photos.cjs` verificó la decodificación de 24 de 24 fotos. La disponibilidad puede cambiar y sigue pendiente confirmar los derechos de uso comercial antes de publicar.

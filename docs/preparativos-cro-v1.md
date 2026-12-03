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

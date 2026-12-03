# Compactación desktop V1

Fecha: 2026-12-03. Rama técnica independiente, base ba7784552a345cb412480b009e3790c035b41d42. No mezclar con PR #118 de comparativas.

## Decisión
La captura de Cataluña muestra título incompleto en el primer viewport, con exceso de espacios y tamaño de H1. El sistema heredado permite 78 px de H1 y rellenos superpuestos. Mantener identidad visual y contenido, sin zoom global.

## Implementación
- Hoja única desktop-compact.css, cargada por build después de enlaces de estilos específicos. Solo min-width 1024px.
- H1 editorial 32–42px, portada 40–48px; cabecera 68px objetivo; contenedores 1160px máximo y espaciados compactos. Migas, selector ES/CA y navegación contextual conservados.
- No se cambia HTML editorial, rutas, metadatos, ayudas ni afiliación. No se altera deliberadamente móvil/tablet.
- QA Chromium para portada, directorios, preparativos, guías representativas, los hubs territoriales y versión catalana, a 1366x768, 1920x1080 y 390x844. Comprueba H1 completo en desktop, tamaño, overflow y genera capturas. Pendiente ejecución y revisión visual. No publicar sin autorización.

## QA iteración 2
Primer QA: único fallo de desbordamiento en portada 1366x768. Cataluña: H1 completo entre y=419 y y=513, fuente 40,98 px y cabecera 69 px. Se limita la geometría del hero de portada y se retiran sus pseudo-elementos decorativos externos; hipótesis de causa pendiente de nuevo QA, que ahora incluye diagnóstico de elementos desbordados. Usuario autoriza publicar tras validación.

## UX V2 minimalista — 03/12/2026
Petición del usuario: quitar sensación de gigantismo, exceso de botones, cajas y texto. Se conserva hoja compartida, sin duplicar arquitectura. H1 32–36px, H2 24px, H3 18px, cuerpo principal 16px, cabecera 64px objetivo. Portada: selector territorial compacto neutro, menos fondos y sombras, enlaces secundarios discretos, ancho editorial 1080px y componentes de portada 880px. Hubs: selector de idioma en la misma franja, migas sin caja, navegación contextual como enlaces, enlaces territoriales como listas con divisores. Herramientas: tarjetas planas, acciones principales conservadas. Sin cambios editoriales ni de rutas. Desktop >=1024px; móvil sigue intacto en esta entrega. QA ampliado para proporción H2/H1 y selector territorial completo en primer viewport. Pendiente validación y autorización de PROD de este nuevo paquete. PR #118 permanece independiente.

## Rectificación solicitada: diseño original con escala 85%
El usuario rechaza los cambios estéticos V1/V2 y confirma que desea exactamente el efecto de zoom-out del navegador. Se sustituye íntegramente la hoja de overrides por una regla CSS zoom:0.85 en html para escritorio >=1024px; no se cambian fondos, colores, bordes, pesos, estructura ni estilos individuales. Se usa CSS zoom (no transform) para preservar flujo de layout. Navegadores sin soporte mantienen diseño original; el zoom manual del navegador sigue disponible. El efecto puede variar respecto al zoom nativo en media queries. QA de H1 visible, overflow, escala y conservación de colores, y móvil sin reducción. No se toca contenido ni PR #118. Pendiente QA y revisión visual.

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

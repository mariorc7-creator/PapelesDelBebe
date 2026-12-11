# Hoja de ruta de experiencia de usuario

Papeles del Bebé · 11 de diciembre de 2026

Queremos que una familia obtenga un plan útil en menos de un minuto desde el móvil, sin registro y sin repetir información. Falta medir ese tiempo con familias.

| Orden | Prioridad | Impacto estimado | Resultado esperado |
| --- | --- | --- | --- |
| 1 | Unificar cuestionario, comunidad y Mi panel | Muy alto | Elegir el territorio una vez y retomar las respuestas y las marcas en el mismo navegador. |
| 2 | Simplificar la portada | Muy alto | Elegir entre «Antes del parto», «Acaba de nacer» y «Continuar mis trámites» desde la primera pantalla. |
| 3 | Personalizar las siguientes gestiones | Muy alto | Ver la siguiente acción, la documentación y lo que queda pendiente según la situación familiar. |
| 4 | Incorporar un calendario de plazos | Muy alto | Distinguir plazos oficiales de recomendaciones y añadir recordatorios a Google Calendar y Apple Calendar. |
| 5 | Mejorar el buscador personalizado de ayudas | Muy alto | Mostrar requisitos, compatibilidades, importes orientativos y fuentes oficiales sin dar por concedida ninguna ayuda. |
| 6 | Simplificar las guías | Alto | Encontrar dónde, cómo y cuándo hacer cada trámite, su coste, los documentos necesarios y el enlace oficial antes del detalle. |
| 7 | Mejorar el diseño móvil | Alto | Poder completar el recorrido con una mano, con teclado o con lector de pantalla y retomarlo tras una interrupción. |
| 8 | Evolucionar PapelesIA | Alto | Resolver dudas concretas con fuentes oficiales y fechas de revisión. Pedir consentimiento antes de usar información personal. |

Las prioridades 1 y 2 están publicadas. La prioridad 3 está implementada en la rama de trabajo y pendiente de publicación. La siguiente es la prioridad 4.

## Entrega 1 · Un único recorrido

- La portada, el cuestionario y Mi panel comparten la selección de las 17 comunidades y las dos ciudades autónomas. La selección más reciente sustituye a la anterior. Al quitarla se conservan las demás respuestas.
- Desde Mi panel se puede empezar, continuar o abrir el plan. El cuestionario omite la pregunta de territorio si ya se conoce. Se puede volver atrás para cambiarlo.
- El panel resume siete apartados. La lista personalizada puede contener varias ayudas dentro de un mismo apartado. Revisar una de ellas conserva las demás pendientes. Una marca indica revisión, nunca aprobación administrativa.
- Los datos se guardan en el navegador. No se envían respuestas en los enlaces entre pantallas. Reiniciar las marcas y borrar el plan completo son acciones distintas.

### Verificación

Probar desde el móvil y el escritorio con una familia nueva, otra con respuestas anteriores y otra con varias ayudas. Interrumpir el cuestionario, volver desde Mi panel, cambiar de territorio y comprobar los enlaces sanitarios. Repetir tras recargar, con dos pestañas y con el almacenamiento bloqueado.

Las pruebas de `scripts/qa-plan-familiar.py` cubren estos recorridos y la incorporación de ayudas al modificar las respuestas. Ejecutarlas junto con `scripts/qa-tramites-ux.py` tras compilar con `node scripts/build-static.cjs` y servir `dist` en `127.0.0.1:8012`.

## Entrega 2 · Una portada con tres rutas

- «Antes del parto» lleva a las tres gestiones que se pueden adelantar durante el embarazo.
- «Acaba de nacer» lleva al organizador y los siete pasos tras el nacimiento.
- «Continuar mis trámites» abre Mi panel, retoma la pregunta pendiente o muestra el plan personalizado según las respuestas guardadas en el navegador. En la portada solo se muestra el estado del cuestionario.
- Los accesos al Registro Civil, la Seguridad Social, la tarjeta sanitaria y los documentos siguen disponibles junto al selector de ayudas por territorio.

### Verificación

Tras compilar y servir la web localmente, ejecutar `python scripts/qa-portada.py`. La prueba verifica en Chromium que las tres rutas son visibles con el aviso de cookies en diez tamaños de pantalla, desde 320 × 568 hasta 1920 × 1080. También recorre los enlaces con teclado y comprueba que el acceso al plan cambia al continuar el cuestionario en otra pestaña, terminarlo o borrarlo.

## Entrega 3 · El siguiente trámite de cada familia

- Mi panel usa la fecha del nacimiento, el territorio, la situación laboral y las respuestas familiares que ya conoce. Sin respuestas, ofrece una ruta general de siete gestiones. La familia puede abrir cualquiera desde la lista.
- Primero orienta sobre el Registro Civil, la cobertura sanitaria y la tarjeta con pediatría. Si una gestión está en curso, muestra cómo consultarla y recomienda otro paso que se pueda preparar. El permiso y las ayudas específicas también aparecen en paralelo para poder revisar sus plazos.
- Los estados «Pendiente», «En trámite» y «Esperando respuesta» mantienen abierto el paso. «Revisado», «Finalizado» y «No me corresponde» suman al contador de revisión. Las marcas anteriores conservan el estado «Revisado». Solo la familia actualiza el estado. Ninguna marca acredita una resolución oficial.
- Se puede elegir la vía sin certificado digital y consultar soluciones para cada trámite. El panel y la herramienta de documentos comparten las marcas del navegador. La lista es orientativa y no recoge archivos ni números de identificación.
- «Reiniciar mis pasos» elimina los estados y revisiones. «Borrar mi plan» elimina además las respuestas, el territorio, la preferencia de acceso y las marcas de los documentos. El resumen imprimible recoge los estados y la siguiente gestión. El recordatorio opcional sigue usando una fecha elegida por la familia.

### Verificación

Ejecutar `python scripts/qa-panel-personalizado.py` sobre la web compilada y servida en `127.0.0.1:8012`. La prueba recorre los siete trámites a 320 y 1280 píxeles, comprueba los enlaces internos de ayuda, el cambio de estado desde una guía, las marcas compartidas entre pestañas, el resumen imprimible, el borrado y el comportamiento sin permisos de escritura.

## Métricas para la siguiente revisión

Medir el tiempo hasta el primer plan, los abandonos por paso y cuántas veces hay que introducir el territorio en un recorrido. No registrar fechas de nacimiento ni respuestas familiares en analítica.

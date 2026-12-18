# Papeles del Bebé · Guía de implementación

**Última revisión** · 18 de diciembre de 2026<br>
**Siguiente entrega** · [07. Ayudas por municipio](#07-ayudas-por-municipio)
**Objetivo** · Una familia debe poder averiguar qué le toca, preparar lo necesario y retomar la gestión en el mismo navegador sin volver a contar su caso.

> **Primera demostración que queremos conseguir**  
> «Ayer guardé una fecha para comprobar el alta del bebé. Al entrar hoy en Mi Panel veo cuándo revisarla, puedo pasarla a mi calendario y sé dónde continuar. Mis otros seis trámites siguen como los dejé».

Esta guía continúa la [hoja de ruta de experiencia de usuario](HOJA-DE-RUTA-UX.md). Sus tres primeras prioridades ya tienen trabajo publicado. Partimos de [la versión revisada de `main`](https://github.com/mariorc7-creator/PapelesDelBebe/commit/073b9e85a47740f0cdc8cdd7049c83a53592378e). Las casillas pendientes corresponden a mejoras propuestas.

## Qué mantenemos y qué conectamos

| Lugar | Qué debe poder hacer la familia | Decisión de diseño |
| --- | --- | --- |
| Portada | Elegir según su momento o continuar un plan. | Mantener «Antes del parto», «Acaba de nacer» y el acceso al plan. Probar un acceso directo a «Quiero ver mis ayudas» sin ocultar el selector territorial. |
| Cabecera | Volver al panel desde cualquier página. | Conservar el logo, la identidad visual y las seis secciones de [navegación](../scripts/site-architecture.cjs). En móvil, dejar Mi Panel visible y las demás opciones en un menú accesible. |
| Guías | Entender qué hacer y abrir el trámite oficial. | Dar primero la respuesta, el documento, el canal y el siguiente paso. Enlazar la herramienta en el punto donde resuelve la duda. |
| Herramientas | Resolver una tarea concreta. | Integrar las cuatro experiencias de la demostración en las páginas actuales. Mantener el acceso directo desde el catálogo. |
| Mi Panel | Recuperar lo que decidió guardar. | Conservar los siete trámites y su progreso. Mostrar primero la próxima acción y los recordatorios relevantes. |

La propuesta de la demostración es un patrón para cada herramienta. Una pregunta sencilla lleva a una acción y a una hoja que puede imprimirse, copiarse o guardarse en el plan. Cada herramienta debe funcionar también por separado.

## Orden de trabajo

Las semanas son orientativas. Cada entrega se puede dividir en varios cambios pequeños. Marcar una casilla al comprobar el resultado y añadir el enlace al cambio y a sus pruebas.

| Hecho | Orden recomendado | Qué gana la familia | Depende de |
| --- | --- | --- | --- |
| ☑ | 01 · Semanas 1–2 | Ve y exporta sus próximos recordatorios. | Probar primero el recorrido actual. |
| ☑ | 02 · Semanas 2–3 | Identifica el papel del hospital y reúne sus documentos una sola vez. | Acordar qué marcas se pueden reutilizar. |
| ☑ | 03 · Semanas 3–4 | Sigue cada ayuda por separado y sabe cómo responder si falta algo. | 01 para los avisos personales. |
| ☑ | 04 · Semanas 4–5 | Resuelve una renovación o localiza el carné correcto. | 01 y fuentes territoriales vigentes. |
| ☑ | 05 · Semanas 6–8 | Compara días de cobertura hasta la guardería y prepara una propuesta para la empresa. | Revisar el trabajo existente en la calculadora. |
| ☐ | 06 · Semanas 9–10 | Encuentra las herramientas por necesidad y obtiene documentos editables. | Las primeras rutas ya probadas. |
| ☐ | 07 · Semanas 11–13 | Consulta ayudas de su municipio y retoma las que ha guardado. | 03 y un proceso de revisión de convocatorias. |

## 01. Mis próximos recordatorios

**Implementado en [Mi Panel](https://www.papelesdelbebe.es/mi-panel/).** Una familia puede guardar una fecha por trámite desde Mi Panel o desde la guía. Al volver, encuentra primero el recordatorio más cercano. Las fechas son personales y se guardan en el navegador. Los avisos se configuran en el calendario que elija la familia.

### Paso 1 · Reproducir el recorrido antes de cambiarlo

- [x] Abrir la copia local de [Mi Panel](../mi-panel/index.html) en un navegador limpio. Entrar en «Alta del bebé en la Seguridad Social» y abrir «Prepara este trámite» → «Guardar un recordatorio».
- [x] Guardar una fecha futura, volver al panel y recargar. Anotar dónde aparece y comprobar que el contador de revisiones sigue igual.
- [x] Repetir con otra fecha en Registro Civil. Probar también un plan anterior y el navegador con el almacenamiento bloqueado.
- [x] Registrar el resultado inicial de las [pruebas del proyecto](#cómo-comprobar-cada-entrega). Separar los fallos previos de los introducidos por el cambio.

### Paso 2 · Mostrar lo que viene después

- [x] Añadir «Próximos recordatorios» antes de los siete trámites. Sin fechas, mostrar «Añadir recordatorio» junto a los siete trámites y ocultar el resumen. Con varias, destacar la más próxima y permitir ver las demás.
- [x] Mostrar fecha, trámite, «Abrir guía» y «Cambiar o quitar fecha». Al volver, enfocar la fila correspondiente. Una fecha pasada se presenta como «Revisar fecha» sin inferir que se haya perdido un derecho.
- [x] Ocultar del resumen los estados «Finalizado» y «No me corresponde». Abrir una guía, descargar un archivo o marcar un documento deja intacto el estado del trámite.
- [x] Mantener el guardado local y el borrado confirmado. Si no se puede guardar, avisar y ofrecer copiar o imprimir la información de la sesión.

### Paso 3 · Llevarlo al calendario

- [x] Conservar Google Calendar y añadir la descarga de un archivo `.ics` por recordatorio. Generarlo en el dispositivo con una fecha local y un título discreto. Abrir servicios externos solo al pulsar la opción elegida.
- [x] Distinguir «Fecha elegida por ti», «Recomendación» y «Plazo oficial». Para un plazo oficial hacen falta fuente, ámbito, regla de cómputo, fecha de revisión y datos suficientes. En esta primera entrega solo se exportan fechas personales.
- [x] Explicar que guardar una fecha en el navegador no envía avisos. Un evento ya importado se modifica o elimina en la aplicación de calendario.

**Archivos de la entrega.** [Editor y calendario](../mi-panel/recordatorios.js), [estilos de los recordatorios](../mi-panel/recordatorios.css), [integración en la compilación](../scripts/build-static.cjs), [estructura](../mi-panel/index.html), [lista y resumen impreso](../mi-panel/panel-lista.js), [estilos](../mi-panel/panel.css), [recordatorios en guías](../mi-panel/guia-tramite.js) y [estado compartido](../plan-familiar.js). El panel y las guías comparten `PBPlan.progressKey` y `fechas[claveDelTrámite]`.

**Prueba de aceptación.** Con el reloj de prueba en 10 de marzo, guardar el 20 para Registro Civil y el 12 para Seguridad Social. El día 12 aparece primero. Cambiarlo al 25 invierte el orden. Quitar el 20 deja solo el 25. El evento importado conserva el día elegido. Recargar y abrir otra pestaña mantiene el resultado y los estados anteriores.

### Revisión del 17 de diciembre de 2026

- **Punto de partida.** En la [versión de referencia](https://github.com/mariorc7-creator/PapelesDelBebe/commit/e3358cf79e315d098c74abd9c6e61a7d8eae74cf) las fechas de Seguridad Social y Registro Civil sobrevivían a la recarga en sus respectivas filas. La primera fila correspondía a Registro Civil aunque su fecha fuese posterior. El contador seguía a cero. La prueba con un padrón ya revisado conservó la marca. Al bloquear el guardado aparecía un aviso.
- **Resultado.** La [prueba de recordatorios](../scripts/qa-recordatorios.py) comprueba el orden, la edición, la eliminación, la vuelta desde las guías, el resumen de impresión, las pestañas, los datos anteriores y la opción de copiar si falla el guardado. Se ejecutó en Chromium a 320, 390 y 1280 píxeles, en las zonas horarias de Madrid y Los Ángeles.
- **Calendario.** Se comprobó la plantilla de Google sin enviar datos. Se abrió la descarga con un lector de iCalendar y se verificó el día elegido. Cada evento se llama «Revisar trámite familiar» y dura un día completo. Queda por probar la importación en una cuenta real y configurar una alerta desde esa aplicación.
- **Otras pruebas.** La compilación y las pruebas de portada y comunidad pasan. Antes y después fallan las pruebas de plan familiar, trámites y panel personalizado en los selectores antiguos `#pbOpenPlan`, `#nextMarkReviewed` y `#nextTitle`, respectivamente.
- **Reversión.** Recuperar la versión anterior de los archivos de esta entrega y recompilar. No hace falta migrar ni borrar los datos del navegador. Los eventos ya importados se gestionan desde el calendario.

## 02. Salgo del hospital y preparo mis documentos

- [x] En [Registro Civil](../registro-civil-bebe/index.html), ofrecer «¿Qué papel te han dado?» con parte médico, justificante de envío, certificado literal y «No lo sé». Mostrar qué acredita, qué falta por comprobar y una pregunta para el hospital. Permitir imprimir una hoja de salida.
- [x] Pilotar la carpeta con Registro Civil, alta en el INSS y primera tarjeta sanitaria de Cataluña. Reutilizar [la lista por trámite](../documentos-tramites-bebe/documentos.js) y [la preparación conjunta](../documentos-tramites-bebe/prepara.js). Documentar qué conceptos son equivalentes antes de compartir marcas. Conservar los índices antiguos y las marcas separadas de `prepara-v1` hasta verificar la correspondencia.
- [x] Mostrar en Mi Panel qué documentos faltan y para qué sirven. Añadir «Copiar tarea» con texto neutro para pedir ayuda, sin adjuntos ni datos del menor.

**Correspondencias de la carpeta** · La vista por trámite y la conjunta leen los mismos identificadores de `prepara-v1`. El DNI del mismo solicitante sirve para Registro e INSS. La acreditación del derecho conecta INSS y CatSalut. El parte médico, el justificante de envío y el certificado literal no son intercambiables. Tampoco se presupone que una prueba de filiación sea válida para el CAP. Ningún índice de la lista general identifica por sí solo un documento exacto. Se conservan todos sin migrar ni duplicar marcas. Mi Panel muestra las gestiones elegidas en la preparación conjunta.

**Listo cuando** el justificante de envío deja la inscripción pendiente de comprobar, un mismo documento válido para dos gestiones se prepara una vez y desmarcarlo corrige ambas vistas sin dar por presentado ningún trámite.

## 03. Ya he pedido una ayuda

- [x] Revisar [la propuesta de comunidad compartida #220](https://github.com/mariorc7-creator/PapelesDelBebe/pull/220) frente a `main`. Precargar la comunidad conocida en el [buscador](../herramientas/buscador-ayudas/index.html). Explorar otra comunidad solo cambia el plan si la familia lo confirma.
- [x] Cubrir las 17 comunidades autónomas, Ceuta y Melilla. En Madrid, distinguir ambas ayudas. Preguntar qué organismo figura en el resguardo. Diferenciar la ayuda mensual autonómica del pago único municipal y ofrecer «No lo sé». Contrastar los [canales territoriales documentados](seguimiento-ayudas-territoriales.md) y [los datos de las rutas](../scripts/aid-routes.json) con las sedes vigentes.
- [x] Guardar cada ayuda por identificador estable, organismo y convocatoria. Permitir señalar «Quiero solicitarla», «Presentada», «Me piden documentación» o «Resuelta». Conservar las revisiones parciales dentro del séptimo trámite.
- [x] En «Me piden documentación», ofrecer un guion de consulta, una lista de anexos y el canal oficial para responder. Distinguir seguimiento manual y consulta en la sede.

**Listo cuando** guardar ambas ayudas, cambiar el estado de una y quitar su fecha deja intacta la otra. La familia puede llegar al seguimiento correcto aunque entre directamente desde Google.

## 04. Familia numerosa

- [x] Reunir los 19 territorios en el directorio, con un acceso claro desde Ayudas. Comprobar enlaces, duplicados y destinos de «Solicitud», «Renovación» y «Descarga» en móvil.
- [x] En [Gipuzkoa](../titulo-familia-numerosa-pais-vasco/index.html), guiar la renovación por caducidad. Confirmar la regla en la ficha foral 1510 antes de calcular fechas. Diferenciar la apertura del periodo y el vencimiento. Si cambia la familia, ofrecer la ruta de modificación que indique el organismo.
- [x] En [Canarias](../titulo-familia-numerosa-canarias/index.html), separar primera solicitud, renovación o modificación, carné individual y duplicado colectivo. Mostrar el enlace oficial y los documentos propios de cada vía.
- [x] Añadir la opción de guardar un recordatorio personal y una hoja para la cita. Extender a otros territorios solo después de comprobar cada procedimiento.

**Listo cuando** una persona que solo necesita su carné llega al trámite correcto sin iniciar una renovación. Probar también un título caducado, fin de mes y febrero de año bisiesto.

## 05. ¿Llegamos a la guardería?

- [x] Comparar las propuestas [#187](https://github.com/mariorc7-creator/PapelesDelBebe/pull/187) y [#147](https://github.com/mariorc7-creator/PapelesDelBebe/pull/147) con el [planificador actual](../herramientas/calculadora-permiso-nacimiento/planificador-familiar.js). Reutilizar lo compatible después de revisar las reglas y pruebas. Evitar una segunda calculadora.
- [x] Preguntar por el primer día de escuela a jornada completa y los días que requieren cuidados. Permitir uno o dos progenitores, periodos simultáneos o alternos y apoyos confirmados. Distinguir días naturales, jornadas de trabajo y días efectivos sin cubrir.
- [x] Comparar escenarios en un calendario, permitir descontar festivos o días ya cubiertos y generar un borrador para la empresa. Guardar solo el escenario elegido mediante «Añadir a Mi Panel».

**Listo cuando** del lunes 16 de agosto de 2027 al inicio de la escuela el lunes 6 de septiembre, de lunes a viernes sin festivos, se cuentan 15 días por cubrir. Con cinco días de apoyo quedan diez. El primer día de escuela queda fuera. Probar también cobertura completa, solapamiento y familia monoparental.

## 06. Portada, catálogo y biblioteca de documentos

- [x] Probar la entrada directa a Ayudas en [portada](../index.html). Verificar que se puede continuar el plan con el aviso de cookies visible. Revisar la cabecera en el sitio compilado, incluidas las páginas en catalán.
- [x] En [Herramientas](../herramientas/index.html), agrupar por necesidades y conservar búsqueda, favoritos y acceso a la última herramienta. Ofrecer «Me he atascado» desde cada guía con una salida online y otra presencial cuando exista.
- [ ] Publicar primero la hoja de salida del hospital, la lista para la cita, el mensaje a la empresa y la consulta de una solicitud. Después, revisar con un especialista los modelos de lactancia, adaptación o reducción de jornada, excedencia y aportación de documentación.
- [x] Permitir editar, copiar e imprimir en A4. Distinguir el borrador orientativo del impreso oficial y enlazar este último cuando corresponda.

**Listo cuando** una familia encuentra la misma herramienta desde la guía y desde el catálogo, obtiene el documento sin registro y puede volver al panel sin repetir su territorio.

## 07. Ayudas por municipio

- [ ] Elegir tres municipios piloto con fuentes oficiales mantenibles. Si un código postal admite varias localidades, pedir confirmación. Ofrecer la sede municipal cuando la cobertura esté pendiente.
- [ ] Registrar organismo, convocatoria, requisitos, compatibilidades, cuantía, fechas de apertura y cierre, plazo individual, fuente, responsable y próxima revisión. Distinguir pagos, deducciones y beneficios en especie.
- [ ] Mostrar qué falta por comprobar. Si una convocatoria caduca o falta evidencia de vigencia, retirar el mensaje «Solicitar ahora» y conservar la vía de consulta.
- [ ] Probar una convocatoria abierta, una cerrada y un municipio sin verificar. Ampliar gradualmente hasta 20 localidades si se mantiene la revisión.

**Listo cuando** el resultado distingue «sin información verificada» de «convocatoria cerrada», evita sumar importes incompatibles y permite guardar la ayuda sin prometer su concesión.

## Cómo comprobar cada entrega

### Pruebas del proyecto

Desde la raíz, con Node.js, Python, Playwright para Python y Chromium disponibles, compilar y servir la versión que se va a probar. El proceso de compilación genera `dist` e incorpora elementos comunes a las guías.

```bash
node scripts/build-static.cjs
python3 -m http.server 8012 --bind 127.0.0.1 --directory dist
```

En otra terminal, ejecutar las pruebas relacionadas y comparar con la misma ejecución sobre la versión inicial.

```bash
python3 scripts/qa-comunidad-directorios.py
python3 scripts/qa-portada.py
python3 scripts/qa-recordatorios.py
python3 scripts/qa-familia-numerosa.py
node --test tests/permiso*.cjs
python3 scripts/qa-guarderia.py
python3 scripts/qa-plan-familiar.py
python3 scripts/qa-tramites-ux.py
python3 scripts/qa-panel-personalizado.py
```

Algunas pruebas buscan controles de versiones anteriores como `#pbOpenPlan`, `#nextMarkReviewed` y `#stepCard`. Si fallan, comprobar primero el HTML compilado y conservar la intención de cada prueba al actualizarla. La prueba territorial [`tests/aid-routes.cjs`](../tests/aid-routes.cjs) usa Playwright para Node y espera el sitio en el puerto 3000.

### Lista de revisión para cada cambio

- [ ] Probar a 320, 390 y 1280 píxeles, con teclado, foco visible, impresión y enlaces de vuelta.
- [ ] Probar un plan nuevo y otro anterior, dos pestañas, recarga, almacenamiento bloqueado y borrado confirmado. Revisar que el cambio de territorio conserva el resto del plan.
- [ ] Comprobar que la navegación y la preparación de documentos no avanzan el contador por sí solas. Ninguna marca acredita una resolución administrativa.
- [ ] Mantener el progreso en el navegador. Evitar DNI, nombres, resguardos, respuestas y fechas familiares en analítica, URL de navegación y registros. Mostrar qué se comparte antes de exportar.
- [ ] Verificar fuente, fecha y ámbito de cada regla. Conservar las URL públicas, las canónicas y los enlaces existentes. Probar los destinos oficiales sin enviar solicitudes.
- [ ] Documentar en la propuesta de cambio qué se probó, qué queda pendiente, cómo volver a la versión anterior sin borrar el progreso y qué se observó en la vista previa.

## Cómo decidir qué construir después

Probar cada recorrido con cinco familias sin explicarles dónde pulsar. Darles un caso ficticio y observar si identifican la próxima acción, preparan la hoja y vuelven al día siguiente. Como objetivo inicial, intentar que cuatro de cinco encuentren el siguiente paso en menos de un minuto. Es una meta de diseño que hay que validar.

Medir, con consentimiento cuando proceda, cuántas personas empiezan y terminan una herramienta, guardan una acción, vuelven al panel o exportan una hoja. Una descarga o un clic en una sede solo confirma esa acción. Registrar los bloqueos observados y corregir los más repetidos antes de ampliar cobertura.

**Para más adelante** · Presupuesto del primer año, calendario hasta los tres años, avisos voluntarios de convocatorias y materiales para matronas y empresas. Valorar cada ampliación según la demanda y la capacidad de mantener la información al día.

## Registro de avance

| Fecha | Entrega | Estado | Evidencia y siguiente paso |
| --- | --- | --- | --- |
| 17/12/2026 | Guía de implementación | Documentada | Iniciar 01 reproduciendo el recorrido actual de recordatorios. |
| 17/12/2026 | 01 · Mis próximos recordatorios | Aprobada para producción | [Implementación](../mi-panel/panel-lista.js) y [prueba](../scripts/qa-recordatorios.py). Siguiente entrega, la preparación de documentos al salir del hospital. |
| 18/12/2026 | 02 · Salida del hospital | Publicada | [Pruebas de carpeta](../scripts/qa-carpeta.py) |
| 18/12/2026 | 03 · Seguimiento de ayudas | Ampliada a 19 territorios | [Pruebas territoriales](../scripts/qa-ayudas-territorios.py) y [pruebas de Madrid](../scripts/qa-ayudas-madrid.py). Se adaptó la confirmación de #220 al buscador existente. Para revertir, restaurar 7bf5db9 para volver al piloto de Madrid sin limpiar el almacenamiento. |
| 18/12/2026 | 04 · Familia numerosa | 19 territorios | [Canales oficiales](../scripts/familia-numerosa.json) y [prueba de recorridos](../scripts/qa-familia-numerosa.py). Para volver a la versión anterior, restaurar c71fe6a sin limpiar los datos locales. |
| 18/12/2026 | 05 · ¿Llegamos a la guardería? | 19 territorios | [Reglas y fuentes](guarderia.md) y [prueba del planificador](../scripts/qa-guarderia.py). |
| 18/12/2026 | 06 · Portada, catálogo y biblioteca | 19 territorios | [Pruebas](../scripts/qa-biblioteca.py). Cuatro borradores editables sin persistir el texto. Pendiente la revisión especializada de los modelos adicionales. |

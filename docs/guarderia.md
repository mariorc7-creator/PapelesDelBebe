# ¿Llegamos a la guardería?

El planificador compara la cobertura familiar en los 19 territorios. La fecha de referencia es el primer día a jornada completa que indique la familia. Los festivos son laborales. El centro debe confirmar su calendario y el periodo de adaptación.

## Reglas y fuentes revisadas el 18/12/2026

- [Real Decreto-ley 9/2025](https://www.boe.es/eli/es/rdl/2025/07/29/9/dof/spa/html) y [Real Decreto-ley 42/2026](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-24700). Para nacimientos desde el 31 de julio de 2025, el cálculo general incluye seis semanas obligatorias y hasta once semanas voluntarias por persona o veintidós en monoparentalidad dentro del primer año. Se excluyen las semanas hasta los ocho años, los permisos a tiempo parcial y las ampliaciones especiales.
- Los datos de [fiestas laborales](../scripts/fiestas-laborales.json) proceden de las tablas del BOE de [2025](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-21316), [2026](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-21667) y [2027](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21254). Para cada columna se toma la fecha de las celdas marcadas en cada fila. Al actualizar, comprobar las notas insulares de Canarias y las sustituciones de Arán en regionalDays. Incluir manualmente los días locales, ajustar fiestas recuperables y confirmar el calendario de trabajo de la familia.
- El bloque voluntario de P1 empieza tras las seis semanas. Los días confirmados de vacaciones y lactancia de P1 consumen jornadas del calendario común. P2 puede coincidir, empezar al terminar P1 o elegir un inicio. El segundo bloque debe caber antes del primer cumpleaños. Se simula un único bloque voluntario por persona.
- Cada día entre el nacimiento y la víspera de la escuela se cuenta una vez. Del intervalo sin cobertura parental se separan las jornadas de trabajo y los días que requieren cuidados. De estos últimos se restan los festivos aplicables y los apoyos efectivos. El primer día de escuela queda fuera.
- De la propuesta 187 se adaptaron el cálculo por intervalos, el aviso de supuestos especiales y sus pruebas. De la 147 se tomó el envío por POST de la calculadora general. La comparación funciona localmente y conserva el cálculo de reincorporación al siguiente día laborable. Solo la acción explícita de guardar conserva el resumen y borradores elegidos en el navegador.

## Pruebas

Ejecutar `node --test tests/permiso*.cjs` y `node scripts/build-static.cjs`. Servir dist en 8012 y ejecutar `python scripts/qa-guarderia.py`. QA_BASE permite comprobar el sitio publicado. Para volver a la entrega 04, restaurar 0afef2d sin tocar el almacenamiento local.

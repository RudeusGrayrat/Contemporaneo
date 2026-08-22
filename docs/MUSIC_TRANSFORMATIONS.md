# Transformaciones musicales

## Principio editorial

Contemporaneo conserva un original autoritativo y crea nuevas ediciones para cualquier
cambio publicable. Una transformacion nunca sobrescribe el MusicXML fuente y nunca se
publica sin validacion tecnica y aprobacion humana.

La procedencia se guarda en cada edicion:

- `origin=original`: edicion fuente aprobada.
- `origin=manual-edition`: otra edicion independiente creada por el autor.
- `origin=manual-arrangement`: arreglo basado en una edicion existente.
- `sourceEditionId`: enlace a la edicion de origen.
- `transformationKind`: clase de transformacion aplicada.
- `editorialStatus`: autoridad o necesidad de revision.

Este mismo contrato recibira en el futuro los resultados de asistentes automaticos.

## Lo que ya funciona

- MusicXML partwise y timewise validado sin DTD ni entidades externas.
- Extraccion de partes desde `part-list` y reconciliacion transaccional con la base.
- Nombre, abreviatura, instrumento, sonido, canal y programa MIDI por parte.
- Compases, pentagramas, transposicion escrita/sonora y afinacion de tablatura.
- Preview MusicXML generado para todas las partes.
- Ediciones independientes o arreglos manuales desde Creator Studio.
- Reproductor multi-pista con seleccion, mute, solo, volumen y transposicion temporal.
- Obra demo original con seis instrumentos, 16 compases y piano a dos pentagramas.

## Cuatro operaciones diferentes

### 1. Transposicion de reproduccion

Cambia temporalmente la altura visual y sonora para estudiar. No crea una nueva obra,
no altera el original y puede ejecutarse en el navegador.

### 2. Transposicion editorial

Genera un MusicXML nuevo en otra tonalidad. Debe actualizar notas, alteraciones,
armadura, acordes, tesitura y la semantica de instrumentos transpositores. El resultado
sera una nueva version en borrador, con un informe de rangos y colisiones.

### 3. Arreglo para otro instrumento

No es una transposicion. Pasar piano a guitarra, orquesta a violin o voz a clarinete
requiere decidir voces, digitacion, respiraciones, dobles cuerdas, registros, acordes y
simplificaciones. El creador puede hacerlo manualmente hoy. Un asistente premium podra
proponerlo, pero el resultado siempre sera una edicion derivada que requiere revision.

### 4. Partitura a tablatura

Una nota puede tocarse en varias cuerdas y posiciones. La conversion requiere optimizar
digitacion, saltos, tesitura, afinacion y preferencias del interprete. Se tratara como
una propuesta editable, no como una equivalencia unica.

## PDF y OMR

El PDF actual es un asset editorial de referencia; no reemplaza el MusicXML obligatorio.
La conversion de una partitura escaneada es reconocimiento optico musical (OMR), no una
lectura determinista de PDF.

Pipeline previsto:

1. Carga privada, checksum, antivirus y deteccion de PDF vectorial o escaneado.
2. Normalizacion de paginas e imagenes.
3. Trabajo asincrono en un proveedor OMR aislado.
4. MusicXML bruto con confianza por pagina, sistema y compas.
5. Validacion estructural y comparacion visual.
6. Editor de correcciones.
7. Aprobacion del creador.
8. Nueva version MusicXML en estado draft.

Audiveris es una opcion tecnica open source bajo AGPL-3.0, pero su propia documentacion
advierte que el reconocimiento perfecto no es alcanzable. Su licencia y forma de
despliegue deben revisarse antes de integrarlo. El backend Nest consumira un puerto de
procesamiento neutral para poder cambiar entre Audiveris aislado y un proveedor
comercial sin contaminar el dominio.

Referencias:

- MusicXML 4 structure: https://www.w3.org/2021/06/musicxml40/tutorial/structure-of-musicxml-files/
- MusicXML transpose: https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/transpose/
- alphaTab score/tracks: https://alphatab.net/docs/reference/score/
- Audiveris: https://github.com/Audiveris/audiveris

## Siguiente entrega recomendada

1. Modelo `ProcessingJob` y cola Redis/BullMQ con reintentos e idempotencia.
2. Puerto `OmrProvider` y entorno aislado de evaluacion.
3. Comparador PDF/MusicXML por pagina y compas.
4. Transposicion editorial determinista con analisis de tesitura.
5. Editor de borradores y aprobacion del creador.
6. Asistente de arreglo como opcion premium sobre el mismo flujo.
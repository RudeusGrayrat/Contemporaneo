# Motor musical

## Dependencia base

Contemporaneo integra `@coderline/alphatab` 1.8.4 como dependencia externa sin modificar.
alphaTab es software de codigo abierto bajo Mozilla Public License 2.0 (MPL-2.0). No es
software de dominio publico.

La aplicacion puede usarlo en un producto comercial y mantener sus modulos propios bajo
una licencia distinta. Si en el futuro modificamos archivos cubiertos por MPL, esos
archivos modificados deben conservar los avisos y ofrecerse bajo MPL-2.0 al distribuirlos.
Antes de distribuir el producto se debe conservar el texto de licencia y los avisos de
terceros correspondientes.

## Arquitectura

El motor se mantiene detras de una capa propia para evitar que la interfaz y el dominio
dependan directamente de alphaTab:

1. Nest entrega un `PlaybackManifest` autorizado y seleccionable por edicion.
2. La BFF de Next conserva el JWT en una cookie httpOnly y reenvia la seleccion.
3. `AlphaTabPlayerController` adapta carga, renderizado, mezcla y transporte.
4. `useAlphaTabPlayer` conecta el controlador con React.
5. `MusicWorkspace` presenta controles de producto sin acceder a internals del motor.

Esta frontera permite sustituir alphaTab, mantener un fork o combinarlo con servicios
propios sin reescribir el producto completo.

## Capacidades implementadas

- MusicXML privado con preview o acceso completo segun permisos.
- Seleccion real entre ediciones publicadas/reproducibles de una misma obra.
- Deteccion de pistas incluidas en el archivo.
- Vista completa, individual o personalizada con varias pistas visibles.
- Mezcla independiente de la vista: todos, solo visibles o manual.
- Mute, solo, volumen por pista y volumen maestro.
- Partitura, tablatura o ambas; instrumentos no encordados conservan pentagrama.
- Transposicion de reproduccion de -12 a +12 semitonos.
- Reproduccion sintetizada, velocidad, zoom, metronomo, cuenta de entrada y loop.
- Metadatos visuales sincronizados con el catalogo, no con nombres obsoletos del archivo.
- Control previo de instrumentos, presets GM, transposicion, tonalidades, rangos, compases, tempo, dinamica y panorama.

## Limites actuales

- El Studio aun no crea varias ediciones desde un mismo asistente.
- No se persisten mezcla, pistas visibles, zoom o modo de notacion por usuario.
- No existen marcadores editoriales para movimientos, secciones, versos o coda.
- La transposicion cambia alturas; no crea un arreglo idiomatico para otro instrumento.
- La generacion de tablatura no decide digitacion, cuerda y posicion de forma editorial.
- Audio grabado y partitura sintetizada aun no comparten un mapa de sincronizacion real.
- Anotaciones, comentarios por compas, analisis armonico y seleccion de notas estan pendientes.
- El control de MusicXML no analiza todavia la onda de audio renderizada: clipping, loudness, silencios y glitches requieren un worker de render y QA acustico.

## Evolucion recomendada

### Fase 1: workspace profesional

Completada la base de ediciones, pistas, mezcla, notacion, transposicion y transporte.

### Fase 2: practica persistente

Guardar progreso, loops, mezcla, tempo, zoom, pistas visibles, favoritos y anotaciones.
Agregar marcadores editoriales y navegacion por secciones.

### Fase 3: lectura y estudio

Seleccion de notas, informacion contextual, digitaciones, comentarios por compas,
analisis armonico, piano roll, letra y comparacion entre ediciones.

### Fase 4: sincronizacion multimedia

Mapas partitura-audio, grabaciones reales, video, stems y acompañamientos.

### Fase 5: arreglo asistido

Transposicion escrita, generacion de partes, propuesta de tablatura y validacion de rango.
Toda conversion entre instrumentos debe producir una nueva edicion revisable, nunca
sobrescribir la fuente original. El rango fisico ya se valida; quedan la digitacion,
respiracion, articulaciones y optimizacion idiomatica avanzada.

### Criterio para un fork

No se debe forquear alphaTab por estilo visual: la interfaz ya es nuestra. Un fork solo se
justifica cuando exista una limitacion demostrada en importacion, layout, audio o edicion
que no pueda resolverse con su API publica. En ese momento se mantiene un conjunto pequeno
de cambios MPL y pruebas de regresion sobre MusicXML reales.
# Control de calidad musical

## Proposito

Toda version MusicXML se valida antes de revision o publicacion. El control no intenta
"adivinar si suena bonito": comprueba hechos reproducibles del archivo y conserva un
informe editorial versionado. La fuente original nunca se corrige en silencio.

## Capas

1. Seguridad: limites, nombre saneado, extension, firma, SHA-256 y rechazo de DTD o entidades.
2. Estructura: raiz MusicXML, IDs, partes, compases, divisiones, voces y duraciones.
3. Instrumentacion: identidad canonica, programa General MIDI, canal, transposicion y tonalidad escrita.
4. Interpretacion: rango fisico y comodo, saltos, tempo, dinamica, panorama y fraseo basico.
5. Publicacion: solo `valid` y `warning` pueden pasar a revision; `blocked` nunca se publica.

## Estados

- `valid`: no hay errores ni advertencias. Puede enviarse a revision.
- `warning`: es reproducible, pero requiere criterio editorial antes de publicar.
- `blocked`: contiene al menos un error objetivo y debe reemplazarse con una nueva version.

Cada incidencia incluye codigo estable, severidad, mensaje, parte y compas cuando aplica.
El reporte guarda metricas de partes, compases, notas, eventos de tempo y dinamica. Para
proteger la base, se almacenan hasta 250 incidencias y se declara cuantas fueron truncadas.

## Registro de instrumentos

`instrument-registry.ts` es la fuente canonica para alias, sonidos, programas GM compatibles,
rango fisico, tesitura comoda y transposicion esperada. Incluye cuerdas, maderas, metales,
teclados, guitarra, bajo, arpa, voz y percusion. Los perfiles especificos se resuelven antes
que sus familias genericas para evitar confundir, por ejemplo, clarinete en Sib con clarinete bajo.

Agregar un instrumento exige ampliar este registro y su fixture de regresion. Un instrumento
no reconocido produce advertencia, no una falsa aprobacion silenciosa.

## Limite de la garantia

Un MusicXML valido puede sonar artificial por la biblioteca de muestras, articulaciones,
mezcla o efectos. El gate reduce errores de configuracion, pero no oye la onda resultante.
La siguiente capa debe renderizar audio en un worker y medir clipping, pico verdadero,
loudness, DC offset, silencios, discontinuidades y duracion. La aprobacion premium final
debe combinar ambas capas y, para contenido destacado, revision humana.

## Verificacion

Desde `backend`:

```powershell
pnpm verify:music-quality
pnpm verify:music-pipeline
```

La primera orden prueba una fixture correcta y mutaciones de preset, transposicion, tonalidad,
rango, compases y panorama. La segunda comprueba por HTTP que una version defectuosa queda
bloqueada, que la obra no puede enviarse, y que una version corregida si llega a publicacion.
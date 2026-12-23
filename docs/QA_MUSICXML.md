# Compartir creación

Abrir `/laboratorio-partituras` o elegir «Compartir creación» en el menú de cuenta. La vista previa y el borrador en IndexedDB se pueden usar sin cuenta. El navegador conserva un único borrador local por origen. Un borrador local guardado antes de iniciar sesión puede recuperarse desde el primer paso con el mismo navegador.

## Recorrido

1. Elegir un ejemplo o un MusicXML sin comprimir de hasta 20 MB. Se admiten las extensiones `.musicxml` y `.xml`.
2. Ver la partitura y probar reproducción, posición, velocidad y volumen.
3. Revisar título, autor, instrumento, nivel, descripción y crédito opcional de arreglista.
4. Revisar la ficha. Los ejemplos muestran el informe precalculado. Quienes tienen permiso `creator:upload` pueden confirmar derechos y guardar una obra propia en Studio. La obra se crea privada con acceso gratuito previsto. Su edición principal recibe la partitura. Una corrección usa la misma edición mientras la página permanece abierta. Después de recargar, continuar el borrador remoto en Studio.
5. Simular el envío como visitante o con un ejemplo, o enviar una obra propia validada a revisión editorial. La aprobación sigue siendo independiente.

Los envíos grandes se comprimen en el navegador y se descomprimen tras verificar los permisos en la ruta de Studio. El límite del proxy es de 1 MB por petición. Si incluso la versión comprimida excede el margen disponible, la interfaz avisa antes de crear la obra.

## Archivos de prueba

Los originales están en `backend/assets/qa-musicxml/`. Las versiones para el navegador están en `frontend/public/qa-scores/`. Proceden de la [biblioteca MuseTrainer](https://github.com/musetrainer/library). Se conservan los créditos incluidos en cada partitura. Los ejemplos sirven para practicar el flujo y quedan excluidos del envío real desde el selector.

| Archivo | Contenido | Resultado del control musical |
| --- | --- | --- |
| [moonlight](https://github.com/musetrainer/library/blob/master/scores/Sonate_No._14_Moonlight_1st_Movement.mxl) | Sonata n.º 14 de Beethoven, I. Adagio sostenuto | Válida, 69 compases y 1183 notas |
| minuet | Minueto en sol mayor, atribuido a Christian Petzold | Válido |
| gymnopedie | Gymnopédie n.º 1, Erik Satie | Conflicto de tempo |
| clair-de-lune | Clair de lune, Claude Debussy | Duración de compases y otras incidencias |
| symphony-5 | Quinta sinfonía de Beethoven, primer movimiento en arreglo para piano | Dinámicas y duración de compases |

## Volver a generar las muestras

Ejecutar `./backend/scripts/prepare-qa-scores.ps1` desde la raíz. El script extrae la partitura y elimina la declaración DOCTYPE. Tras compilar el backend, ejecutar `node backend/scripts/inspect-qa-scores.cjs --reports` para actualizar los informes incluidos en la interfaz y recompilar el frontend.

El estado del control musical determina la posibilidad de envío. Una partitura bloqueada aún puede reproducirse. Revisar los diagnósticos con la edición original antes de asumir que la música es incorrecta. La calidad del sonido requiere escucha humana y queda pendiente ampliar estas muestras a varios instrumentos y voces.

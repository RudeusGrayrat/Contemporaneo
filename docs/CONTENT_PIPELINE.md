# Pipeline de contenido musical

## Objetivo

El pipeline convierte archivos privados de un creador en una version musical validada y publicable. La autorizacion se resuelve en Nest; Next funciona como BFF y nunca entrega el JWT al navegador.

## Ciclo editorial

1. Un creador activo o admin crea una obra draft.
2. La obra crea una edicion e instrumento principal.
3. El cliente sube score y opcionalmente midi, pdf y audio.
4. Nest limita cantidad y tamano, valida firmas y calcula SHA-256.
5. MusicXML se analiza sin DTD ni entidades externas y atraviesa el control de calidad musical.
6. Se genera un MusicXML preview fisicamente separado.
7. Los objetos se escriben con claves aleatorias en almacenamiento privado.
8. Prisma crea la version y assets dentro de una transaccion.
9. El creador envia la obra a review.
10. Admin publica una version valid o warning; una version blocked nunca atraviesa revision.
11. El catalogo publico y el reproductor consumen solamente versiones publicadas.

Estados soportados:

- Obra y edicion: draft, review, published, blocked.
- Version: draft, review, published, archived.
- Validacion: pending, valid, warning, blocked.

## Almacenamiento

El contrato PrivateStoragePort separa dominio y proveedor. La implementacion actual es LocalPrivateStorageService:

- Root configurable con PRIVATE_STORAGE_ROOT.
- Escritura temporal y rename atomico.
- Claves internas aleatorias.
- Proteccion contra rutas absolutas y ..
- Rollback de objetos si falla la transaccion de metadatos.
- Cuota acumulada por propietario.
- URL HMAC con expiracion para inspeccion o descarga.

legacy mantiene los fixtures de la demo. local identifica cargas nuevas. Un adaptador S3 posterior implementara el mismo puerto; no existe aun una conexion S3 ni CDN real.

## Validacion

- MusicXML seguro: extension permitida, XML bien formado, raiz score-partwise o score-timewise y rechazo de DTD/entidades.
- MusicXML musical: instrumentos canonicos, programas y canales MIDI, transposicion, tonalidad escrita, rangos fisicos, duraciones, compases, tempo, dinamica y panorama.
- El informe versionado conserva codigos, severidad, parte y compas. Los errores bloquean; las advertencias exigen revision editorial.
- MIDI: cabecera MThd y header minimo.
- PDF: firma %PDF-.
- Audio: firmas MP3, WAV, FLAC, OGG o M4A.
- Todos los archivos: limite de bytes, nombre saneado y SHA-256.

El contrato completo del analizador se documenta en `MUSIC_QUALITY_GATE.md`.

No existe aun antivirus. Cada asset registra scanStatus=not_configured para que esa ausencia sea explicita.

## API

Creator:

- GET /api/creator/catalog/works
- POST /api/creator/catalog/works
- GET /api/creator/catalog/works/:workId
- POST /api/creator/catalog/editions/:editionId/versions
- POST /api/creator/catalog/works/:workId/submit

Admin:

- GET /api/admin/catalog/review
- PATCH /api/admin/catalog/works/:workId/publish
- PATCH /api/admin/catalog/works/:workId/block

Publico y assets:

- GET /api/catalog/metadata
- GET /api/catalog/works?query=...
- GET /api/content-assets/:assetId/access-url
- GET /api/content-assets/:assetId/file?...
- GET /api/playback/works/:slug/manifest

## Persistencia y migraciones

PostgreSQL es la base unica para desarrollo y produccion. `prisma/migrations` se versiona
y `pnpm db:deploy` aplica el historial en el VPS. El seed se ejecuta despues de migrar y
solo crea datos base idempotentes.

Los metadatos de assets viven en PostgreSQL, pero los objetos privados viven en
`storage/private`. Una restauracion completa necesita backup de ambos.

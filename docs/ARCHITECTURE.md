# Arquitectura de Contemporaneo

Contemporaneo no debe crecer como una pagina de descargas. Debe crecer como una plataforma musical con tres capas claras: producto publico, experiencia de usuario y panel de administracion.

## Vision del MVP

El MVP no es un marketplace abierto. El creador/admin publica el contenido profesional y los usuarios consumen, guardan, compran, comentan y construyen su perfil musical. Mas adelante se puede abrir un programa de creadores, pero no debe existir en el nucleo inicial.

## Roles

- guest: visitante sin cuenta. Puede ver la aplicacion publica y previews.
- user: usuario registrado. Puede guardar contenido, comentar y construir su perfil.
- member: usuario con una suscripcion activa. Accede a contenido premium segun el plan.
- creator: eje independiente de produccion. Puede gestionar sus obras, pero no recibe premium automaticamente.
- admin: puede operar usuarios, permisos, contenido, creadores, suscripciones y auditoria.

## Modulos frontend

- `marketing`: landing, secciones publicas y conversion.
- `auth`: login, registro, recuperacion y sesion.
- `profile`: perfil publico/privado, redes, bio, instrumentos, favoritos.
- `library`: catalogo, filtros, busqueda, categorias.
- `content`: obras, arreglos, partituras, tabs, letras, archivos y publicaciones.
- `workspace`: visor musical tipo estudio: partitura, tablatura, letra, audio, comentarios y reproductor.
- `commerce`: planes, compras, acceso premium, pedidos personalizados.
- `comments`: comentarios, respuestas, reportes y moderacion.
- `admin`: dashboard de gestion, publicaciones, usuarios, ventas y contenido.
- `social`: links externos, comunidad ligera y actividad del usuario.

## Regla principal

`src/app` solo define rutas y layouts. La logica vive en `src/features`, los tipos compartidos viven en `src/shared`, y la configuracion estable vive en `src/config`.

Una pagina puede importar un feature. Un feature no debe importar una pagina.

## Rutas objetivo

- `/`: landing publica.
- `/biblioteca`: catalogo de obras.
- `/obra/[slug]`: pagina publica de una obra.
- `/workspace/[workId]`: visor musical interactivo.
- `/login`: ingreso.
- `/registro`: creacion de cuenta.
- `/perfil/[username]`: perfil publico de usuario.
- `/mi-cuenta`: cuenta privada del usuario.
- `/admin`: panel del creador/admin.
- `/admin/contenido`: gestion de obras y archivos.
- `/admin/usuarios`: gestion de usuarios.
- `/admin/ventas`: compras, suscripciones y pedidos.

## Backend objetivo

El backend deberia exponer API por dominios, no por pantallas:

- `auth`: cuentas, sesiones, roles.
- `users`: perfiles, redes, preferencias.
- `works`: obras musicales y metadata.
- `assets`: archivos asociados: PDF, MusicXML, audio, MIDI, imagenes.
- `commerce`: productos, compras, suscripciones, permisos.
- `comments`: comentarios y moderacion.
- `admin`: acciones administrativas y metricas.

## Siguiente paso recomendado

Construir primero auth + perfil + admin shell. Sin eso, cualquier subida de contenido o compra quedara mal ubicada. Despues viene biblioteca, y recien entonces el workspace musical.

## Auth implementado en desarrollo

La autenticacion actual usa el backend NestJS en `backend/` y proxies seguros en Next.

Flujo:

1. El usuario envia login/register al frontend: `/api/auth/login` o `/api/auth/register`.
2. Next reenvia credenciales al backend.
3. El backend valida payload, hashea/verifica password con PBKDF2 y emite un JWT HS256.
4. Next guarda el JWT en cookie `httpOnly`, `sameSite=lax` y `secure` en produccion.
5. El cliente nunca recibe ni manipula el token directamente.
6. `frontend/middleware.ts` valida firma y expiracion del JWT antes de entrar a `/mi-cuenta` o `/admin`.
7. `/admin` exige rol `admin`; usuarios normales son enviados a `/mi-cuenta`.

El administrador se crea exclusivamente mediante el seed y las variables `ADMIN_*`. El registro publico siempre crea una cuenta normal y nunca concede privilegios administrativos.

La aplicacion usa Prisma con PostgreSQL en desarrollo y produccion. El schema y las migraciones versionadas modelan usuarios, perfiles, obras, recursos, planes, suscripciones, creadores, comentarios, favoritos, descargas y notificaciones.

## Backend NestJS actual

Se creo un backend nuevo en `backend/` con NestJS y pnpm. `tablaturas_server/` queda como legado y no debe usarse para la arquitectura nueva.

Puerto local actual del backend Nest: `3001`.

### Auth y seguridad

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- JWT HS256 firmado en `JwtService`.
- Password hashing con PBKDF2 en `PasswordService`.
- `JwtAuthGuard` valida sesion.
- `RolesGuard` valida roles.
- `PermissionsGuard` valida permisos finos.
- `SecurityHeadersMiddleware` agrega headers base de seguridad.
- `ValidationPipe` global limpia y valida DTOs.

### Admin por defecto

En desarrollo se crea automaticamente el usuario admin definido por `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_USERNAME` y `ADMIN_DISPLAY_NAME` en `backend/.env`. No se deben documentar credenciales reales en archivos versionables.

### Modelo de permisos

El acceso se divide en dos ejes:

1. Consumo de contenido: `guest`, `user`, `member`.
2. Produccion de contenido: `creator`.

Ser creador no significa tener membresia premium. Igual que en YouTube, puedes crear contenido y monetizar sin que eso implique tener YouTube Premium.

`admin` puede administrar todo: usuarios, permisos, membresias, creadores, contenido, ventas y metricas.

### Modulos creados

- `auth`: registro, login, JWT y password hashing.
- `users`: repositorio, seed admin y gestion de usuarios.
- `access-control`: matriz de roles/permisos.
- `memberships`: planes iniciales Free, Plus y Pro.
- `creators`: programa de creadores y studio protegido.
- `content`: contenido free/premium con permisos.
- `admin`: summary, users, grant member, activate creator.

## Obra demo de permisos

Se agrego una obra simulada para probar el comportamiento real de permisos antes de tener archivos musicales definitivos.

Ruta frontend:

- `/obra/contemporaneo-demo`

Ruta backend:

- `GET /api/content/works/contemporaneo-demo`

La respuesta del backend devuelve:

- `viewer`: estado actual del visitante o usuario logueado.
- `work`: metadata falsa de la obra.
- `resources`: recursos simulados con `allowed`, `lockedReason`, `requiredPermission` y `mockUrl`.

Comportamiento esperado:

- Invitado: ve/reproduce/descarga solo recursos gratis.
- Usuario registrado: tendra permisos de cuenta, comentarios y perfil, pero no premium.
- Miembro: desbloqueara recursos premium cuando se implemente el cobro real.
- Creador: podra acceder a studio/carga, pero eso no equivale a membresia premium.
- Admin: todos los recursos quedan disponibles.

## Persistencia actual

La persistencia nueva vive en Prisma:

- Schema: `backend/prisma/schema.prisma`.
- PostgreSQL mediante Prisma; schema y migraciones versionados, datos y credenciales fuera de Git.
- Servicio Nest: `backend/src/database/prisma.service.ts`.
- Seed idempotente explicito: `backend/src/database/platform-seed.service.ts` y `backend/src/seed.ts`.

Modelos principales:

- `User`, `UserRole`, `Profile`, `PermissionDefinition`.
- Work, Composer, Instrument, License, Tag, Edition, ScoreVersion y Asset para el catalogo editorial.
- `MembershipPlan`, `Subscription`.
- `CreatorAccount`.
- `Comment`, `Favorite`, `DownloadEvent`, `Notification`.

El pipeline privado ya esta implementado y documentado en docs/CONTENT_PIPELINE.md. Usa filesystem privado en desarrollo detras de PrivateStoragePort; S3, CDN, antivirus y procesamiento asincrono siguen como adaptadores de produccion pendientes.
## Nucleo de reproduccion implementado

El reproductor real vive en frontend/src/features/workspace. La UI no depende directamente de alphaTab: AlphaTabPlayerController encapsula carga, estados, posicion, tempo, loop, metronomo, cuenta de entrada, zoom y controles de pista.

Flujo:

1. Next solicita GET /api/playback/works/:slug/manifest.
2. Nest resuelve usuario, roles, membresia, propiedad y permisos.
3. El manifiesto devuelve capacidades y solamente el asset autorizado.
4. Next entrega el MusicXML por GET /api/playback/assets/:assetId sin exponer el JWT al cliente.
5. alphaTab renderiza partitura/tablatura y genera audio con un banco GM configurable; FluidR3Mono es el perfil local por defecto y SONiVOX queda como respaldo ligero.

El demo tiene dos derivados fisicamente distintos:

- contemporaneo-demo.preview.musicxml: 2 compases, permiso publico.
- contemporaneo-demo.full.musicxml: 8 compases, permiso premium, propietario o admin.

Por tanto, la seguridad del preview no depende de ocultar compases en React.

Modelos musicales:

- Edition: arreglo reproducible de una obra.
- ScoreVersion: version inmutable y publicable.
- EditionPart: instrumento o parte.
- Asset: archivo, checksum, tamano y permiso requerido.
- AccessPolicy: capacidad y audiencia.
- SyncMap: futura sincronizacion con audio real.
- PlaybackProgress, SavedLoop, Annotation: continuidad del estudio.

La demo conserva fixtures legacy; las obras nuevas se cargan en almacenamiento privado mediante el mismo manifiesto. El futuro adaptador S3/CDN no cambiara el contrato del reproductor.

## Pipeline editorial implementado

Creator Studio usa el workflow draft -> review -> published|blocked. Las cargas multipart nunca pasan a public/: Nest valida el contenido, calcula SHA-256, genera un preview fisico y persiste version y assets de forma transaccional.

Fronteras:

- catalog: obras, ediciones, versiones, metadatos, revision y publicacion.
- storage: puerto privado, implementacion local atomica y URLs firmadas.
- playback: selecciona preview o version completa por permisos y estado.
- frontend /studio: consola operativa conectada por BFF.
- frontend /biblioteca: catalogo publicado con busqueda.

Las acciones sensibles crean AuditLog. Los archivos nuevos usan claves opacas y cuota configurable por propietario.

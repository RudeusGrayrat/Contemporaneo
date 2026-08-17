# Arquitectura de Contemporaneo

Contemporaneo no debe crecer como una pagina de descargas. Debe crecer como una plataforma musical con tres capas claras: producto publico, experiencia de usuario y panel de administracion.

## Vision del MVP

El MVP no es un marketplace abierto. El creador/admin publica el contenido profesional y los usuarios consumen, guardan, compran, comentan y construyen su perfil musical. Mas adelante se puede abrir un programa de creadores, pero no debe existir en el nucleo inicial.

## Roles

- `guest`: visitante sin cuenta. Puede ver landing, biblioteca publica y previews.
- `student`: usuario registrado. Puede guardar contenido, comentar, descargar lo permitido y comprar.
- `subscriber`: usuario con suscripcion activa. Accede a contenido premium segun plan.
- `admin`: creador/jefe de la plataforma. Puede crear, editar, publicar, vender y moderar todo.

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

La autenticacion actual usa un backend HTTP propio en `tablaturas_server` y proxies seguros en Next.

Flujo:

1. El usuario envia login/register al frontend: `/api/auth/login` o `/api/auth/register`.
2. Next reenvia credenciales al backend.
3. El backend valida payload, hashea/verifica password con PBKDF2 y emite un JWT HS256.
4. Next guarda el JWT en cookie `httpOnly`, `sameSite=lax` y `secure` en produccion.
5. El cliente nunca recibe ni manipula el token directamente.
6. `frontend/middleware.ts` valida firma y expiracion del JWT antes de entrar a `/mi-cuenta` o `/admin`.
7. `/admin` exige rol `admin`; usuarios normales son enviados a `/mi-cuenta`.

Regla de desarrollo: si `ADMIN_EMAIL` no esta definido, el primer usuario registrado se convierte en `admin`. Los siguientes usuarios son `student`.

Esta base usa `tablaturas_server/data/users.json` como almacenamiento temporal. La capa de repositorio esta aislada para reemplazarla por PostgreSQL/Prisma despues.

## Backend NestJS actual

Se creo un backend nuevo en `backend/` con NestJS y pnpm. `tablaturas_server/` queda como legado y no debe usarse para la arquitectura nueva.

Puerto por defecto del backend Nest: `4001`.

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

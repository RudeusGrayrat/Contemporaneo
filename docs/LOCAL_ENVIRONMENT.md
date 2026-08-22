# Entorno local

## Requisitos

- Node.js 22 o superior.
- pnpm 9 mediante Corepack.
- Docker Desktop con Docker Compose, o PostgreSQL 17 instalado directamente.

## PostgreSQL local

La aplicacion usa PostgreSQL tanto en desarrollo como en produccion. SQLite queda retirado.
El modelo vive en `backend/prisma/schema.prisma` y el historial SQL versionado vive en
`backend/prisma/migrations`.

Desde `backend`:

```powershell
pnpm db:up
pnpm db:bootstrap
pnpm start:dev
```

`db:up` inicia PostgreSQL 17 con `compose.yaml`. `db:bootstrap` aplica las migraciones
pendientes y ejecuta el seed idempotente. El volumen Docker conserva los datos aunque el
contenedor se detenga o se recree.

Para detener los contenedores sin borrar la base:

```powershell
pnpm db:down
```

No uses `docker compose down -v` salvo que quieras eliminar deliberadamente el volumen.

## Migraciones y seed

Comandos de desarrollo:

```powershell
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm db:status
pnpm db:studio
```

- `db:generate` genera Prisma Client; no crea tablas ni datos.
- `db:migrate` crea/aplica una migracion nueva durante desarrollo.
- `db:deploy` aplica migraciones existentes sin crear otras; es el comando de produccion.
- `db:seed` crea o actualiza datos base mediante upsert y puede ejecutarse varias veces.
- `db:reset` borra la base de desarrollo y la reconstruye; es destructivo.

El seed crea permisos, planes, licencias, administrador, perfil y cuenta de creador del
admin, una notificacion inicial y las obras demo versionadas. No copia usuarios reales,
obras subidas, comentarios, pagos ni archivos privados.

## Backend Nest

El backend depende de `backend/.env`, que nunca se versiona. Para desarrollo puede partir
de `.env.example`.

Variables principales:

```txt
DATABASE_URL=postgresql://...
POSTGRES_DB=contemporaneo
POSTGRES_USER=contemporaneo
POSTGRES_PASSWORD=...
POSTGRES_PORT=5432
PLAYBACK_ASSET_ROOT=./assets
PRIVATE_STORAGE_ROOT=./storage/private
PORT=3001
FRONTEND_ORIGINS=http://localhost:3000
JWT_SECRET=...
ASSET_SIGNING_SECRET=...
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
ADMIN_USERNAME=...
ADMIN_DISPLAY_NAME=...
```

`DATABASE_URL` la usa Prisma. Las variables `POSTGRES_*` inicializan el contenedor. Sus
credenciales deben coincidir y en produccion deben ser distintas de los valores de ejemplo.

API local:

```txt
http://localhost:3001/api
```

## Frontend Next

El frontend depende de `frontend/.env.local`:

```txt
BACKEND_URL=http://localhost:3001
JWT_SECRET=...
```

`JWT_SECRET` debe coincidir con el backend. El flujo de autenticacion es:

```txt
Browser -> Next BFF -> Nest -> JWT -> cookie httpOnly -> middleware Next
```

## Workspace musical

Con ambos servidores activos:

- http://localhost:3000/workspace/contemporaneo-demo
- http://localhost:3000/workspace/aurora-de-cristal
- http://localhost:3000/studio
- http://localhost:3000/biblioteca

Los assets demo viven en `backend/assets` y se versionan. Las cargas privadas viven en
`backend/storage/private`, no se versionan y deben respaldarse junto con PostgreSQL.

# Entorno local

## Backend Nest

El backend depende de variables de entorno. En desarrollo existe `backend/.env`, que no debe versionarse.

Comandos recomendados:

```powershell
cd backend
pnpm db:reset
pnpm start:dev
```

API:

```txt
http://localhost:3001/api
```

Variables principales:

```txt
DATABASE_URL="file:./dev.db"
PLAYBACK_ASSET_ROOT=./assets
PRIVATE_STORAGE_ROOT=./storage/private
STORAGE_DRIVER=local
UPLOAD_MAX_FILE_BYTES=26214400
CREATOR_STORAGE_QUOTA_BYTES=536870912
SIGNED_URL_TTL_SECONDS=300
PREVIEW_MEASURE_COUNT=2
PUBLIC_API_URL=http://localhost:3001/api
ASSET_SIGNING_SECRET=...
PORT=3001
FRONTEND_ORIGINS=http://localhost:3000
JWT_SECRET=...
JWT_EXPIRES_IN_SECONDS=604800
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
ADMIN_USERNAME=...
ADMIN_DISPLAY_NAME=...
```

`FRONTEND_ORIGINS` define que origen puede aceptar CORS. Si corres Next en otro puerto, agregalo ahi.

### Base de datos local

El modelo vive en `backend/prisma/schema.prisma`.

En esta maquina `prisma migrate dev` falla en el schema engine aunque `prisma validate` y `migrate diff` funcionan. Por eso existe un script local:

```powershell
pnpm db:sync
pnpm db:reset
```

`db:sync` crea el esquema SQLite desde el schema Prisma. `db:reset` recrea `backend/prisma/dev.db` desde cero. Nest corre un seed al iniciar y crea permisos, planes, admin, perfil admin, cuenta creador, notificacion inicial y obra demo.

## Frontend Next

El frontend tambien depende de variables de entorno. En desarrollo existe `frontend/.env.local`, que no debe versionarse.

```txt
BACKEND_URL=http://localhost:3001
JWT_SECRET=...
```

`JWT_SECRET` debe ser el mismo del backend porque el middleware de Next valida la firma del JWT antes de entrar a rutas privadas como `/admin` y `/mi-cuenta`.

## Flujo de auth real

Browser -> Next API route -> Nest backend -> JWT -> cookie httpOnly -> middleware Next -> pantallas privadas.

React no recibe el token directamente.
## Workspace musical

Con ambos servidores activos abre:

- http://localhost:3000/workspace/contemporaneo-demo

El invitado recibe el preview de 2 compases. El admin definido en backend/.env recibe la edicion completa de 8 compases. Los assets de Bravura y SONiVOX se generan en frontend/public/font y frontend/public/soundfont durante npm run dev o npm run build; esas carpetas no se versionan.

Despues de cambiar backend/prisma/schema.prisma, ejecuta desde backend:

    pnpm db:generate
    pnpm db:sync

db:sync calcula y aplica solamente la diferencia contra la base SQLite existente, crea un backup y verifica integridad y claves foraneas. db:reset sigue siendo destructivo y se reserva para reinicializar desarrollo deliberadamente.

## Creator Studio

Con ambos servidores activos:

- http://localhost:3000/studio
- http://localhost:3000/biblioteca

Admin puede crear un borrador, subir MusicXML y adjuntos, enviar a revision y publicar. Un creador activo puede crear y enviar sus propias obras, pero no publicarlas. Los archivos quedan en backend/storage/private, ignorados por Git.

ASSET_SIGNING_SECRET debe ser distinto de JWT_SECRET, tener al menos 32 caracteres y mantenerse solo dentro del backend. Las URLs firmadas duran cinco minutos por defecto.

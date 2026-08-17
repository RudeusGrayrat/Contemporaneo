# Entorno local

## Backend Nest

El backend depende de variables de entorno. En desarrollo existe `backend/.env`, que no debe versionarse.

Comando recomendado en esta maquina:

```powershell
cd backend
corepack pnpm start:dev
```

API:

```txt
http://localhost:4001/api
```

Variables principales:

```txt
PORT=4001
FRONTEND_ORIGINS=http://localhost:3000,http://localhost:3100,http://localhost:3200
JWT_SECRET=...
JWT_EXPIRES_IN_SECONDS=604800
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
DATA_DIR=./data
```

`FRONTEND_ORIGINS` define que origenes puede aceptar CORS. Si corres Next en otro puerto, agregalo ahi.

## Frontend Next

El frontend tambien depende de variables de entorno. En desarrollo existe `frontend/.env.local`, que no debe versionarse.

```txt
BACKEND_URL=http://localhost:4001
JWT_SECRET=...
```

`JWT_SECRET` debe ser el mismo del backend porque el middleware de Next valida la firma del JWT antes de entrar a rutas privadas como `/admin` y `/mi-cuenta`.

## Flujo de auth real

Browser -> Next API route -> Nest backend -> JWT -> cookie httpOnly -> middleware Next -> pantallas privadas.

React no recibe el token directamente.

# Contemporaneo Backend

Backend NestJS + pnpm para una plataforma musical profesional.

## Ejecutar

En esta maquina, usa Corepack porque PowerShell no tiene el shim global `pnpm`:

```bash
corepack pnpm install
corepack pnpm db:up
corepack pnpm db:bootstrap
corepack pnpm start:dev
```

Servidor por defecto: `http://localhost:3001/api`.

## Configuracion

El backend depende de `backend/.env`. Si falta una variable obligatoria, la app falla al iniciar.

Variables clave:

- `PORT`
- `FRONTEND_ORIGINS`
- `JWT_SECRET`
- `JWT_EXPIRES_IN_SECONDS`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_USERNAME`
- `ADMIN_DISPLAY_NAME`
- `DATA_DIR`

No guardes credenciales reales en este README ni en `.env.example`.

## Modelo de acceso

- `guest`: puede ver previews, reproducir y descargar contenido gratuito.
- `user`: usuario registrado; puede comentar, guardar perfil y aplicar a creador.
- `member`: usuario que paga membresia; puede acceder a contenido premium segun plan.
- `creator`: modo separado para subir y monetizar contenido. No reemplaza membresia.
- `admin`: control total de usuarios, permisos, creadores, subscripciones y contenido.

## Endpoints principales

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/access-control/matrix`
- `GET /api/memberships/plans`
- `GET /api/content/free`
- `GET /api/content/works/:slug`
- `GET /api/creators/program`
- `GET /api/creators/studio`
- `GET /api/admin/summary`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/member`
- `PATCH /api/admin/users/:id/creator`

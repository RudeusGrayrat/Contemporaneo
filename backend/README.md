# Contemporaneo Backend

Backend NestJS + pnpm para una plataforma musical profesional.

## Ejecutar

```bash
corepack enable
corepack prepare pnpm@9.15.4 --activate
pnpm install
pnpm run start:dev
```

Servidor por defecto: `http://localhost:4001/api`.

## Usuario admin por defecto

En desarrollo se crea automaticamente:

- Email: `admin@contemporaneo.local`
- Password: `Admin12345!`

Cambia esos valores con `.env` antes de compartir o desplegar.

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
- `GET /api/content/premium`
- `GET /api/creators/program`
- `GET /api/creators/studio`
- `GET /api/admin/summary`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/member`
- `PATCH /api/admin/users/:id/creator`

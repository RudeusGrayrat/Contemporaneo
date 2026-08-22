# Despliegue PostgreSQL

## Que viaja por Git

GitHub contiene el schema Prisma, las migraciones SQL, el seed y los assets demo. Nunca
contiene `.env`, dumps, contrasenas, datos de usuarios ni `storage/private`.

El historial `prisma/migrations` es la fuente de verdad para la estructura. Un `git pull`
actualiza codigo y migraciones, pero no modifica la base hasta ejecutar `db:deploy`.

## Primer despliegue en un VPS

```bash
git clone <repositorio>
cd ChrisMusic/backend
cp .env.example .env
# Editar .env con dominio, origenes y secretos de produccion.
corepack enable
pnpm install --frozen-lockfile
docker compose up -d postgres
pnpm deploy:prepare
pnpm start
```

`deploy:prepare` ejecuta, en orden:

1. `prisma generate`.
2. `prisma migrate deploy`.
3. Build de Nest.
4. Seed idempotente sobre la base ya migrada.

En un servidor permanente, Nest debe ejecutarse con systemd, PM2 o un contenedor y reiniciarse
solo despues de que `deploy:prepare` termine correctamente.

## Despliegues posteriores

```bash
git pull
pnpm install --frozen-lockfile
pnpm deploy:prepare
# Reiniciar el proceso Nest.
```

Volver a ejecutar el seed no duplica permisos, planes, licencias, admin ni demos porque usa
claves unicas y upsert. Tampoco sobrescribe usuarios o contenido creado por la plataforma.

## Seed frente a datos reales

El seed reproduce los datos base necesarios para arrancar una instalacion. Dos entornos que
usen el mismo commit y variables ADMIN equivalentes tendran una estructura y catalogo inicial
parecidos, pero sus IDs generados, usuarios y actividad no tienen por que coincidir.

Para duplicar produccion o staging hay que usar backup y restore de PostgreSQL. Ademas debe
copiarse `storage/private`, porque la base solo guarda las claves de los archivos.

Ejemplo de backup desde el VPS:

```bash
docker compose exec -T postgres sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > contemporaneo.dump
tar -czf contemporaneo-storage.tar.gz storage/private
```

Los backups deben cifrarse y enviarse a almacenamiento externo. No deben permanecer como
unica copia dentro del mismo VPS.

## Reglas de seguridad

- Cambiar todos los valores de ejemplo antes del primer arranque.
- No exponer el puerto 5432 a Internet. `compose.yaml` lo enlaza solo a `127.0.0.1`.
- Usar firewall y acceso SSH por clave.
- Mantener backups diarios y probar restauraciones.
- No ejecutar `prisma migrate dev` ni `prisma migrate reset` en produccion.
- Revisar el SQL generado antes de desplegar cambios destructivos.

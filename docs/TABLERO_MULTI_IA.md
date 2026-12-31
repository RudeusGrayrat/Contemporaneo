# Contemporáneo · Tablero Multi-IA

> **Base revisada el 30 de diciembre de 2026:** commit `ae33ebc` (`main`). Leer primero `AGENTS.md` antes de editar.
> **Reglas:** cada IA toca **solo su zona** salvo relevo explícito en este archivo. Si una tarea cruza Frontend ↔ Backend, fijar primero el contrato JSON en la sección inferior. Antes de cerrar turno: validar (`npx tsc --noEmit` + `npx eslint` en `frontend/`, o `pnpm typecheck` en `backend/`), revisar `git status --short` y actualizar la fila correspondiente.

## Zonas exclusivas de archivos

| IA | Rol principal | Zonas exclusivas |
| --- | --- | --- |
| **Codex Plus** *(trabajo)* | Motor musical, audio y flujos complejos | `frontend/src/features/workspace/` (`player/`, `stage/` lógica, `MusicWorkspace.tsx`, `StudyPanel.tsx`), `frontend/src/features/studio/` (`CreatorStudio.tsx`, `ScoreLab.tsx`), `backend/src/modules/playback/`, `content/` |
| **Antigravity / Gemini Pro** | Diseño editorial, rutas públicas/sociales y activos gráficos | `frontend/src/app/` (`biblioteca/`, `obra/[slug]/`, `comunidad/`, `conciertos/`, `perfil/[username]/`, `mi-cuenta/`, `pricing/`, `pago/`), `frontend/src/features/` (`catalog/`, `profile/`, `home/`), `frontend/public/instruments/` |
| **GitHub Copilot** *(Education)* | Backend CRUD, moderación, QA y relevo de Codex | `backend/src/modules/` (`creators/`, `users/`, `admin/`, `memberships/`, `auth/`), `backend/scripts/`, `frontend/src/features/admin/` (`AdminDashboard.tsx`) |
| **Modelos gratis** *(Claude Free, DeepSeek, OpenCode)* | Ajustes quirúrgicos de 1–2 archivos | Solo archivos puntuales asignados por turno (contraste, CSS menor, typos, código muerto) |

## Tareas activas por fase

| ID | Fase | Tarea | Zona / Archivos | IA | Estado | Commit | Siguiente paso |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W-01 | F1 | Persistir mezcla, pistas visibles, vista y zoom por usuario y edición | `StudyPanel.tsx`, `MusicWorkspace.tsx`, `backend/src/modules/playback/` | Codex | Pendiente | `3714108` | Definir payload de preferencias y persistir en API |
| W-02 | F1 | Estabilidad móvil (`360–390 px`), guitarra en `Perspectiva 3D`, cintas rápidas de piano y balance de audio | `frontend/src/features/workspace/` | Antigravity (relevo de Codex) | En revisión | `trabajo/continuar-pc-ae33ebc` | Completado en esta sesión: batería interactiva (`drums.webp` + `drumStudy.ts`), bajo eléctrico (`electric-bass.webp`), capo dinámico + selector manual (`0–12`), escenario `Foco · Dúo · Ensamble` semicircular, `FluidR3Mono_GM.sf3` por defecto + timbres de teclado, soporte `.gp/.mxl/.mid` en `ScoreLab.tsx` y audio local sincronizado en `MusicWorkspace.tsx`. `15/15` + `2/2` tests, `tsc=0`, `eslint=0`, `build=0`. Pendiente: QA visual móvil/escritorio en vivo y despliegue VPS. |
| W-03 | F1 | Borradores múltiples locales y ciclo *devuelta → corregir → republicar* | `CreatorStudio.tsx`, `ScoreLab.tsx` | Codex | Pendiente | `3714108` | Permitir lista de borradores y mostrar observaciones editoriales |
| U-01 | F1 | Rediseño editorial de catálogo, filtros y paginación real | `PublicCatalog.tsx`, `biblioteca/`, `catalog.module.css`, `catalogHelpers.ts`, `previewAudio.ts`, `catalog.service.ts`, `review-action.dto.ts`, `api/catalog/works/route.ts`, `Home.tsx` | Antigravity | Hecho (verificado local) | `ae33ebc` | Paginación servidor (`page`/`pageSize=12` + `?pagina=`) añadida; revisar texto `"Prueba local"` en summaries de seed si se desea limpiar |
| U-02 | F1 | Ficha editorial de obra con ediciones, previews y CTA al workspace | `WorkEditorialPage.tsx`, `WorkScorePreview.tsx`, `obra/[slug]/page.tsx` | Antigravity | Hecho (verificado local) | `ae33ebc` | Dossier `65/35`, preview real 30s y avisos visibles verificados |
| U-03 | F1 | Coherencia visual y UX de `/comunidad` y `/conciertos` | `comunidad/page.tsx`, `comunidad.module.css`, `conciertos/page.tsx`, `conciertos.module.css` | Antigravity | Hecho (`antigravity/noche-mejoras`) | local/push | Unificados con el sistema editorial (`Cormorant Garamond`, marfil/espresso/cobre, filas `1px`, Programa de Sala en `/conciertos` y contadores en `0` ocultos). `tsc=0`, `eslint=0`, HTTP `200` |
| U-04 | F1 | Coherencia visual de `/perfil/[username]` y `/mi-cuenta` | `perfil/[username]/`, `mi-cuenta/page.tsx`, `AccountPanel.tsx`, `AccessSettings.tsx`, `account.module.css` | Antigravity | Hecho (`antigravity/noche-mejoras`) | local/push | Dossier de artista en `/perfil/[username]` y `/mi-cuenta` reorganizado en 4 pestañas editoriales con soporte de hash (`#creadores`, `#favoritos`, `#acceso`). `tsc=0`, `eslint=0`, HTTP `200` |
| U-05 | F1 | Alinear `/pago` con el nuevo `/pricing` (aclarar simulador) | `pago/page.tsx`, `pago/pago.module.css` | Antigravity | Hecho (`antigravity/noche-mejoras`) | local/push | Estética editorial de `/pricing` + badge `Modo prueba` + estados semánticos verificados (`tsc=0`, `eslint=0`, HTTP `200`). QA visual en Chrome pendiente |
| U-06 | F1 | Miniaturas `.webp` dedicadas para órbita (piano 3D, viola, chelo) y llaves/aire | `frontend/public/instruments/` | Antigravity | Pendiente | `3714108` | Generar cutouts ligeros y coordinar integración visual |
| C-01 | F1 | Respuestas a comentarios, reportes y bandeja de moderación | `backend/src/modules/creators/`, `admin/`, `AdminDashboard.tsx` | Copilot | Pendiente | `3714108` | Acordar contrato JSON y crear endpoints + bandeja admin |
| C-02 | F1 | Ampliar pruebas de pipeline editorial y roles | `backend/scripts/check-commerce.cjs`, `verify-music-pipeline.mjs` | Copilot | Pendiente | `3714108` | Cubrir *envío → devolución → corrección → publicación* |
| M-01 | F1 | Contraste y separación de `Sol / Re / La / Mi` en `Perspectiva 3D` | `InstrumentHeroStage.tsx` | Gratis | Pendiente | `3714108` | Añadir halo/píldora sutil bajo etiquetas y separar ligeramente anillos |
| M-02 | F1 | Aire entre `Clarinete en Si♭` y chevron `▾` | `stage.module.css` | Gratis | Pendiente | `3714108` | Ajustar `padding-right` en `.duoTrackSelect` |
| M-03 | F1 | Verificar si `HomeLanding.tsx` es código muerto | `frontend/src/features/marketing/components/HomeLanding.tsx` | Antigravity (noche) | Hecho (`antigravity/noche-mejoras`) | local/push | Sin referencias en `frontend/src/`; eliminado junto con carpetas vacías |
| O-01 | F2 | Credenciales reales Resend, Google OAuth, `SUPERADMIN_USER_ID` y backup/restore | VPS + `backend/.env` (nunca en Git) | Copilot + Usuario | Pendiente | — | Seguir `docs/INTEGRACIONES_PENDIENTES.md` y `POSTGRESQL_DEPLOYMENT.md` |
| O-02 | F2 | Pruebas reales en Android, iOS y escritorio con 3 obras completas | Entorno beta | Usuario | Pendiente | — | Validar reproducción, mezcla, envío y recuperación de cuenta |
| P-01 | F3 | Cobro real aislado del simulador `Checkout` (webhooks, reembolsos, liquidaciones) | `backend/src/modules/memberships/`, `creators/`, `pago/` | Codex / Copilot | Pendiente | — | Solo después de validar la beta gratuita |

## Contratos compartidos (Backend ↔ Frontend)

*(Definir aquí el JSON mínimo antes de implementar en paralelo. Dejar sin rellenar hasta iniciar cada cruce.)*

- **C-01 ↔ U-03 (respuestas y reportes en `/comunidad`):** `pendiente de definir`
- **W-01 (preferencias de estudio por usuario y edición):** `pendiente de definir`

## Protocolo de relevo (cuando se acaben créditos)

1. Orden recomendado de relevo: si cae **Codex Plus**, **GitHub Copilot** toma `backend/` y lógica TS (`Antigravity` toma UI visual de `workspace/stage/` o `studio/`); si cae **Antigravity**, **Gratis** cubre CSS/ajustes de 1–2 archivos y **Copilot** conecta React.
2. Si una IA queda a medias sin compilar, guardar el estado en rama temporal:
   ```bash
   git checkout -b wip/<ia>-<id>
   git add -- <rutas-revisadas-de-la-tarea>
   git diff --cached --stat
   git commit -m "wip(<id>): punto de relevo"
   ```
   *(No subir `.env`, `.local/` ni `.codex-attachments/`.)*
3. Pegar este **Prompt de Relevo** a la nueva IA:

> Lee primero `AGENTS.md` y `docs/TABLERO_MULTI_IA.md`. Vas a tomar el relevo de la tarea **[ID]** que dejó otra IA.
> - Zona permitida (NO toques archivos fuera de aquí): **[lista de rutas]**.
> - Revisa `git log -n 3 --oneline` y `git diff --stat` (o `git diff main` si hay rama `wip/...`) antes de editar.
> - Contrato ya definido: **[pegar solo si aplica]**.
> - Criterio de cierre: que compile sin errores (`npx tsc --noEmit` + `npx eslint` en `frontend/`, o `pnpm typecheck` en `backend/`), probar el flujo indicado y actualizar tu fila en `docs/TABLERO_MULTI_IA.md`.

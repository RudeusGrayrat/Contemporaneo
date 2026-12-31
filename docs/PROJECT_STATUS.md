# Contemporáneo · Relevo de desarrollo

## Integración de Codex · rama de trabajo

Sobre `trabajo/continuar-pc-ae33ebc` se restauraron los cambios locales: tamaño y validador HTTP de assets legacy, clasificación segura de percusión y calibración de la octava del violín. Las nueve pruebas de workspace pasaron, incluida la guitarra eléctrica; la prueba de regresión del asset legacy y TypeScript del backend también pasaron. El despliegue al VPS queda sujeto a comprobar el acceso y el estado real del servidor; no implica reset ni seed de producción. Pendiente: revisión visual y auditiva de guitarra eléctrica y pruebas móviles adicionales.

Revisión documental del 30 de diciembre de 2026 en `main`, commit `ae33ebc`. Comprueba de nuevo la rama y los cambios locales al retomar.

- Consulta [el tablero](TABLERO_MULTI_IA.md) para identificar la tarea, su responsable y sus archivos. [Estado y fases](ESTADO_Y_FASES.md) describe el producto.
- El cambio `ae33ebc` incluye catálogo, biblioteca, ficha de obra, inicio y escenario de instrumentos. Antes de retomar U-01 o U-02 revisa ese commit. La anotación anterior «pendiente commit» ya no describe los archivos de esas dos tareas.
- Al iniciar esta revisión solo figuraban las carpetas locales `.codex-attachments/` y `.local/` sin seguimiento. Déjalas fuera de Git.
- Este relevo revisó el historial y las rutas. No ejecutó pruebas funcionales ni verificó producción.

## Al cambiar de herramienta

Lee `AGENTS.md`, la fila de la tarea y las instrucciones de su área. Ejecuta `git status -sb`, `git diff --stat`, `git diff --cached --stat` y `git log -1 --oneline`. Comprueba también los archivos nuevos. Si el estado difiere, anota la diferencia antes de editar.

Al terminar un paso importante, registra en el tablero qué cambió, quién continúa, qué se probó y el siguiente paso concreto. Actualiza esta nota si cambia el punto de partida. Distingue cambios locales, commit y despliegue. Evita que dos herramientas editen el mismo archivo a la vez.

### Guía de piano · avance local
Cintas en ambos niveles, perspectiva y contacto sobre el piano de cola. TypeScript y ESLint correctos, cuatro pruebas de guía y reloj aprobadas. Verificado en Edge con Aurora de Cristal en Principiante, Pro y pausa. Suite completa 6/7, falla la prueba del punto medio de octava en cuerdas sin trastes. Siguiente paso: comprobar acordes densos en móvil y revisar por separado la proyección de cuerdas.
Ajuste local posterior de piano por Codex. Encuadre ampliado, caída vertical y preiluminación de 320 ms. Comprobados Principiante, Pro y pausa en Edge con Mi Corazón Encantado a 1912 × 922, TypeScript, ESLint y cuatro pruebas de tiempo. Siguiente paso para Codex: validar legibilidad en móvil.
Relevo completado por Antigravity (sin commit): verificadas visualmente las cintas rápidas de cristal (`pianoRuns`, muescas de ataque y bordes de ataque) en escritorio `1440×900` (Principiante y Pro en `mi-corazon-encantado-ensamble-6-pistas`, y tripletes rápidos en `sinfonia-5`) y en móvil `390×844`. Se corrigió sincronización de redimensionado de la foto en `InstrumentHeroStage.tsx` (`syncPhoto()`), se dio fondo opaco `var(--bg-score)` y `justify-content: flex-start` a la tira móvil `.orbit` en `stage.module.css`, y se añadió `appearance-none` / una sola línea en `InstrumentSelect.tsx` (en Chromium headless sigue apareciendo un triángulo `▼` junto al chevron SVG; pendiente confirmar en navegador real). Checks: `tsc = 0`, `eslint = 0`, `workspace.test.ts` `7/8` (solo falla la prueba preexistente de `violin`). También quedó listo en local el rediseño de `/studio` (flujo archivo primero en 3 pasos, auto-rellenado MusicXML y drawer de gestión; `tsc = 0`, `eslint = 0`). Siguiente paso: integrar recursos de guitarra eléctrica (`electric-guitar-focus/ensemble/stand`) desde Gemini Web y probar `/studio` en navegador.
Codex · Cintas rápidas locales con marcas de repetición por tecla. Cinco pruebas de guía, TypeScript, ESLint y vista de escritorio verificados. Pendiente validar el tamaño de las marcas en móvil.

### Guitarra eléctrica · relevo a Codex
Integración completada por Antigravity de `electricGuitar` (Stratocaster Sunburst en `frontend/public/workspace/electric-guitar.webp` `2200×735` y `electric-guitar-small.webp` `380×127`), calibración óptica de 21 trastes y 6 cuerdas en `stringStudy.ts`, pulso de púa sobre el golpeador, mapeo GM `26–31` y opción en el selector (`instrumentFamily.ts`). Verificado en escritorio `1440×900` Día y Noche (`tsc = 0`, `eslint = 0`, `workspace.test.ts` `8/9`; solo falla la prueba preexistente de `violin`). Relevo entregado a **Codex** en rama `trabajo/continuar-pc-ae33ebc` para revisar calibración, sonido, Día/Noche, móvil `360–390 px` y continuar pruebas de audio, controles y lógica de modo orquesta en `frontend/src/features/workspace/`. Antigravity congela ediciones en `frontend/src/features/workspace/` mientras Codex trabaje allí.

### Sesión nocturna Antigravity · rama `antigravity/noche-mejoras`
Rama aislada creada desde `e2bed83` sin tocar `frontend/src/features/workspace/`, `backend/src/modules/playback/` ni `frontend/src/app/globals.css`. Incluye:
- Backend: corrección en `backend/src/modules/catalog/validation/instrument-registry.ts` para evitar que instrumentos de percusión afinada (`pitched-percussion.*`) caigan en `percussion` (canal 10), más perfiles de `vibraphone`, `marimba`, `xylophone`, `glockenspiel`, `timpani`, `electric-piano` y `organ` (`pnpm typecheck = 0`, `pnpm build = 0`, backend reiniciado en `:4001`, pruebas directas de `identifyCanonicalInstrument` y validación MusicXML con `0` errores).
- Activos WebP: `hero-cello.png` → `hero-cello.webp` (`1.86 MB → 129 KB`, `-93%`) y `violin_contemporaneo.png` → `violin_contemporaneo.webp` (`1.82 MB → 94 KB`, `-95%`); referencias actualizadas en `Home.tsx`, `AuthForm.tsx` y `conciertos/page.tsx`.
- Limpieza (`M-03`): eliminado `frontend/src/features/marketing/components/HomeLanding.tsx` (sin referencias).
- Alineación editorial `U-05`: `/pago` alineado al estilo aprobado de `/pricing` (`pago.module.css` + `pago/page.tsx`) con banner explícito de `Modo prueba`.
- Pulido quirúrgico UX/copy/links: tildes corregidas en `AuthForm.tsx`; `comunidad/page.tsx` apunta a `/studio` y oculta contadores en `0`; `conciertos/page.tsx` formateado limpiamente; `perfil/[username]/page.tsx` usa etiquetas en español, jerarquía más sobria y `useRouter().push()` (0 warnings ESLint); `AccountPanel.tsx` traduce roles/plan al español, aclara `Laboratorio MusicXML` y reduce competencia de botones en favoritos; leve mejora tipográfica en tarjetas Urtext de `/biblioteca`.
- Validación: frontend `tsc = 0`, `eslint = 0` en todos los archivos tocados; rutas SSR y 14 endpoints BFF (públicos y autenticados) verificados en `:3002` con `200 OK` (y `307` en rutas privadas sin sesión). Pendiente: QA visual interactivo en Chrome (no había sesión Chrome con `DevToolsActivePort` activo en `sis-00058`).
- Cierre aprobado (`U-03`, `U-04` y limpieza `frontend/public/`): eliminados 6 activos sin referencias (`9,518,604 B` / ~9.5 MB); unificados `/comunidad` (directorio + índice + notas/FAQ), `/conciertos` (Programa de Sala con `/hero-cello.webp`), `/perfil/[username]` (dossier editorial de artista) y `/mi-cuenta` (4 pestañas editoriales con `useSyncExternalStore` para hash y `AccessSettings` estilizado). Verificado `tsc = 0`, `eslint = 0` (0 warnings), SSR/auth `200 OK`, cero cambios en zonas de Codex.




# CONTEMPORANEO: instrucciones para agentes

## Contexto mínimo
Plataforma musical con producto público, experiencia de usuario y administración. Backend NestJS/TypeScript en backend/; frontend Next.js/React en frontend/. Consulte docs/ARCHITECTURE.md solo para la parte pertinente y docs/ESTADO_Y_FASES.md cuando importe el estado. La implementación y los requisitos actuales prevalecen sobre documentos desactualizados.

## Flujo de bajo consumo
Empiece por el objetivo, restricciones y criterios de aceptación. Busque nombres y rutas concretas; lea fragmentos y archivos relevantes antes de ampliar. Evite volcar árboles, logs o archivos completos sin necesidad. Ignore por defecto dependencias, compilados, cachés, almacenes, datos y logs; consulte lockfiles solo para resolver dependencias. No copie secretos ni lea .env salvo necesidad explícita.
Use un solo agente por defecto. Delegue solo tareas independientes y acotadas cuando compense el contexto extra; pida rutas, hallazgos y pruebas, no grandes transcripciones. No haga exploraciones paralelas redundantes. Para tareas complejas, proponga un plan breve; para cambios pequeños, actúe directamente.
Preserve cambios ajenos, siga las convenciones existentes y limite el diff. Si falta información material, pregunte. No invente resultados ni ahorros de tokens. Resuma archivos modificados, validación ejecutada, riesgos y lo no probado.

## Validación y límites
Revise los scripts del package.json relevante antes de ejecutarlos. En backend existe typecheck; su lint usa --fix y modifica archivos. En frontend existe lint. Elija la comprobación más específica y amplíe para cambios transversales. No ejecute reset de base de datos, migraciones, seed, despliegues ni comandos destructivos sin autorización específica. No cambie dependencias o lockfiles sin necesidad.
Para frontend, respete frontend/AGENTS.md, incluido su bloque generado de Next.js; consulte la documentación local de Next cuando la tarea lo requiera. No borre ese bloque. No trate estas instrucciones como garantía de ahorro: compare uso y calidad por tarea.
## Relevo entre herramientas

Antes de retomar una tarea, lee `AGENTS.md`, `docs/PROJECT_STATUS.md` y la fila correspondiente de `docs/TABLERO_MULTI_IA.md`. Confirma el estado de Git antes de editar. Al terminar cada avance importante registra la prueba realizada y el siguiente paso. Respeta los cambios de otras personas y las restricciones del proyecto.

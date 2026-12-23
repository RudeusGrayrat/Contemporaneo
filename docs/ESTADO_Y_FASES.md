# Contemporáneo · Estado y próximos pasos

Revisión del 22 de diciembre de 2026. La clasificación se basa en el código de la aplicación, las rutas y la documentación del proyecto. Esta entrega cubre reproducción, acceso, gestión privada y pagos de prueba. Una función presente en el código puede requerir validación de extremo a extremo antes de abrirla al público.

**Estado del producto** · Beta editorial con práctica interactiva. Los visitantes pueden explorar y probar una obra. Los usuarios pueden practicar y guardar avances. Los creadores autorizados pueden enviar material a revisión. Los pagos y las liquidaciones siguen en fase de prueba.

## Fases del motor musical

Se mantiene la numeración de [Motor musical](MUSIC_ENGINE.md). Las fases se solapan. La vista Instrumentos ya incorpora funciones de la tercera mientras quedan tareas de la segunda.

| Fase | Qué existe | Qué falta para cerrar la fase |
| --- | --- | --- |
| 1 · Estudio profesional | Ediciones, pistas, partitura y tablatura, mezcla, transposición temporal, transporte, metrónomo y selección de bucles. | La base funciona. Mantener pruebas de reproducción con obras largas, distintos instrumentos y dispositivos. |
| 2 · Práctica persistente | Favoritos, guardado de posición y velocidad, bucles A–B y anotaciones personales por compás. Mi estudio está disponible desde ambas vistas. El volumen maestro se conserva en la pestaña. | Recuperar por usuario y edición las pistas, la mezcla, la vista y el zoom. Añadir marcadores de secciones. |
| 3 · Lectura y estudio | Varias guías animadas simultáneas, nota y posición actual, digitaciones parciales y detección básica de acordes en el motor. | Mostrar la nota siguiente, ampliar digitaciones y distinguir las sugeridas de las editoriales. Después, selección de notas, vista de teclas en el tiempo, letra sincronizada y comparación de ediciones. |
| 4 · Sincronización multimedia | Audio sintetizado, archivos asociados, enlace de video y estructura de datos para sincronización. | Crear y editar correspondencias entre compases y tiempos de grabaciones, video y pistas de acompañamiento. Probar pausa, búsqueda, velocidad y bucles con medios reales. |
| 5 · Arreglo asistido | Ediciones y arreglos manuales con origen, validación de rangos y transposición de práctica. | Generar una edición derivada revisable con transposición escrita, partes y propuestas de tablatura y digitación. Conservar el original y exigir revisión antes de publicar. |

### Audio y experiencia móvil

- El nivel maestro comienza al 100 % en una sesión nueva. El control admite de 0 a 150 % y avisa al amplificar. La velocidad se expresa en múltiplos del tempo original.
- El volumen maestro ajusta la ganancia global. Para equilibrar obras conviene medir la pieza completa, conservar los contrastes entre pasajes suaves y fuertes y comprobar los picos al cambiar de mezcla. Quedan pendientes la normalización por obra y la limitación de picos.
- Validada la posición del acorde y de la primera pista a 375 px con Aurora de Cristal. Ampliar pruebas de estabilidad para acordes largos. Alternar una, cuatro y seis notas a 360 y 390 px. El teclado y los controles deben conservar su posición y todas las notas deben poder consultarse.

## Estado del resto de la aplicación

| Área | Disponible | Pendiente o por validar |
| --- | --- | --- |
| Cuenta y acceso | Contraseña, perfil, Google con vinculación explícita, recuperación de contraseña y verificación de correo. | Configurar los proveedores y probar entrega, consentimiento y reversión. Apple sigue pendiente. |
| Biblioteca | Catálogo, filtros, fichas, favoritos, vistas previas y control de acceso. | Ampliar el repertorio validado y probar con cada rol la vista previa, descarga y edición completa. Separar claramente las muestras de práctica del catálogo publicado. |
| Compartir creación | Prueba sin cuenta, un borrador local, reproducción, datos de la obra y validación. Con permiso de creador se puede guardar y enviar a revisión. | Facilitar varios borradores recuperables y el seguimiento de correcciones. Resolver el límite del proxy para archivos grandes y probar el envío desde móvil. |
| Edición y administración | Versiones, arreglos manuales, revisión, publicación, bloqueo y gestión de roles. | Comprobar el recorrido completo de devolución, corrección y republicación. Facilitar el seguimiento de incidencias y el historial por versión. |
| Comunidad | Perfiles, seguidores, notificaciones, comentarios por obra y ocultación por el autor o administrador. | Respuestas, reportes de usuarios y bandeja de moderación. |
| Comercio | Simulador independiente, PayPal Sandbox opcional, revisión de precios y resultados con historial. | Cobro real, suscripciones recurrentes, devoluciones, conciliación, facturación fiscal y liquidaciones. |
| Superadmin | Exclusivo por ID. Ventas de obras, CSV, planes, precios, regalos temporales, agenda y actividad. | Vincular el ID verificado del propietario. Añadir autenticación reforzada y probar restauración. |
| Conciertos | Agenda con fechas, borradores, publicación, enlaces y guardado en el dispositivo. | Transmisión propia, acceso privado, recordatorios y repetición. |
| Operación | VPS, almacenamiento privado y respaldo de la versión del sitio al publicar. | Verificar copias externas de base de datos y archivos, restauración en un entorno separado, monitoreo y alertas. Una copia del frontend por sí sola no recupera las obras. |

## Orden propuesto para la siguiente entrega

1. **Beta para estudiantes.** Permitir retomar una obra con la misma mezcla y vista. Comprobarlo cerrando sesión y entrando desde otro dispositivo.
2. **Beta para creadores.** Recorrer con cuentas distintas el envío, la devolución editorial, la corrección y la publicación de una obra. Comprobar que un visitante solo accede a la versión autorizada.
3. **Antes de abrir el registro público.** Validar la entrega de correos y completar soporte y reportes. Ensayar la recuperación de datos y archivos. Identificar claramente cualquier operación comercial simulada.
4. **Antes de cobrar.** Las simulaciones quedan aisladas en Checkout. Implementar el ciclo de cobro real separado con notificaciones firmadas del proveedor. Validar pagos confirmados, rechazados, duplicados y reembolsados, incluyendo los cambios en acceso y saldo del creador.
5. **Expansión musical.** Priorizar lectura guiada, sincronización y arreglos según el uso observado en la beta. Los conciertos pueden desarrollarse por separado cuando exista programación confirmada.

## Referencias del proyecto

- [Práctica y progreso](../frontend/src/features/workspace/components/StudyPanel.tsx) y [guía de instrumentos](../frontend/src/features/workspace/components/BeginnerVisualGuide.tsx).
- [Flujo de envío](QA_MUSICXML.md), [publicación editorial](CONTENT_PIPELINE.md) y [arreglos](MUSIC_TRANSFORMATIONS.md).
- [Compras y encargos](../backend/src/modules/creators/creator-economy.controller.ts), [integraciones pendientes](INTEGRACIONES_PENDIENTES.md) y [operación de PostgreSQL](POSTGRESQL_DEPLOYMENT.md).

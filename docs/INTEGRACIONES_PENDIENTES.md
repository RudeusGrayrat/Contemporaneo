# Acceso, gestión privada y pagos de prueba

Las variables están en `backend/.env.example`. Configurarlas exclusivamente en el entorno del backend, sin prefijo público. Reiniciar la API tras editar su archivo. Si Docker inyecta variables del servicio, actualizar también esas variables y recrear el contenedor. La aplicación cliente consulta las funciones disponibles al cargar la página.

## Propietario único

1. Confirmar la identidad de la persona propietaria. En una sesión ya iniciada consultar `/api/auth/me` y tomar `user.id`. No usar un alias, dirección de correo, rol ni una lista.
2. Asignar ese identificador a `SUPERADMIN_USER_ID`. Al dejarlo vacío el acceso queda cerrado. El rol editorial no concede acceso al panel. La revocación se realiza vaciando el valor y reiniciando la API.
3. Comprobar con la cuenta propietaria el enlace a `/superadmin` en Mi cuenta. Comprobar en otra sesión que el panel no aparece y que la API responde 403. No compartir contraseñas, cookies ni claves.

El panel muestra las ventas pagadas de obras en USD y permite exportar hasta 100 ventas recientes. Los pedidos de prueba aparecen separados. No se emiten comprobantes fiscales. Los regalos conceden beneficios reales del plan durante 1 a 366 días sin renovación. Pueden revocarse y no alteran la membresía base. Los eventos publicados y sus enlaces son públicos. Usar borrador para revisar la fecha antes de difundirla.

## Inicio de sesión y correo

Definir `APP_PUBLIC_URL` como `https://contemporaneo.gestower.com` para el VPS, o `http://localhost:3002` para desarrollo.

- En [Google Identity](https://developers.google.com/identity/openid-connect/openid-connect), configurar consentimiento y cliente OAuth web. Registrar exactamente `https://contemporaneo.gestower.com/api/auth/google/callback` o `http://localhost:3002/api/auth/google/callback`. Añadir `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`. La autorización usa estado y PKCE. La API canjea el código y consulta UserInfo con el token de acceso. Identifica por sub y exige correo verificado. Para una cuenta existente, entrar con contraseña y vincular desde Mi cuenta.
- Para [Resend](https://resend.com/docs/api-reference/emails/send-email), verificar el remitente, definir `RESEND_API_KEY` y `MAIL_FROM`. Probar verificación y recuperación en una cuenta de ensayo. Los enlaces de un solo uso caducan a los 30 minutos y cambiar la contraseña invalida las sesiones anteriores.
- Sin los datos de cada integración se ocultan sus acciones. `/api/auth/access/options` indica disponibilidad por configuración, sin comprobar las credenciales con el proveedor.

## Pagos

1. Desde `/pricing` elegir un plan o abrir una obra con precio. Iniciar sesión. Revisar el importe, elegir simulador y aprobar, rechazar o cancelar. Volver a `/pago` para verificar el estado. El simulador funciona sin credenciales ni datos bancarios.
2. Para [PayPal Sandbox](https://developer.paypal.com/api/rest/sandbox/) usar credenciales de una aplicación de pruebas en `PAYPAL_SANDBOX_CLIENT_ID` y `PAYPAL_SANDBOX_SECRET`. Utilizar una cuenta compradora de pruebas distinta de la comercial. Autorizar en Sandbox y confirmar el resultado al regresar al sitio.
3. Cada operación simula un pago único. Las órdenes pendientes caducan al intentar resolverlas después de 30 minutos. Solo el servidor puede confirmar una captura y verifica el pedido, importe y divisa. Ningún método de prueba concede acceso real o suma ingresos.

Para operar con dinero real se requiere otra entrega. Incorporar notificaciones verificadas, conciliación, altas y bajas, reembolsos, renovaciones, fiscalidad y liquidaciones. No introducir claves de producción en variables de Sandbox.

## Verificación local

Con PostgreSQL local y el backend ya compilado, ejecutar `node backend/scripts/check-commerce.cjs`. El ensayo crea un esquema temporal aislado, simula los proveedores y elimina solo ese esquema al terminar. Incluye denegación al administrador editorial, precios alterados, estados de pedidos, regalos, eventos y recuperación de cuenta.

# Integraciones externas: preparacion de pruebas

Estado: investigacion y configuracion requerida. No hay login de Google ni checkout implementados; los botones existentes no deben interpretarse como integraciones activas.

## Google

- Crear cliente OAuth web en Google Cloud y configurar pantalla de consentimiento y URL de retorno.
- Configurar `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y URL publica del frontend exclusivamente en entorno de servidor.
- Implementar autorizacion con state y PKCE, validar firma, emisor, audiencia, expiracion y nonce del ID token usando una biblioteca mantenida.
- Agregar una identidad externa con identificador estable `sub` de Google y regla explicita de vinculacion de cuentas. No vincular automaticamente solo por coincidencia de correo sin verificar propiedad.
- Probar registro, login, cancelacion, expiracion, suplantacion y colisiones con una cuenta de prueba.
- Referencia: https://developers.google.com/identity/openid-connect/openid-connect

## Pagos: propuesta Stripe en sandbox

- Confirmar proveedor, pais de la cuenta, moneda, precios y condiciones comerciales antes de configurar productos.
- Crear claves y productos de prueba; almacenar `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` y los IDs de precios en variables de servidor.
- Implementar Checkout y un webhook que verifique firma usando el cuerpo original, registre el identificador de cada evento para idempotencia y actualice transaccionalmente las suscripciones y permisos.
- Manejar pagos asincronos, fallo, renovacion, cancelacion y reembolsos; nunca otorgar acceso por volver a la pagina de exito.
- Probar con sandbox y Stripe CLI; no usar ni aceptar claves reales en el entorno de prueba.
- Referencia: https://docs.stripe.com/payments/existing-customers?platform=web&ui=stripe-hosted

La matriz de roles actual otorga `member` manualmente y no comprueba el ciclo de vida de una suscripcion. Debe corregirse antes de conectar cobros reales.

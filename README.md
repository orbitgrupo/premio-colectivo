# Premio Colectivo

App web con servidor Node.js: premio repartido entre participantes, multi-dispositivo, retiros PayPal.

## Inicio local

```bash
npm install
npm start
```

Abre **http://localhost:3000**

| Página | URL |
|--------|-----|
| Participar | `/participante.html` |
| Admin | `/admin.html` (PIN: `admin123` o variable `ADMIN_PIN`) |

## PayPal (opcional)

1. Copia `.env.example` → `.env`
2. Credenciales en [developer.paypal.com](https://developer.paypal.com/dashboard/)
3. Activa **Payouts** en tu app
4. Reinicia el servidor

Sin PayPal, los retiros funcionan en **modo demo** (el admin los marca como pagados).

## Desplegar en internet

Guía completa: **[DEPLOY.md](DEPLOY.md)**

Resumen Render.com:

1. Sube el proyecto a GitHub
2. Render → New Blueprint → conecta el repo (`render.yaml` incluido)
3. Añade `PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET` en Environment
4. Copia la URL pública y el `ADMIN_PIN` generado

## Flujo de retiros

1. Usuario participa → solicita retiro en perfil (mín. $5)
2. Admin → **Retiros pendientes** → **Procesar retiros PayPal**
3. Con PayPal configurado: envío real (sandbox o live)
4. Sin PayPal: modo demo

## Reparto

```
parte = premio total ÷ número de participantes
```

## Estructura

```
server/
  index.js      API REST
  paypal.js     Integración PayPal Payouts
  store.js      Persistencia JSON
  data/         store.json
js/api.js       Cliente frontend
render.yaml     Despliegue Render
DEPLOY.md       Guía despliegue + PayPal
```

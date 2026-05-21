# Desplegar Premio Colectivo en internet

## Opción A — Render.com (recomendada)

### 1. Subir el código a GitHub

Crea un repositorio y sube esta carpeta.

### 2. Crear servicio en Render

1. Entra en [render.com](https://render.com) → **New** → **Blueprint**.
2. Conecta tu repositorio.
3. Render leerá `render.yaml` y creará el servicio web.
4. En **Environment** añade (opcional):
   - `PAYPAL_CLIENT_ID`
   - `PAYPAL_CLIENT_SECRET`
   - `PAYPAL_MODE` = `sandbox` o `live`
5. `ADMIN_PIN` se genera solo; cópialo desde el panel de Render.

### 3. URL pública

Tras el despliegue tendrás algo como:

`https://premio-colectivo-xxxx.onrender.com`

Comparte:

- Participantes: `https://TU-URL/participante.html`
- Admin: `https://TU-URL/admin.html`

### Datos en plan free

Sin disco persistente (no disponible en el blueprint gratuito), los participantes y el evento **se reinician** cuando Render redespliega o reinicia el servicio. Para producción estable conviene un plan de pago con disco o una base de datos externa.

---

## Opción B — Railway

1. [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**.
2. Variables de entorno (igual que `.env.example`).
3. **Settings** → generar dominio público.
4. Añade volumen persistente apuntando a `/server/data` si está disponible en tu plan.

---

## PayPal (pagos reales)

### 1. Cuenta desarrollador

1. [developer.paypal.com](https://developer.paypal.com/dashboard/)
2. **Apps & Credentials** → Create App.
3. Activa la capacidad **Payouts**.

### 2. Variables en el servidor

```
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=sandbox
```

Para producción cambia `PAYPAL_MODE=live` y usa credenciales Live.

### 3. Cuentas de prueba (sandbox)

En el dashboard → **Testing Tools** → **Sandbox accounts** crea una cuenta Business (emisor) y Personal (receptor).

### 4. Flujo en la app

1. Usuario participa y solicita retiro (mínimo $5).
2. Admin → **Retiros pendientes** → **Procesar pagos PayPal**.
3. Si PayPal está configurado, se envía un lote Payouts; si no, modo demo.

**Nota:** PayPal puede rechazar montos muy pequeños o divisas no soportadas. Prueba primero en sandbox.

---

## Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `PORT` | No | Lo asigna el hosting |
| `ADMIN_PIN` | Recomendada | PIN del panel admin |
| `PAYPAL_CLIENT_ID` | Para pagos | ID de la app PayPal |
| `PAYPAL_CLIENT_SECRET` | Para pagos | Secret de la app |
| `PAYPAL_MODE` | No | `sandbox` (default) o `live` |

---

## Local con PayPal

```bash
cp .env.example .env
# Edita .env con tus credenciales sandbox
npm install
npm start
```

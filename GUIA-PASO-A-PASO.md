# Guía paso a paso — GitHub + Render

Sigue estos pasos en orden. Tu proyecto ya tiene Git inicializado en tu PC.

---

## Parte 1 — Cuenta de GitHub (si no tienes)

1. Entra en **https://github.com** y crea cuenta (gratis).
2. Verifica tu email si te lo piden.

---

## Parte 2 — Crear el repositorio en GitHub

1. Inicia sesión en GitHub.
2. Arriba a la derecha: **+** → **New repository**.
3. Configura:
   - **Repository name:** `premio-colectivo` (o el nombre que quieras)
   - **Description:** opcional
   - **Public** o **Private** (ambos funcionan con Render)
   - **NO** marques "Add a README" ni ".gitignore" (ya los tienes en el proyecto)
4. Clic en **Create repository**.
5. GitHub te mostrará comandos. **Copia la URL** del repo, algo como:
   ```
   https://github.com/TU-USUARIO/premio-colectivo.git
   ```

---

## Parte 3 — Subir el código desde tu PC

Abre **PowerShell** o **Terminal** en Cursor y ejecuta (cambia `TU-USUARIO` y el nombre del repo):

```powershell
cd "c:\Users\the-l\OneDrive\Escritorio\App web un boton"

git branch -M main

git remote add origin https://github.com/TU-USUARIO/premio-colectivo.git

git push -u origin main
```

### Si te pide usuario y contraseña

GitHub **ya no acepta contraseña normal**. Opciones:

**A) Iniciar sesión en el navegador (recomendado)**  
Al hacer `git push`, Windows puede abrir una ventana para iniciar sesión en GitHub. Acepta.

**B) Token personal**  
1. GitHub → foto perfil → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**  
2. **Generate new token** → marca `repo` → copia el token  
3. En `git push`, usuario = tu usuario GitHub, contraseña = el token

Cuando termine, refresca la página del repo en GitHub: debes ver todos los archivos.

---

## Parte 4 — Desplegar en Render

1. Entra en **https://render.com** → **Get Started** (puedes registrarte con tu cuenta de GitHub).
2. **New +** → **Blueprint**.
3. Conecta GitHub si te lo pide (**Configure account** → autoriza Render).
4. Busca el repositorio `premio-colectivo` → **Connect**.
5. Render detectará `render.yaml` → **Apply**.
6. Espera 5–10 minutos (estado **Live** en verde).

### Copiar tu URL pública

En el dashboard del servicio verás algo como:

```
https://premio-colectivo-xxxx.onrender.com
```

Prueba en el navegador:

- `https://TU-URL.onrender.com/participante.html`
- `https://TU-URL.onrender.com/admin.html`

---

## Parte 5 — PIN de administración

1. En Render → tu servicio → **Environment**.
2. Busca la variable **`ADMIN_PIN`** (Render la generó automáticamente).
3. Clic en el ojo para **ver el valor** y cópialo.
4. Entra en `https://TU-URL/admin.html` y usa ese PIN (no uses `admin123` en producción).

Opcional: cambia `ADMIN_PIN` por uno que elijas tú → **Save Changes** → el servicio se reiniciará.

---

## Parte 6 — PayPal (opcional, después)

1. [developer.paypal.com](https://developer.paypal.com/dashboard/) → crear app → activar **Payouts**.
2. En Render → **Environment** → añade:

| Key | Value |
|-----|--------|
| `PAYPAL_CLIENT_ID` | tu client id |
| `PAYPAL_CLIENT_SECRET` | tu secret |
| `PAYPAL_MODE` | `sandbox` |

3. **Save Changes** y espera el reinicio.

---

## Parte 7 — Probar con el móvil

1. En el PC, admin → **Iniciar evento nuevo** ($100, 60 min).
2. En el móvil (misma WiFi o datos), abre la misma URL de Render.
3. Participa desde ambos: el contador de participantes debe subir en los dos.

---

## Problemas frecuentes

| Problema | Solución |
|----------|----------|
| `git push` falla | Revisa URL del remote, token o login GitHub |
| Render build falla | Revisa logs en Render → **Logs** |
| "Sin servidor" en la web | Abre la URL de Render, no el archivo HTML local |
| App se reinicia y pierde datos | Normal en plan free sin disco; usa plan de pago + volumen o base de datos si lo necesitas |

---

## Actualizar la app después

Cada vez que cambies código en tu PC:

```powershell
cd "c:\Users\the-l\OneDrive\Escritorio\App web un boton"
git add .
git commit -m "Descripción del cambio"
git push
```

Render desplegará automáticamente la nueva versión.

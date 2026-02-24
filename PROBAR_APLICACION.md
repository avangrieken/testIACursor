# Cómo probar la aplicación

## Estado actual

- **Frontend (Marko.js)** está preparado para ejecutarse y ya se ha arrancado en **http://localhost:3001**.
- **Backend (Clojure)** requiere **Leiningen** (`lein`). Si no lo tienes instalado, ver más abajo.

---

## 1. Probar solo el frontend (sin API)

Con el frontend en marcha:

1. Abre en el navegador: **http://localhost:3001**
2. Deberías ver la página de inicio con el título "The Accordion Digital Muse" y el visualizador de fuelle.
3. Puedes visitar:
   - **http://localhost:3001/login** — formulario de login (fallará al enviar si el backend no está corriendo).
   - **http://localhost:3001/register** — formulario de registro (igual).
   - **http://localhost:3001/parranda/1** — detalle de parranda (mostrará datos vacíos si la API no responde).

Para volver a arrancar el frontend en otra terminal:

```powershell
cd frontend
npm run dev
```

O, desde la raíz del proyecto:

```powershell
cd c:\Users\AVM1\Desktop\app_juglares_vallenatos\frontend
.\run-dev.ps1
```

---

## 2. Probar con backend (API Clojure)

Necesitas **Leiningen** para ejecutar el backend.

### Instalar Leiningen en Windows

1. Descarga el script: https://raw.githubusercontent.com/technomancy/leiningen/stable/bin/lein.bat  
2. Guárdalo como `lein.bat` en una carpeta que esté en tu PATH (por ejemplo `C:\Windows` o una carpeta de herramientas).
3. Abre una **nueva** terminal y ejecuta:
   ```powershell
   lein version
   ```
4. La primera vez descargará dependencias (puede tardar unos minutos).

### Arrancar backend y frontend

**Terminal 1 – Backend:**

```powershell
cd c:\Users\AVM1\Desktop\app_juglares_vallenatos\backend
lein with-profile dev run
```

Espera a ver que el servidor esté en marcha (por ejemplo en el puerto 3000). En este perfil se usa **memoria** (no hace falta VoltDB).

**Terminal 2 – Frontend:**

```powershell
cd c:\Users\AVM1\Desktop\app_juglares_vallenatos\frontend
npm run dev
```

### Flujo de prueba con backend

1. **http://localhost:3001** — Inicio y visualizador de fuelle.
2. **http://localhost:3001/register** — Regístrate (nombre, email, contraseña). Deberías ser redirigido a login.
3. **http://localhost:3001/login** — Inicia sesión. Tras el login se guarda el token y te lleva al inicio.
4. Con el token guardado puedes crear parrandas y añadir anécdotas vía API (por ejemplo con Postman o curl a `http://localhost:3000/api/...`).
5. **http://localhost:3001/parranda/1** — Ver detalle de la parranda con id 1 (si existe en la API).

---

## 3. Probar la API con curl (con backend en marcha)

```powershell
# Registro
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"nombre\":\"Test\",\"email\":\"test@test.com\",\"password\":\"secret123\"}"

# Login (guarda el "token" de la respuesta)
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"test@test.com\",\"password\":\"secret123\"}"

# Crear parranda (sustituye TOKEN por el token recibido)
curl -X POST http://localhost:3000/api/parrandas -H "Content-Type: application/json" -H "Authorization: Bearer TOKEN" -d "{\"titulo\":\"Mi parranda\",\"descripcion\":\"Primera lista\"}"
```

---

## Resumen

| Qué probar        | URL / comando |
|-------------------|----------------|
| Frontend solo     | http://localhost:3001 |
| Login             | http://localhost:3001/login |
| Registro          | http://localhost:3001/register |
| Parranda detalle  | http://localhost:3001/parranda/1 |
| Backend (con lein)| `lein with-profile dev run` en `backend/` |

Si **Leiningen no está instalado**, de momento solo puedes probar el frontend en http://localhost:3001 (páginas e interfaz; login/registro fallarán al enviar porque la API no estará disponible).

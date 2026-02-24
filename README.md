# The Accordion Digital Muse

Plataforma para preservar el legado de juglares y parrandas vallenatas: CRUD de contenido, parrandas narrativas con anécdotas, comentarios y reacciones, y un visualizador de fuelle en tiempo real.

## Stack

- **Backend:** Clojure + Luminus (Reitit, Ring), API REST
- **Base de datos:** VoltDB (esquema en `database/voltdb-schema.sql`)
- **Frontend:** Marko.js, identidad visual cálida (naranja/amarillo, Luckiest Guy, Bungee)

## Estructura rápida

| Ruta | Descripción |
|------|-------------|
| `database/voltdb-schema.sql` | Esquema SQL VoltDB (usuarios, juglares, composiciones, parrandas, parranda_items, comentarios, reacciones) |
| `backend/` | API Clojure Luminus |
| `backend/src/clj/accordion_muse/routes/parrandas.clj` | **Endpoint clave:** POST `/api/parrandas/:parranda-id/items` para registrar anécdota |
| `frontend/components/visualizador-fuelle/` | Componente Marko.js: audio + bajos → scaleX en div fuelle |
| `docs/ARQUITECTURA_Y_ESTRUCTURA.md` | Arquitectura y estructura de carpetas |
| `prompts/` | Prompts de usuario e IA |

## Autenticación (registro y login)

- **POST /api/auth/register** — Body: `{ "nombre", "email", "password" }`. Crea usuario y devuelve `{ id, email, nombre }`.
- **POST /api/auth/login** — Body: `{ "email", "password" }`. Devuelve `{ "token": "<JWT>", "user": { id, email, nombre } }`.
- Las rutas que requieren autenticación (parrandas, anécdotas, comentarios) usan el header **Authorization: Bearer &lt;token&gt;**.
- En el frontend, el token se guarda en `localStorage` tras el login.

## Endpoint para registrar anécdota

```http
POST /api/parrandas/:parranda-id/items
Content-Type: application/json
Authorization: Bearer <token>

{
  "composicion_id": 1,
  "orden": 1,
  "anecdota": "Esta canción la tocaron en la parranda de..."
}
```

Respuesta: `201 Created` con el ítem creado (id, parranda_id, composicion_id, orden, anecdota).

## Cómo ejecutar

### Backend (Clojure)

```bash
cd backend
lein run
```

API en `http://localhost:3000`. Variables de entorno opcionales: `PORT`, `HOST`, `VOLTDB_HOSTS`, `VOLTDB_ENABLED`, `JWT_SECRET`.

**Modo sin VoltDB:** Con `VOLTDB_ENABLED=false` o usando el perfil dev (config en `env/dev/resources/config.edn`), la API usa almacenamiento en memoria y funciona sin base de datos. Si no tienes VoltDB, puedes poner `voltdb-enabled false` en esa config y ejecutar con `lein with-profile dev run`.

### Base de datos (VoltDB)

1. Cargar el esquema: `database/voltdb-schema.sql`.
2. Cargar los procedimientos: `database/voltdb-procedures.sql`.
3. Sin VoltDB, la app arranca en memoria (ver arriba).

### Frontend (Marko.js)

```bash
cd frontend
npm install
npm run dev
```

Frontend en `http://localhost:3001`. Variable de entorno `API_BASE` (por defecto `http://localhost:3000`) para la URL del backend.

**Páginas:** `/` (inicio + visualizador), `/login`, `/register`, `/parranda/:id` (detalle de parranda con ítems y anécdotas). El visualizador de fuelle usa un `<audio>`; para probar con bajos, usar una pista con bajo marcado o un archivo en `public/demo.mp3`.

## Identidad visual

- **Paleta:** Naranja `#FF8C00`, Amarillo `#FFD700`
- **Tipografía:** Luckiest Guy, Bungee (Google Fonts)
- **Iconografía:** SVG Sombrero Vueltiao en `frontend/public/img/icons/`

## Licencia

EPL-2.0 o GPL-2.0 con Classpath-exception-2.0.

# Prompts de la IA — The Accordion Digital Muse

Este archivo recopila los **prompts o instrucciones que la IA ha seguido** (resumen de criterios y decisiones) durante el diseño y desarrollo de la aplicación.

---

## Criterios de diseño asumidos por la IA

1. **Arquitectura**
   - Backend en Clojure con Luminus (Reitit, Ring, middleware de JSON y CORS).
   - Base de datos: esquema VoltDB con tablas `usuarios`, `juglares`, `composiciones`, `parrandas`, `parranda_items`, `comentarios`, `reacciones`.
   - Frontend en Marko.js con servidor Express para desarrollo; consumo de la API REST del backend.

2. **CRUD**
   - Juglares y composiciones: rutas REST estándar (GET list, GET by id, POST, PUT, DELETE).
   - Parrandas: creación por usuario autenticado; ítems de parranda con `composicion_id`, `orden`, `anecdota` (texto largo).

3. **Endpoint clave “registrar anécdota”**
   - **POST** `/api/parrandas/:parranda-id/items` con body `{ "composicion_id": number, "orden": number, "anecdota": string }`.
   - Protegido por middleware de autenticación (registro previo obligatorio).
   - Respuesta 201 con el ítem creado.

4. **Autenticación**
   - Middleware (Buddy) para rutas que requieren usuario registrado: creación de parrandas, ítems (anécdotas), comentarios y reacciones.
   - Respuesta 401 con mensaje claro si no hay autenticación.

5. **Visualizador de fuelle (Marko.js)**
   - Componente que recibe `audioUrl`, reproduce audio y usa Web Audio API (`AnalyserNode`, `getByteFrequencyData`).
   - Promedio de los primeros bins (bajos) para derivar un factor de escala.
   - Aplicar `transform: scaleX(...)` a un `div` con textura de fuelle (rayas naranja/amarillo) para simular el movimiento del acordeón.
   - Limpieza en `pause`/`ended` (cancelAnimationFrame, scaleX = 1).

6. **Identidad visual**
   - Paleta: Naranja #FF8C00, Amarillo #FFD700, fondos cálidos.
   - Tipografía: Google Fonts 'Luckiest Guy' y 'Bungee'.
   - Iconografía: SVG inspirado en Sombrero Vueltiao (formas y bandas decorativas).

7. **Entregables**
   - Esquema SQL VoltDB en `database/voltdb-schema.sql`.
   - Estructura de carpetas documentada en `docs/ARQUITECTURA_Y_ESTRUCTURA.md`.
   - Componente Marko.js en `frontend/components/visualizador-fuelle/`.
   - Endpoint Clojure en `backend/src/clj/accordion_muse/routes/parrandas.clj` (POST ítems con anécdota).
   - Prompts usuario e IA en `prompts/prompts-usuario.md` y `prompts/prompts-ia.md`.

---

*Documento generado para cumplir con el entregable de "copiar todos los prompts utilizados tanto de la IA como del usuario en archivos separados sobre la aplicación".*

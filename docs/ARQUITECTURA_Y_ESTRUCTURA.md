# The Accordion Digital Muse — Arquitectura y Estructura

## Estructura de Carpetas del Proyecto

```
app_juglares_vallenatos/
├── database/
│   └── voltdb-schema.sql          # Esquema SQL para VoltDB
├── backend/                       # API REST — Clojure + Luminus
│   ├── project.clj
│   ├── deps.edn                   # Alternativa Clojure CLI
│   ├── env/
│   │   ├── dev/
│   │   │   ├── clj/.../env.clj
│   │   │   └── resources/config.edn
│   │   ├── prod/
│   │   └── test/
│   ├── resources/
│   │   ├── migrations/            # Migraciones (si se usan)
│   │   └── sql/queries.sql
│   └── src/clj/accordion_muse/
│       ├── config.clj
│       ├── core.clj
│       ├── handler.clj
│       ├── middleware.clj
│       ├── middleware/
│       │   └── auth.clj          # Autenticación (comentarios/reacciones)
│       ├── db/
│       │   └── core.clj          # Conexión VoltDB / queries
│       └── routes/
│           ├── home.clj
│           ├── juglares.clj      # CRUD juglares
│           ├── composiciones.clj # CRUD canciones
│           ├── parrandas.clj     # Parrandas y anécdotas
│           └── comentarios.clj   # Comentarios y reacciones
├── frontend/                      # Marko.js — renderización rápida
│   ├── package.json
│   ├── marko.json
│   ├── public/
│   │   ├── css/
│   │   │   └── theme.css         # Paleta cálida, tipografía festivalera
│   │   └── img/
│   │       └── icons/            # SVG Sombrero Vueltiao, etc.
│   ├── components/
│   │   ├── visualizador-fuelle/  # Componente reto: audio + scaleX
│   │   │   ├── index.marko
│   │   │   ├── style.css
│   │   │   └── component.js
│   │   ├── layout/
│   │   ├── juglar-card/
│   │   └── parranda-player/
│   ├── pages/
│   │   ├── index.marko
│   │   └── parranda.marko
│   └── server.js                 # Servidor Marko (dev) que consume API
├── docs/
│   ├── ARQUITECTURA_Y_ESTRUCTURA.md
│   └── ...
├── docs/
│   └── ARQUITECTURA_Y_ESTRUCTURA.md
└── prompts/                       # Prompts usuario e IA (entregable)
    ├── prompts-usuario.md
    └── prompts-ia.md
```

## Stack y Responsabilidades

| Capa        | Tecnología | Responsabilidad                                      |
|-------------|------------|------------------------------------------------------|
| API         | Clojure/Luminus | REST CRUD juglares, composiciones, parrandas, anécdotas, comentarios, reacciones |
| Base de datos | VoltDB   | Persistencia transaccional, alta concurrencia        |
| Frontend    | Marko.js  | UI dinámica, visualizador de fuelle, identidad visual |
| Auth        | Middleware (Buddy) | Registro obligatorio para comentarios/reacciones   |

## Flujo de Datos

1. **Contenido**: CRUD juglares y composiciones vía API.
2. **Parrandas**: Usuario autenticado crea parranda, añade ítems (composición + anécdota).
3. **Social**: Comentarios y reacciones sobre composiciones/parrandas, protegidos por auth.
4. **UI**: Visualizador de fuelle reacciona a frecuencias de bajos (scaleX en CSS).

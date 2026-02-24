-- =============================================================================
-- The Accordion Digital Muse - Esquema VoltDB
-- Preservación del legado de juglares y parrandas vallenatas
-- =============================================================================

-- Usuarios (registro obligatorio para comentarios/reacciones)
CREATE TABLE usuarios (
  id BIGINT NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  nombre VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);

CREATE INDEX idx_usuarios_email ON usuarios (email);

-- Juglares (intérpretes/compositores vallenatos)
CREATE TABLE juglares (
  id BIGINT NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  apodo VARCHAR(255),
  biografia VARCHAR(4096),
  fecha_nacimiento DATE,
  fecha_fallecimiento DATE,
  imagen_url VARCHAR(512),
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);

CREATE INDEX idx_juglares_nombre ON juglares (nombre);

-- Composiciones (canciones)
CREATE TABLE composiciones (
  id BIGINT NOT NULL,
  juglar_id BIGINT NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  letra TEXT,
  duracion_segundos INTEGER,
  ano_estimado INTEGER,
  audio_url VARCHAR(512),
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_composicion_juglar FOREIGN KEY (juglar_id) REFERENCES juglares (id)
);

CREATE INDEX idx_composiciones_juglar ON composiciones (juglar_id);
CREATE INDEX idx_composiciones_titulo ON composiciones (titulo);

-- Parrandas (listas de reproducción narrativas)
CREATE TABLE parrandas (
  id BIGINT NOT NULL,
  usuario_id BIGINT NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  descripcion VARCHAR(1024),
  es_publica TINYINT DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_parranda_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
);

CREATE INDEX idx_parrandas_usuario ON parrandas (usuario_id);

-- Items de parranda: cada canción en la lista con su anécdota/historia
CREATE TABLE parranda_items (
  id BIGINT NOT NULL,
  parranda_id BIGINT NOT NULL,
  composicion_id BIGINT NOT NULL,
  orden INTEGER NOT NULL,
  anecdota TEXT NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_item_parranda FOREIGN KEY (parranda_id) REFERENCES parrandas (id) ON DELETE CASCADE,
  CONSTRAINT fk_item_composicion FOREIGN KEY (composicion_id) REFERENCES composiciones (id),
  UNIQUE (parranda_id, orden)
);

CREATE INDEX idx_parranda_items_parranda ON parranda_items (parranda_id);

-- Comentarios (en composiciones o parrandas)
CREATE TABLE comentarios (
  id BIGINT NOT NULL,
  usuario_id BIGINT NOT NULL,
  entidad_tipo VARCHAR(32) NOT NULL,  -- 'composicion' | 'parranda'
  entidad_id BIGINT NOT NULL,
  contenido VARCHAR(2048) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_comentario_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
);

CREATE INDEX idx_comentarios_entidad ON comentarios (entidad_tipo, entidad_id);
CREATE INDEX idx_comentarios_usuario ON comentarios (usuario_id);

-- Reacciones (tipo Facebook: like, love, etc.)
CREATE TABLE reacciones (
  id BIGINT NOT NULL,
  usuario_id BIGINT NOT NULL,
  entidad_tipo VARCHAR(32) NOT NULL,
  entidad_id BIGINT NOT NULL,
  tipo VARCHAR(32) NOT NULL,  -- 'like' | 'love' | 'wow' | etc.
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_reaccion_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  UNIQUE (usuario_id, entidad_tipo, entidad_id)
);

CREATE INDEX idx_reacciones_entidad ON reacciones (entidad_tipo, entidad_id);

-- Secuencias/contadores para IDs (VoltDB usa procedimientos para esto en producción)
-- En desarrollo se pueden generar en aplicación con UUID o snowflake

-- Procedimientos almacenados VoltDB para The Accordion Digital Muse
-- Cargar después del esquema (voltdb-schema.sql). Los ? son parámetros en orden.

-- Usuarios
CREATE PROCEDURE InsertUsuario PARTITION ON TABLE usuarios COLUMN id PARAMETER 0 AS
  INSERT INTO usuarios (id, email, nombre, password_hash) VALUES (?, ?, ?, ?);

CREATE PROCEDURE GetUsuarioByEmail AS
  SELECT id, email, nombre, password_hash, creado_en FROM usuarios WHERE email = ?;

CREATE PROCEDURE GetUsuarioById PARTITION ON TABLE usuarios COLUMN id PARAMETER 0 AS
  SELECT id, email, nombre, creado_en FROM usuarios WHERE id = ?;

-- Juglares
CREATE PROCEDURE InsertJuglar PARTITION ON TABLE juglares COLUMN id PARAMETER 0 AS
  INSERT INTO juglares (id, nombre, apodo, biografia, fecha_nacimiento, fecha_fallecimiento, imagen_url)
  VALUES (?, ?, ?, ?, ?, ?, ?);

CREATE PROCEDURE GetJuglar PARTITION ON TABLE juglares COLUMN id PARAMETER 0 AS
  SELECT * FROM juglares WHERE id = ?;

CREATE PROCEDURE ListJuglares AS
  SELECT * FROM juglares ORDER BY nombre;

CREATE PROCEDURE UpdateJuglar PARTITION ON TABLE juglares COLUMN id PARAMETER 0 AS
  UPDATE juglares SET nombre=?, apodo=?, biografia=?, fecha_nacimiento=?, fecha_fallecimiento=?, imagen_url=?, actualizado_en=CURRENT_TIMESTAMP WHERE id=?;

CREATE PROCEDURE DeleteJuglar PARTITION ON TABLE juglares COLUMN id PARAMETER 0 AS
  DELETE FROM juglares WHERE id = ?;

-- Composiciones
CREATE PROCEDURE InsertComposicion PARTITION ON TABLE composiciones COLUMN id PARAMETER 0 AS
  INSERT INTO composiciones (id, juglar_id, titulo, letra, duracion_segundos, ano_estimado, audio_url)
  VALUES (?, ?, ?, ?, ?, ?, ?);

CREATE PROCEDURE GetComposicion PARTITION ON TABLE composiciones COLUMN id PARAMETER 0 AS
  SELECT * FROM composiciones WHERE id = ?;

CREATE PROCEDURE ListComposicionesByJuglar AS
  SELECT * FROM composiciones WHERE juglar_id = ? ORDER BY titulo;

CREATE PROCEDURE ListComposiciones AS
  SELECT * FROM composiciones ORDER BY titulo;

CREATE PROCEDURE UpdateComposicion PARTITION ON TABLE composiciones COLUMN id PARAMETER 0 AS
  UPDATE composiciones SET juglar_id=?, titulo=?, letra=?, duracion_segundos=?, ano_estimado=?, audio_url=?, actualizado_en=CURRENT_TIMESTAMP WHERE id=?;

CREATE PROCEDURE DeleteComposicion PARTITION ON TABLE composiciones COLUMN id PARAMETER 0 AS
  DELETE FROM composiciones WHERE id = ?;

-- Parrandas
CREATE PROCEDURE InsertParranda PARTITION ON TABLE parrandas COLUMN id PARAMETER 0 AS
  INSERT INTO parrandas (id, usuario_id, titulo, descripcion, es_publica) VALUES (?, ?, ?, ?, ?);

CREATE PROCEDURE GetParranda PARTITION ON TABLE parrandas COLUMN id PARAMETER 0 AS
  SELECT * FROM parrandas WHERE id = ?;

CREATE PROCEDURE ListParrandasByUsuario AS
  SELECT * FROM parrandas WHERE usuario_id = ? ORDER BY actualizado_en DESC;

CREATE PROCEDURE DeleteParranda PARTITION ON TABLE parrandas COLUMN id PARAMETER 0 AS
  DELETE FROM parrandas WHERE id = ?;

-- Parranda items (anécdotas)
CREATE PROCEDURE InsertParrandaItem PARTITION ON TABLE parranda_items COLUMN parranda_id PARAMETER 0 AS
  INSERT INTO parranda_items (id, parranda_id, composicion_id, orden, anecdota) VALUES (?, ?, ?, ?, ?);

CREATE PROCEDURE GetParrandaItems AS
  SELECT pi.*, c.titulo AS composicion_titulo, c.audio_url
  FROM parranda_items pi
  JOIN composiciones c ON c.id = pi.composicion_id
  WHERE pi.parranda_id = ?
  ORDER BY pi.orden;

CREATE PROCEDURE UpdateParrandaItem PARTITION ON TABLE parranda_items COLUMN id PARAMETER 0 AS
  UPDATE parranda_items SET composicion_id=?, orden=?, anecdota=? WHERE id=?;

CREATE PROCEDURE DeleteParrandaItem PARTITION ON TABLE parranda_items COLUMN id PARAMETER 0 AS
  DELETE FROM parranda_items WHERE id = ?;

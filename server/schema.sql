-- Estructura de la base de datos de Bumper Quest.
-- Cada fila es un jugador. "progress" guarda todo su avance como texto (JSON).
-- Para una base que ya existía sin la columna "progress", se agregó con:
-- ALTER TABLE players ADD COLUMN progress TEXT;

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  telegram_id TEXT UNIQUE,
  gems INTEGER NOT NULL DEFAULT 10,
  gold INTEGER NOT NULL DEFAULT 120,
  wood INTEGER NOT NULL DEFAULT 30,
  iron INTEGER NOT NULL DEFAULT 25,
  wheat INTEGER NOT NULL DEFAULT 15,
  is_vip INTEGER NOT NULL DEFAULT 0,
  vip_until INTEGER,
  progress TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

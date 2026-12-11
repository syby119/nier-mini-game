CREATE TABLE player_saves (
  id TEXT PRIMARY KEY NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  stats_json TEXT CHECK (stats_json IS NULL OR json_valid(stats_json)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX player_saves_ranking ON player_saves (score DESC, id) WHERE enabled = 1;
CREATE INDEX player_saves_donors ON player_saves (id, name) WHERE enabled = 0;

-- The source credential acknowledges a transfer even after a zero-score save is erased.
-- Only a positive-score donation receives a separate, server-side support ID.
CREATE TABLE save_donations (
  source_id TEXT PRIMARY KEY NOT NULL,
  support_id TEXT UNIQUE,
  flight_id TEXT,
  reserved_until INTEGER,
  lost_at INTEGER
);

CREATE INDEX save_donations_available ON save_donations (reserved_until)
  WHERE support_id IS NOT NULL AND lost_at IS NULL;
CREATE INDEX save_donations_flight ON save_donations (flight_id)
  WHERE flight_id IS NOT NULL AND lost_at IS NULL;

DROP INDEX player_saves_ranking;
CREATE INDEX player_saves_ranking ON player_saves (score DESC, id) WHERE score > 0;

CREATE TRIGGER issue_donated_support AFTER INSERT ON save_donations
BEGIN
  UPDATE save_donations SET support_id = lower(hex(randomblob(16)))
    WHERE source_id = NEW.source_id AND EXISTS (
      SELECT 1 FROM player_saves WHERE id = NEW.source_id AND score > 0
    );
  DELETE FROM player_saves WHERE id = NEW.source_id AND enabled = 0 AND score = 0;
END;

CREATE TRIGGER record_save_donation AFTER UPDATE OF enabled ON player_saves
WHEN OLD.enabled = 1 AND NEW.enabled = 0
BEGIN
  INSERT INTO save_donations (source_id) VALUES (NEW.id);
END;

-- The legacy importer can also insert an already donated save.
CREATE TRIGGER import_save_donation AFTER INSERT ON player_saves WHEN NEW.enabled = 0
BEGIN
  INSERT INTO save_donations (source_id) VALUES (NEW.id);
END;

CREATE TRIGGER prevent_retired_save_insert BEFORE INSERT ON player_saves
WHEN EXISTS (SELECT 1 FROM save_donations WHERE source_id = NEW.id OR support_id = NEW.id)
BEGIN
  SELECT RAISE(IGNORE);
END;

INSERT INTO save_donations (source_id) SELECT id FROM player_saves WHERE enabled = 0;

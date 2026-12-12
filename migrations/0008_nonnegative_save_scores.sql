-- Legacy imports write directly to this table. Clamp their score before a donation
-- decides whether to issue a support save or retire a zero-score slot.
DROP TRIGGER import_save_donation;
CREATE TRIGGER import_save_donation AFTER INSERT ON player_saves
WHEN NEW.score < 0 OR NEW.enabled = 0
BEGIN
  UPDATE player_saves SET score = 0 WHERE id = NEW.id AND score < 0;
  INSERT INTO save_donations (source_id) SELECT NEW.id WHERE NEW.enabled = 0;
END;

DROP TRIGGER record_save_donation;
CREATE TRIGGER record_save_donation AFTER UPDATE OF score, enabled ON player_saves
WHEN NEW.score < 0 OR (OLD.enabled = 1 AND NEW.enabled = 0)
BEGIN
  UPDATE player_saves SET score = 0 WHERE id = NEW.id AND score < 0;
  INSERT INTO save_donations (source_id) SELECT NEW.id WHERE OLD.enabled = 1 AND NEW.enabled = 0;
END;

UPDATE player_saves SET score = 0 WHERE score < 0;

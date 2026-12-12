ALTER TABLE save_donations ADD COLUMN zero_score_name TEXT;

-- A donated zero-score slot is erased, but its name can still be ranked.
CREATE TRIGGER keep_donated_zero_score_name BEFORE DELETE ON player_saves
WHEN OLD.enabled = 0 AND OLD.score = 0
BEGIN
  UPDATE save_donations SET zero_score_name = OLD.name
  WHERE source_id = OLD.id AND support_id IS NULL;
END;

DROP INDEX player_saves_ranking;
CREATE INDEX player_saves_ranking ON player_saves (score DESC, id) WHERE score >= 0;
CREATE INDEX save_donations_zero_ranking ON save_donations (source_id) WHERE zero_score_name IS NOT NULL;

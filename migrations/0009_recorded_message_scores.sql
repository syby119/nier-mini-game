-- Both recorded and composed authors are reference entries. Actual runs keep
-- their own scores in player_saves, even if the same name appears here.
ALTER TABLE support_message_catalog DROP COLUMN score;
ALTER TABLE support_message_catalog ADD COLUMN score INTEGER NOT NULL DEFAULT -1 CHECK (score < 0);

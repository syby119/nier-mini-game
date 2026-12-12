-- Composed messages have generated players. The recordings provide no score for their authors.
ALTER TABLE support_message_catalog ADD COLUMN score INTEGER GENERATED ALWAYS AS (
  CASE WHEN source_kind = 'composed' THEN -1 END
) VIRTUAL;

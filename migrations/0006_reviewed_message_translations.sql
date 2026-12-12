-- Signed lines from the finale recording. SYEDAHMEDPS is already present in 0003.
WITH recorded(id, name, content, region, translation) AS (VALUES
  ('finale-honoka', 'Honoka', 'My voice may not reach you. All the same, I’m in your corner.', 'Italy', '也許你聽不見我的聲音。即使如此，我還是站在你這邊。'),
  ('finale-colton', 'Colton', 'It was hard for me as well. In other words, we’ve got this!', '', '我也吃過同樣的苦。換句話說，我們一定能挺過去！'),
  ('finale-roksatlas', 'RoksAtlas', 'Feel like running away?', '', '想逃走了嗎？'),
  ('finale-jan', 'Jan', 'This world is rife with hardship. In the end, suffering makes people grow.', 'Heaven', '這世上充滿苦難。到頭來，苦難會讓人成長。'),
  ('finale-fbb', 'Fbb', 'Do not avert your eyes from difficulties. Why? Because if you won’t do it, who will?', 'The Aerie', '別在困難面前移開目光。為甚麼？因為如果你不去做，還有誰會做呢？'),
  ('finale-bran', 'Bran', 'You’re thinking this is impossible.', '', '你正在想，這根本辦不到吧。')
)
INSERT INTO support_message_catalog (id, name, content, region, language, translation, source_kind, source_ref)
SELECT id, name, content, region, 'en', translation, 'gameplay',
       'video/Final Fantasy Peasant s NIER AUTOMATA playthrough_ Pt.25- End credits _FINALE.mp4'
FROM recorded;

-- These lines have readable text but no legible signature. They translate matching
-- player submissions without introducing anonymous messages into the draw.
CREATE TABLE support_message_translations (
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  language TEXT NOT NULL,
  translation TEXT NOT NULL CHECK (length(trim(translation)) > 0),
  message_key TEXT COLLATE NOCASE GENERATED ALWAYS AS
    (trim(replace(replace(replace(content, '’', ''''), '‘', ''''), '…', '...'))) VIRTUAL UNIQUE
);
INSERT INTO support_message_translations (content, language, translation) VALUES
  ('I like Emil! In other words, I want to help.', 'en', '我喜歡艾米爾！換句話說，我想幫你。'),
  ('It was hard for me as well. But… don’t give up.', 'en', '我也吃過同樣的苦。可是……別放棄。'),
  ('貴方はこのゲームが好きか？だったら、もう一度だ。', 'ja', '你喜歡這款遊戲嗎？那就再試一次吧。'),
  ('It’s amazing if you cleared this alone. But, try to stay cool.', 'en', '能獨自通關就已經很了不起了。不過，先冷靜一下吧。'),
  ('僕はがんばった。いつだって、応援している。', 'ja', '我盡力了。不管甚麼時候，我都會為你加油。'),
  ('一人でここまで来たのはすごいよ。冷静になってみよう。', 'ja', '你一個人能走到這裡，真的很厲害。試著冷靜一下吧。');

-- Compare punctuation variants while keeping the player's original spelling on screen.
ALTER TABLE player_saves ADD COLUMN message_key TEXT COLLATE NOCASE GENERATED ALWAYS AS
  (trim(replace(replace(replace(content, '’', ''''), '‘', ''''), '…', '...'))) VIRTUAL;
CREATE VIEW support_message_dictionary AS
SELECT trim(replace(replace(replace(content, '’', ''''), '‘', ''''), '…', '...')) COLLATE NOCASE AS message_key,
       language, translation, priority, id
FROM (
  SELECT content, language, translation, CASE source_kind WHEN 'gameplay' THEN 0 ELSE 1 END AS priority, id
  FROM support_message_catalog
  UNION ALL
  SELECT content, language, translation, 2, content FROM support_message_translations
);
CREATE INDEX catalog_message_text ON support_message_catalog
  (trim(replace(replace(replace(content, '’', ''''), '‘', ''''), '…', '...')) COLLATE NOCASE);
CREATE INDEX player_message_text ON player_saves (message_key) WHERE content <> '';

CREATE TRIGGER resolve_player_message AFTER UPDATE OF content ON player_saves
BEGIN
  -- A legacy client can replace just the text, leaving the previous translation behind.
  UPDATE player_saves SET content_language = NULL, content_zh = NULL
  WHERE id = NEW.id AND OLD.content <> NEW.content
    AND NEW.content_zh IS OLD.content_zh AND NEW.content_language IS OLD.content_language
    AND (OLD.content_zh IS NOT NULL OR (lower(OLD.content_language) LIKE 'zh%'
         AND (NEW.content NOT GLOB '*[一-鿿]*' OR NEW.content GLOB '*[ぁ-ヿ가-힣]*')));

  UPDATE player_saves SET content_language = wording.language, content_zh = wording.translation
  FROM (SELECT language, translation FROM support_message_dictionary WHERE message_key = NEW.message_key
        ORDER BY priority, id LIMIT 1) AS wording
  WHERE player_saves.id = NEW.id;
END;
CREATE TRIGGER resolve_imported_player_message AFTER INSERT ON player_saves WHEN NEW.content <> ''
BEGIN
  UPDATE player_saves SET content = NEW.content WHERE id = NEW.id;
END;

-- A translation supplied after an import also completes earlier matching saves.
CREATE TRIGGER apply_new_message_translation AFTER INSERT ON support_message_translations
BEGIN
  UPDATE player_saves SET content = content WHERE content <> '' AND message_key = NEW.message_key;
END;
CREATE TRIGGER apply_corrected_message_translation AFTER UPDATE OF language, translation ON support_message_translations
BEGIN
  UPDATE player_saves SET content = content WHERE content <> '' AND message_key = NEW.message_key;
END;

-- Apply the same lookup to existing saves. Older versions stored Chinese free text
-- without a language tag; leave ambiguous foreign text available for review.
UPDATE player_saves SET content = content, content_language = CASE
  WHEN content_language IS NULL AND content_zh IS NULL AND content GLOB '*[一-鿿]*'
    AND content NOT GLOB '*[a-zA-Zぁ-ヿ가-힣]*' THEN 'zh'
  ELSE content_language END
WHERE trim(content) <> '';

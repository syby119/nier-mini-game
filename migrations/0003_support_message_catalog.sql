-- Reference dialogue has its own table so examples never become saves, scores or rescue donors.
CREATE TABLE IF NOT EXISTS support_message_catalog (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  region TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL,
  translation TEXT,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('gameplay', 'composed')),
  source_ref TEXT NOT NULL,
  UNIQUE (name, content, region)
);

-- Composed messages use three original menu fragments and a generated, stable screen name.
-- Chinese menu: video/3.mp4, 01:09–06:23, transcribed in SupportPhrases.ts.
-- Japanese and English: https://github.com/nyorem/NierAutomataTextDump/blob/a6ac1c0b2cc217dad123517e58fd1854cecf7453/data/txtmess/txt_support.tmd.txt
-- IDs below correspond to SUPPORT_WORD_01 (opening), 02 (connector), and 03 (ending).
WITH
  openings(id, zh, ja, en) AS (
    VALUES
    (0, '你現在一定非常地困擾。', '君は今、ものすごく大変だと思う。', 'I bet you''re having a tough time right now.'),
    (1, '射擊是很辛苦。', 'シューティングは辛い。', 'Shooters are tough.'),
    (2, '我也曾走過與你相同的路。', '私も君と同じ道を通りました。', 'I''ve walked the same road as you.'),
    (3, '所以我能感同身受。', '私も辛かった。', 'It was hard for me as well.'),
    (5, '總之，先讓頭腦冷靜下來。', 'とりあえず、落ち着いて。', 'Let''s calm down for a moment.'),
    (6, '還有機會的。', '次もありますよ。', 'There''s always next time!'),
    (7, '眼睛已經疲憊不堪了吧。', '目が疲れるよね～。', 'Your eyes get tired, don''t they?'),
    (8, '還以為沒完沒了呢。', '終わらないかと思った。', 'I thought it would never end.'),
    (10, '我已經做到了。', '私はやり遂げたよ。', 'I saw this through to the end.'),
    (12, '無論多少次都要繼續挑戰。', '何度でも挑戦するんだ。', 'Step up as many times as it takes!'),
    (15, '好的結果都是爭取來的。', '良い結果は勝ち取るものだ。', 'Good results must be earned.'),
    (26, '世上充滿苦難。', 'この世界は苦難で満ちている。', 'This world is rife with hardship.'),
    (27, '彈幕太厚了。', 'シューティングの弾幕は厚い。', 'The bullets rain down without pause.'),
    (31, '不順的時候誰都會有啦。', '必死でやってもうまくいかない時は誰にでもある。', 'It''s sad, but things don''t always work out.'),
    (33, '被逼上困境的確不好受啊。', '追い詰められると辛い気持ちになる。', 'Sometimes you just feel trapped.'),
    (34, '剛才的那下真是可惜了。', 'さっきの戦いは惜しかった。', 'You were so close to winning that last fight.'),
    (36, '我真是盡力了。', '僕はがんばった。', 'I did my best.'),
    (44, '也許、我的聲音並傳達不到。', 'もしかしたら、この声は届かないかもしれない。', 'My voice may not reach you.'),
    (50, '覺悟的多少決定成長的多少。', '覚悟の強さで己の成長が決まる。', 'Your growth hinges on your resolve.'),
    (51, '界限是用來打破的！', '限界は破るためにある！', 'Limits exist to be broken!'),
    (59, '陷入困境啦？', '追い詰められたか？', 'Are you at your wit''s end?'),
    (61, '我不會放棄的。', '私は諦めない。', 'I won''t give up!'),
    (62, '想回家了吧？', 'もう帰りたいよね。', 'You''d love to go home already, wouldn''t you?'),
    (63, '你和我是一樣的。', 'アナタとワタシは同じです。', 'You and I are the same.'),
    (65, '放輕鬆。', '肩の力を抜け。', 'Your shoulders are tense. Relaaaaax.'),
    (69, '我也是遭了大難了。', 'オレも大変な思いをした。', 'I''ve had my share of hardship.'),
    (70, '真能忍耐。', 'よく耐えているな。', 'You''re holding up well.'),
    (72, '你已經很努力了。', 'よく頑張ったよ。', 'You did your best.'),
    (73, '很辛苦吧？', 'しんどいでしょう？', 'You must be exhausted.'),
    (78, '我槍法很糟糕的。', 'シューティングは苦手なんだ。', 'I''m not a strong shooter.'),
    (89, '真是個固執的人。', 'しぶとい奴ですね。', 'You''re tough.'),
    (94, '還早呢，我還能打！', 'まだだ、まだやれる！', 'I''m not done yet!'),
    (95, '挑戰超越界限的彼方。', '限界の更に向こうへ挑め。', 'Push yourself beyond your limits.'),
    (96, '開闢出活路！', '活路を見い出せ！', 'Cut your way through!'),
    (98, '你一定能行的吧？', '貴方ならやれるでしょう？', 'I''m sure *you* can handle this.'),
    (101, '繼續抗爭。', '抗い続けろ。', 'The struggle must continue.'),
    (102, '累啦？', '疲れているの？', 'Are you tired?'),
    (104, '我們都是一樣的。', 'オレもお前も同じだ。', 'We''re not that different, you and I.'),
    (105, '不要逃避困難。', '困難から目を逸らすな。', 'Do not avert your eyes from difficulties.')
  ),
  connectors(id, zh, ja, en) AS (
    VALUES
    (0, '無論如何，', 'いずれにしても、', 'In any case,'),
    (4, '可是，', 'けど、', 'But,'),
    (38, '那樣的話，', 'それじゃあ、', 'In that case,'),
    (39, '所以，', 'それで、', 'So,'),
    (42, '即使如此，', 'それでも、', 'All the same,'),
    (75, '那麼，', 'では、', 'Now then,'),
    (81, '無論怎麼樣，', 'どっちにしても、', 'Either way,'),
    (82, '總之，', 'とにかく、', 'At any rate,'),
    (110, '不管甚麼時候', 'いつだって、', 'One thing is certain:')
  ),
  endings(id, zh, ja, en) AS (
    VALUES
    (1, '冷靜下來，都不是事。', '冷静にやりゃなんとかなるって。', 'it''ll work out if you stay calm.'),
    (3, '為了你所珍視的事物而戰！', '大切なものの為に戦え！', 'fight for what''s important to you!'),
    (6, '我也會加油的！', '僕も頑張る！', 'I''ll give it all I''ve got!'),
    (7, '來一起快樂吧！', '一緒に楽しみましょう！', 'let''s enjoy this!'),
    (8, '你也要加油啦！', '君もがんばってください！', 'you should do your best, too!'),
    (9, '再堅持一下？', 'もう少し続けてみてはいかがでしょう？', 'how about trying to go a little farther?'),
    (11, '不要在這裡半途而廢啊！', 'ここでやめるな！', 'don''t give up here!'),
    (14, '不要放棄呀！', 'あきらめないで！', 'never surrender!'),
    (15, '繼續！', '続けろ！', 'keep going!'),
    (16, '全世界都在為你加油呢。', '世界中のみんなが応援しています。', 'the whole world is rooting for you.'),
    (17, '我們一定能行的！', '必ず成功するでしょう！', 'we''ve got this!'),
    (18, '保持平常心來玩就行了。', '落ち着いてプレイすれば大丈夫。', 'you''ll be fine if you stay calm.'),
    (19, '放輕鬆。', '気楽に行って。', 'stay optimistic.'),
    (20, '去看看真結局吧。', '本当の結末を見に行こうよ。', 'let''s see how this really ends.'),
    (22, '我給你加油哦。', '私は応援している。', 'I''m in your corner.'),
    (24, '我們跟著你呢。', '私達がついている。', 'you''ve got us with you.'),
    (25, '再稍微加油一下！', 'あと少しだけがんばりましょう。', 'keep trying for just a biiiit longer!'),
    (27, '努力就一定會有回報的。', '努力は報われる。', 'effort will be rewarded.'),
    (28, '我想幫助你。', '君を助けたい。', 'I want to help you.'),
    (29, '試著冷靜下來。', '冷静になってみろ。', 'try to stay cool.'),
    (30, '放鬆你的身體。', '力を抜いてみて。', 'try to relax.'),
    (31, '光明就在前方。', 'その先に光がある。', 'there''s light at the end of the tunnel.'),
    (32, '不光只有你。', '君だけじゃないよ。', 'you''re not the only one.'),
    (36, '再來一次。', 'もう一度だ。', 'give it one more go.'),
    (37, '休息下吧。', '一息入れてください。', 'take a breather.'),
    (39, '自信點。你行的。', '自信を持ってね。', 'believe in yourself.'),
    (44, '有志者事竟成！', 'やりゃーできる！', 'you can do it if you try!'),
    (48, '沒問題。', '大丈夫。', 'it''s all right.'),
    (49, '能行的！', 'うまくいくよ！', 'everything will be fine!'),
    (50, '一步一步來。', '少しずつ歩めばいい。', 'take it one step at a time.'),
    (51, '休息一下下吧。', '休憩してもいい。', 'it''s OK to take a break.'),
    (52, '不要勉強。', '無理をするな。', 'don''t push yourself.'),
    (56, '再撐一下！', 'もうひとふんばりだよ！', 'hang on just a bit longer!')
  ),
  recipes(theme, openings, connectors, endings) AS (
    VALUES
    ('hardship_then_hope', '[0,1,8,26,27,31,33,44,69]', '[4,42,81]', '[9,11,14,16,17,22,24,28,31,32,36,39,49,50,56]'),
    ('shared_experience', '[2,3,36,63,69,78,104]', '[0,39,81,82]', '[6,7,8,16,17,20,22,24,28,32,36,50]'),
    ('another_attempt', '[6,10,12,15,34,51,61,70,72,94,95,96,98,101,105]', '[0,39,75,82]', '[3,9,11,15,17,20,22,25,27,36,39,44,49,50,56]'),
    ('rest_and_regroup', '[5,7,33,59,62,65,73,102]', '[0,38,81,82]', '[1,9,18,19,29,30,37,48,50,51,52]'),
    ('confidence', '[6,34,50,51,61,70,72,89,94,98]', '[0,81,110]', '[16,17,22,24,27,31,48,49]')
  ),
  triples(a, b, c) AS (
    SELECT DISTINCT a.value, b.value, c.value
    FROM recipes
    JOIN json_each(recipes.openings) AS a
    JOIN json_each(recipes.connectors) AS b
    JOIN json_each(recipes.endings) AS c
    WHERE NOT (a.value IN (5, 65) AND (b.value = 82 OR c.value IN (1, 18, 29, 30)))
  ),
  numbered AS (
    SELECT a, b, c, row_number() OVER (
      ORDER BY (a * 73819 + b * 19391 + c * 83497 + a * c * 179) % 100003, a, b, c
    ) - 1 AS n FROM triples
  ),
  handles(prefixes, suffixes) AS (
    VALUES (
      '["Amber","Aster","Azure","Briar","Cedar","Cinder","Cloud","Coral","Dawn","Dusk","Echo","Fern","Frost","Hazel","Indigo","Ivory","Jade","Kumo","Lumen","Maple","Mikan","Mist","Moss","Nacre","Night","Olive","Onyx","Opal","Paper","Reed","Sable","Sora","Tide","Umber","Velvet","Wisp"]',
      '["Badger","Bell","Birch","Bloom","Brook","Clover","Comet","Crane","Crow","Finch","Fox","Gecko","Heron","Kite","Koi","Lark","Leaf","Lynx","Moth","Otter","Owl","Petal","Pine","Quill","Rain","Ray","Reed","Robin","Rune","Wren"]'
    )
  ),
  messages AS (
    SELECT n, a, b, c, o.zh || k.zh || e.zh AS zh, o.ja || k.ja || e.ja AS ja,
           o.en || ' ' || k.en || ' ' || e.en AS en,
           json_extract(prefixes, '$[' || ((n * 271 + 197) % 1080 / 30) || ']') ||
           json_extract(suffixes, '$[' || ((n * 271 + 197) % 30) || ']') AS name
    FROM numbered
    JOIN openings o ON o.id = a
    JOIN connectors k ON k.id = b
    JOIN endings e ON e.id = c
    CROSS JOIN handles
    WHERE n < 1080
  )
INSERT INTO support_message_catalog (id, name, content, language, translation, source_kind, source_ref)
SELECT printf('words-%03d-%03d-%03d', a, b, c), name,
       CASE n % 3 WHEN 0 THEN zh WHEN 1 THEN ja ELSE en END,
       CASE n % 3 WHEN 0 THEN 'zh-Hant' WHEN 1 THEN 'ja' ELSE 'en' END,
       CASE WHEN n % 3 <> 0 THEN zh END, 'composed',
       printf('SUPPORT_WORD_01_%03d/02_%03d/03_%03d', a, b, c)
FROM messages
WHERE true
ON CONFLICT(id) DO NOTHING;

-- Complete signed messages visible on the original rescue screens.
INSERT INTO support_message_catalog (id, name, content, region, language, translation, source_kind, source_ref) VALUES
  ('screen-daba', 'daba', 'Sometimes you just feel trapped. In any case, you''ve got us with you.', 'China', 'en', '有時真的會覺得走投無路。無論如何，我們都在你身邊。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-Skylers', 'Skylers', 'Step up as many times as it takes! At least I''m in your corner.', 'USA', 'en', '無論多少次，都再來挑戰吧！至少我會支持你。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-karlo', 'karlo', 'I bet you''re having a tough time right now. But, you''ve got us with you.', 'Croatia', 'en', '你現在一定很辛苦吧。不過，我們會陪著你。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-Lilia', 'Lilia', 'The bullets rain down without pause. Thus, full steam ahead!', 'France', 'en', '子彈像雨一樣下個不停。那就全速前進吧！', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-Nier', 'Nier', 'Having fun? Then give it one more go.', 'Turkey', 'en', '玩得開心嗎？那就再來一次吧。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-Banach', 'Banach', 'I won''t give up! One thing is certain: never surrender!', 'USA', 'en', '我不會放棄！有件事我很肯定：絕不投降！', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-Ocralist', 'Ocralist', 'I''m serious, even if it''s just a game! In the end, if you won''t do it, who will?', 'Italy', 'en', '就算是遊戲，我也是認真的！說到底，如果你不做，還有誰會做呢？', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822'),
  ('screen-OverFlow', 'OverFlow', 'The struggle must continue. But... you''ve got us with you.', 'France', 'en', '還得繼續奮戰。不過……我們會陪著你。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=897908043'),
  ('screen-ATON', 'ATON', 'I love this game! So, never surrender!', 'USA', 'en', '我喜歡這個遊戲！所以，絕不投降！', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=897908043'),
  ('screen-MagiceyeY', 'MagiceyeY', 'I like 2B! In any case, don''t give up here!', 'China', 'en', '我喜歡 2B！無論如何，別在這裡放棄！', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=897908043'),
  ('screen-KingHappo', 'KingHappo', 'I saw this through to the end. Because of that, I''m in your corner.', 'USA', 'en', '我一路走到了最後。正因如此，我想為你加油。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=897908043'),
  ('screen-Lolzy', 'Lolzy', 'I did my best. One thing is certain: believe in yourself.', 'United Kingdom', 'en', '我已經盡力了。有件事我很肯定：要相信自己。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=897908043'),
  ('screen-Charles', 'Charles', 'If you give up, you''re done for. In other words, never surrender!', 'Canada', 'en', '一旦放棄，就結束了。換句話說，絕不投降！', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3321960921'),
  ('screen-Travis_Touchdown', 'Travis_Touchdown', 'We''re not that different, you and I. Just remember, never give up the struggle!', 'Pascal''s Village', 'en', '你我其實沒有那麼不同。記住，千萬別放棄奮戰！', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3853237296'),
  ('screen-Marino', 'Marino', 'I saw this through to the end. One thing is certain: effort will be rewarded.', 'Croatia', 'en', '我一路走到了最後。有件事我很肯定：努力終會有回報。', 'gameplay', 'https://steamcommunity.com/sharedfiles/filedetails/?id=3853237296'),
  ('screen-SYEDAHMEDPS', 'SYEDAHMEDPS', 'I''ve walked the same road as you. In other words, don''t give up here!', 'USA', 'en', '我也走過和你一樣的路。換句話說，別在這裡放棄！', 'gameplay', 'video/Final Fantasy Peasant s NIER AUTOMATA playthrough_ Pt.25- End credits _FINALE.mp4#t=890')
ON CONFLICT(id) DO NOTHING;

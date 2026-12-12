-- Pilots seen in the original rescue and loss notices, for installations without eligible donations.
CREATE TABLE recorded_rescue_pilots (
  name TEXT PRIMARY KEY NOT NULL CHECK (length(trim(name)) > 0)
);

INSERT INTO recorded_rescue_pilots (name) VALUES
  ('Honoka'), ('Chrysalis'), ('Jared'), ('Sirix'), ('Ayphos'), ('Colton'),
  ('Jan'), ('RoksAtlas'), ('SYEDAHMEDPS'), ('Fbb'), ('Bran');

CREATE TABLE IF NOT EXISTS rooms (code text PRIMARY KEY, host text NOT NULL, deck jsonb NOT NULL, phase text NOT NULL, idx integer NOT NULL DEFAULT 0, deadline bigint NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS players (id text PRIMARY KEY, room text NOT NULL REFERENCES rooms(code), name text NOT NULL);
CREATE INDEX IF NOT EXISTS players_room_idx ON players(room);
CREATE TABLE IF NOT EXISTS answers (player text NOT NULL REFERENCES players(id), room text NOT NULL REFERENCES rooms(code), idx integer NOT NULL, choice integer NOT NULL, response text, points integer NOT NULL, PRIMARY KEY(player,room,idx));
CREATE INDEX IF NOT EXISTS answers_room_idx ON answers(room,idx);

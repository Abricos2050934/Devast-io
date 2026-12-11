CREATE TABLE gate_keys(id TEXT PRIMARY KEY,digest TEXT NOT NULL UNIQUE,label TEXT NOT NULL,hint TEXT NOT NULL,created INTEGER NOT NULL,expires INTEGER,revoked INTEGER);
CREATE TABLE gate_releases(digest TEXT PRIMARY KEY,version TEXT NOT NULL,bytes INTEGER NOT NULL,created INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX gate_one_release ON gate_releases(active) WHERE active=1;
CREATE TABLE gate_tickets(digest TEXT PRIMARY KEY,key_id TEXT NOT NULL REFERENCES gate_keys(id),release_digest TEXT NOT NULL REFERENCES gate_releases(digest),origin TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE gate_limits(digest TEXT PRIMARY KEY,started INTEGER NOT NULL,attempts INTEGER NOT NULL);

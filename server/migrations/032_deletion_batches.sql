ALTER TABLE account_deletions
 ADD COLUMN object_cursor integer NOT NULL DEFAULT 0 CHECK (object_cursor >= 0),
 ADD COLUMN replay_cleanup boolean NOT NULL DEFAULT false;

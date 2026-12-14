CREATE TABLE excerpts (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  body TEXT,
  revision INTEGER NOT NULL,
  mutation TEXT NOT NULL,
  PRIMARY KEY (owner, id)
);
--> statement-breakpoint
CREATE UNIQUE INDEX excerpts_by_revision ON excerpts(owner, revision);

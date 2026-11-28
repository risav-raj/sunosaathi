-- Upgrade remote D1 schema for department officials, department notifications, and 30-day retention
PRAGMA defer_foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users_v2 (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'official', 'admin')),
  department TEXT CHECK (department IS NULL OR department IN ('roads', 'electrical', 'water', 'sanitation', 'all')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'hinglish', 'bhojpuri', 'maithili')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO users_v2 (id, name, email, password_hash, password_salt, role, department, preferred_language, created_at, updated_at)
SELECT id, name, email, password_hash, password_salt, role, NULL, preferred_language, created_at, updated_at FROM users;

DROP TABLE users;
ALTER TABLE users_v2 RENAME TO users;

ALTER TABLE complaints ADD COLUMN resolved_at TEXT;
ALTER TABLE complaints ADD COLUMN purge_after TEXT;
CREATE INDEX IF NOT EXISTS idx_complaints_purge_after ON complaints(purge_after);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  department TEXT NOT NULL CHECK (department IN ('roads', 'electrical', 'water', 'sanitation', 'all')),
  complaint_id TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_dept_read ON notifications(department, is_read, created_at DESC);

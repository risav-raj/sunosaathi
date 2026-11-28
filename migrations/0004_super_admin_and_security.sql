-- Super Admin isolation, Security Audit Logs, & Launch Demo Controls
ALTER TABLE users ADD COLUMN is_super_admin INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS security_audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON security_audit_logs(created_at DESC);

INSERT OR IGNORE INTO portal_settings (setting_key, setting_value, updated_at) VALUES
  ('demo_citizen_enabled', 'false', '2026-11-28T00:00:00.000Z'),
  ('demo_admin_enabled', 'false', '2026-11-28T00:00:00.000Z'),
  ('elevenlabs_api_key', '', '2026-11-28T00:00:00.000Z');

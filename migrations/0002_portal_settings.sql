-- Portal access configuration table (admin login URL & dedicated admin domain)
CREATE TABLE IF NOT EXISTS portal_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO portal_settings (setting_key, setting_value, updated_at) VALUES
  ('admin_login_path', '/official-portal-access', '2026-11-28T00:00:00.000Z'),
  ('admin_domain', 'sunosaathi-admin.pages.dev', '2026-11-28T00:00:00.000Z'),
  ('portal_title', 'Suno Saathi Public Grievance Portal', '2026-11-28T00:00:00.000Z'),
  ('google_client_id', '', '2026-11-28T00:00:00.000Z'),
  ('elevenlabs_voice_id', 'EXAVITQu4vr4xnSDxMaL', '2026-11-28T00:00:00.000Z');

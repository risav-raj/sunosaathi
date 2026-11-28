-- Demo seed data for local Docker / local development D1 testing
-- Passwords (PBKDF2-SHA256, 100000 iterations, salt = 'sunosaathi-demo-salt-01'):
-- citizen@demo.sunosaathi.app -> demo123456
-- admin@demo.sunosaathi.app   -> admin123456

INSERT OR IGNORE INTO users (id, name, email, password_hash, password_salt, role, preferred_language, created_at, updated_at)
VALUES
  ('demo-citizen-001', 'Ramesh Kumar (Demo Citizen)', 'citizen@demo.sunosaathi.app', '106e45d544fd7a5b685f50521a5208ba5c454aa1aabe5437312ed350d6df2ccf', 'sunosaathi-demo-salt-01', 'citizen', 'en', '2026-11-24T10:00:00.000Z', '2026-11-24T10:00:00.000Z'),
  ('demo-admin-001', 'Nagar Seva Admin (Demo)', 'admin@demo.sunosaathi.app', '99c0870f73e3f1b3887a89ad56a5409af85f2db2d64a097af43d2c3accfcbfcc', 'sunosaathi-demo-salt-01', 'admin', 'en', '2026-11-24T10:00:00.000Z', '2026-11-24T10:00:00.000Z');

INSERT OR IGNORE INTO complaints (complaint_id, user_id, category, description, location_text, latitude, longitude, photo_url, preferred_language, status, rejection_reason, created_at, updated_at)
VALUES
  ('SS-2026-100001', 'demo-citizen-001', 'road_damage', 'Large potholes near Harmu Road market causing waterlogging during rain.', 'Harmu Road, Near Sahjanand Chowk, Ranchi', 23.3612, 85.3089, NULL, 'en', 'in_progress', NULL, '2026-11-24T11:00:00.000Z', '2026-11-27T08:00:00.000Z'),
  ('SS-2026-100002', 'demo-citizen-001', 'streetlight', 'सरकारी स्कूल के बाहर वाली स्ट्रीट लाइट पिछले 5 दिनों से बंद है।', 'Station Road, Ward 12, Patna', 25.6039, 85.1376, NULL, 'hi', 'under_review', NULL, '2026-11-25T14:00:00.000Z', '2026-11-26T16:00:00.000Z'),
  ('SS-2026-100003', 'demo-citizen-001', 'water_supply', 'Main pipeline near Panchayat Bhavan is leaking and water pressure is very low.', 'Panchayat Bhavan Road, Sector 4', 23.6693, 86.1511, NULL, 'en', 'resolved', NULL, '2026-11-22T09:00:00.000Z', '2026-11-27T06:00:00.000Z'),
  ('SS-2026-100004', 'demo-citizen-001', 'garbage', 'सब्जी मंडी के पास कचरा 4 दिन से नहीं उठा है और नाली भी जाम है।', 'Subzi Mandi Gate, Main Bazar', NULL, NULL, NULL, 'hi', 'submitted', NULL, '2026-11-27T05:00:00.000Z', '2026-11-27T05:00:00.000Z'),
  ('SS-2026-100005', 'demo-citizen-001', 'road_damage', 'Duplicate report without specific street landmark.', 'Unknown area', NULL, NULL, NULL, 'en', 'rejected', 'Insufficient location details provided and duplicate of SS-2026-100001.', '2026-11-23T12:00:00.000Z', '2026-11-26T10:00:00.000Z');

INSERT OR IGNORE INTO status_history (id, complaint_id, status, note, updated_by, created_at)
VALUES
  ('hist-100001-1', 'SS-2026-100001', 'submitted', 'Complaint submitted via Voice Saathi', 'demo-citizen-001', '2026-11-24T11:00:00.000Z'),
  ('hist-100001-2', 'SS-2026-100001', 'under_review', 'Ward 18 junior engineer assigned', 'demo-admin-001', '2026-11-25T10:00:00.000Z'),
  ('hist-100001-3', 'SS-2026-100001', 'in_progress', 'Road patching crew dispatched to site', 'demo-admin-001', '2026-11-27T08:00:00.000Z'),
  ('hist-100002-1', 'SS-2026-100002', 'submitted', 'Complaint submitted by citizen', 'demo-citizen-001', '2026-11-25T14:00:00.000Z'),
  ('hist-100002-2', 'SS-2026-100002', 'under_review', 'Electrical maintenance team notified', 'demo-admin-001', '2026-11-26T16:00:00.000Z'),
  ('hist-100003-1', 'SS-2026-100003', 'submitted', 'Complaint submitted by citizen', 'demo-citizen-001', '2026-11-22T09:00:00.000Z'),
  ('hist-100003-2', 'SS-2026-100003', 'under_review', 'Water board inspection scheduled', 'demo-admin-001', '2026-11-23T11:00:00.000Z'),
  ('hist-100003-3', 'SS-2026-100003', 'in_progress', 'Valve & pipe joint repair underway', 'demo-admin-001', '2026-11-25T15:00:00.000Z'),
  ('hist-100003-4', 'SS-2026-100003', 'resolved', 'Leak sealed and normal water supply restored', 'demo-admin-001', '2026-11-27T06:00:00.000Z'),
  ('hist-100004-1', 'SS-2026-100004', 'submitted', 'Complaint submitted by citizen', 'demo-citizen-001', '2026-11-27T05:00:00.000Z'),
  ('hist-100005-1', 'SS-2026-100005', 'submitted', 'Complaint submitted by citizen', 'demo-citizen-001', '2026-11-23T12:00:00.000Z'),
  ('hist-100005-2', 'SS-2026-100005', 'under_review', 'Checking ward records', 'demo-admin-001', '2026-11-24T12:00:00.000Z'),
  ('hist-100005-3', 'SS-2026-100005', 'rejected', 'Duplicate / missing specific street location', 'demo-admin-001', '2026-11-26T10:00:00.000Z');

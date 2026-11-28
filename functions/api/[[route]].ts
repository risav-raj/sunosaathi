interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB: D1Database;
  DEMO_MODE?: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_VOICE_ID?: string;
  SUPER_ADMIN_EMAILS?: string;
}

export type DepartmentCode = 'roads' | 'electrical' | 'water' | 'sanitation' | 'all';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  password_salt: string;
  role: 'citizen' | 'official' | 'admin';
  department: string | null;
  is_super_admin?: number;
  preferred_language: string;
  created_at: string;
  updated_at: string;
}

interface ComplaintRow {
  complaint_id: string;
  user_id: string;
  category: string;
  description: string;
  location_text: string;
  latitude: number | null;
  longitude: number | null;
  photo_url: string | null;
  preferred_language: string;
  status: string;
  rejection_reason: string | null;
  resolved_at: string | null;
  purge_after: string | null;
  created_at: string;
  updated_at: string;
  submitted_by_name?: string | null;
  submitted_by_email?: string | null;
}

interface NotificationRow {
  id: string;
  department: string;
  complaint_id: string | null;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

interface HistoryRow {
  id: string;
  complaint_id: string;
  status: string;
  note: string;
  updated_by: string;
  created_at: string;
}

const VALID_CATEGORIES = new Set(['road_damage', 'streetlight', 'water_supply', 'garbage']);
const VALID_STATUSES = new Set(['submitted', 'under_review', 'in_progress', 'resolved', 'rejected']);
const VALID_LANGUAGES = new Set(['en', 'hi', 'hinglish', 'bhojpuri', 'maithili']);
const VALID_ROLES = new Set(['citizen', 'official', 'admin']);
const VALID_DEPARTMENTS = new Set(['roads', 'electrical', 'water', 'sanitation', 'all']);
const SESSION_COOKIE_NAME = 'sunosaathi_session';

const CATEGORY_TO_DEPT: Record<string, DepartmentCode> = {
  road_damage: 'roads',
  streetlight: 'electrical',
  water_supply: 'water',
  garbage: 'sanitation',
};

const DEPT_TO_CATEGORY: Record<string, string> = {
  roads: 'road_damage',
  electrical: 'streetlight',
  water: 'water_supply',
  sanitation: 'garbage',
};

const DEPT_LABELS: Record<string, string> = {
  roads: 'Roads & Public Works Dept',
  electrical: 'Streetlight & Electrical Dept',
  water: 'Water Supply Dept',
  sanitation: 'Sanitation & Waste Dept',
  all: 'All Departments',
};

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'microphone=(self), geolocation=(self), camera=(self)',
      ...headers,
    },
  });
}

function isSuperAdminUser(row: UserRow, env: Env): boolean {
  if (Number(row.is_super_admin || 0) === 1) return true;
  const allowList = (env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowList.includes(row.email.toLowerCase());
}

async function getPortalSettingsMap(env: Env): Promise<Map<string, string>> {
  try {
    const { results } = await env.DB.prepare(
      'SELECT setting_key, setting_value FROM portal_settings'
    ).all<{ setting_key: string; setting_value: string }>();
    return new Map(results.map((r) => [r.setting_key, r.setting_value]));
  } catch {
    return new Map();
  }
}

async function writeSecurityAuditLog(
  env: Env,
  actor: { id: string; email: string },
  action: string,
  target: string
): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT INTO security_audit_logs (id, actor_user_id, actor_email, action, target, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(`aud_${randomToken(8)}`, actor.id, actor.email, action, target.slice(0, 200), new Date().toISOString())
      .run();
  } catch {
    // Non-blocking audit insert if table has not yet migrated
  }
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return toHex(digest);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return toHex(bits);
}

function randomToken(bytes = 24): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function extractSessionToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim() || null;
  }
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === SESSION_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

function buildSessionCookie(token: string, request: Request, maxAgeSeconds: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${isHttps ? '; Secure' : ''}`;
}

async function getAuthenticatedUser(request: Request, env: Env): Promise<UserRow | null> {
  const token = extractSessionToken(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    const row = await env.DB.prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
      .bind(tokenHash, new Date().toISOString())
      .first<UserRow>();
    if (row) return row;
  }

  // Automatic Cloudflare Zero Trust Access authentication when protected by Cloudflare Access + Google SSO
  const cfEmail = request.headers.get('Cf-Access-Authenticated-User-Email')?.trim().toLowerCase();
  if (cfEmail) {
    let cfUser = await env.DB.prepare('SELECT * FROM users WHERE email = ?')
      .bind(cfEmail)
      .first<UserRow>();
    if (!cfUser) {
      const uid = `usr_${randomToken(12)}`;
      const salt = randomToken(16);
      const randomHash = await hashPassword(randomToken(24), salt);
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, preferred_language, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'citizen', NULL, 'en', ?, ?)`
      )
        .bind(uid, cfEmail.split('@')[0], cfEmail, randomHash, salt, now, now)
        .run();
      cfUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(uid)
        .first<UserRow>();
    }
    return cfUser || null;
  }

  return null;
}

async function purgeExpiredResolvedComplaints(env: Env): Promise<number> {
  const now = new Date().toISOString();
  try {
    const { results } = await env.DB.prepare(
      "SELECT complaint_id FROM complaints WHERE status = 'resolved' AND purge_after IS NOT NULL AND purge_after <= ?"
    )
      .bind(now)
      .all<{ complaint_id: string }>();

    if (!results.length) return 0;
    for (const r of results) {
      await env.DB.prepare('DELETE FROM notifications WHERE complaint_id = ?').bind(r.complaint_id).run();
      await env.DB.prepare('DELETE FROM status_history WHERE complaint_id = ?').bind(r.complaint_id).run();
      await env.DB.prepare('DELETE FROM complaints WHERE complaint_id = ?').bind(r.complaint_id).run();
    }
    return results.length;
  } catch {
    return 0;
  }
}

function sanitizeUser(row: UserRow, env?: Env) {
  return {
    uid: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    department: row.department || null,
    isSuperAdmin: env ? isSuperAdminUser(row, env) : Number(row.is_super_admin || 0) === 1,
    preferredLanguage: row.preferred_language,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapComplaint(row: ComplaintRow) {
  return {
    complaintId: row.complaint_id,
    userId: row.user_id,
    submittedByName: row.submitted_by_name || null,
    submittedByEmail: row.submitted_by_email || null,
    category: row.category,
    description: row.description,
    locationText: row.location_text,
    latitude: row.latitude,
    longitude: row.longitude,
    photoUrl: row.photo_url,
    preferredLanguage: row.preferred_language,
    status: row.status,
    rejectionReason: row.rejection_reason,
    resolvedAt: row.resolved_at || null,
    purgeAfter: row.purge_after || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sanitizeLocationForPublic(locationText: string): string {
  const trimmed = locationText.trim();
  if (trimmed.length <= 60) return trimmed;
  return `${trimmed.slice(0, 57)}...`;
}

async function createSession(env: Env, userId: string): Promise<string> {
  const rawToken = randomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  )
    .bind(tokenHash, userId, expires.toISOString(), now.toISOString())
    .run();
  return rawToken;
}

async function generateUniqueComplaintId(env: Env): Promise<string> {
  const year = new Date().getFullYear();
  for (let i = 0; i < 6; i++) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const num = (arr[0] % 900000) + 100000;
    const candidate = `SS-${year}-${num}`;
    const existing = await env.DB.prepare(
      'SELECT complaint_id FROM complaints WHERE complaint_id = ?'
    )
      .bind(candidate)
      .first();
    if (!existing) return candidate;
  }
  return `SS-${year}-${String(Date.now()).slice(-6)}`;
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = request.method.toUpperCase();

  try {
    // Public health check (minimal operational status only)
    if (path === '/health' && method === 'GET') {
      await env.DB.prepare('SELECT 1 AS ok').first();
      return json({
        ok: true,
        status: 'operational',
        demoMode: env.DEMO_MODE === 'true',
      });
    }

    // Resolve hidden admin entry (custom path or dedicated admin domain stored in Cloudflare D1)
    if (path === '/portal/resolve-admin-entry' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const pathname = String(body?.pathname || '').trim().replace(/\/+$/, '') || '/';
      const hostname = String(body?.hostname || '').trim().toLowerCase();

      const { results } = await env.DB.prepare(
        "SELECT setting_key, setting_value FROM portal_settings WHERE setting_key IN ('admin_login_path', 'admin_domain')"
      ).all<{ setting_key: string; setting_value: string }>();

      const settingsMap = new Map(results.map((r) => [r.setting_key, r.setting_value]));
      const configuredPath =
        (settingsMap.get('admin_login_path') || '/official-portal-access').trim().replace(/\/+$/, '') ||
        '/official-portal-access';
      const configuredDomain = (settingsMap.get('admin_domain') || '').trim().toLowerCase();

      const isAdminDomain =
        Boolean(hostname) &&
        ((Boolean(configuredDomain) && hostname === configuredDomain) ||
          hostname.startsWith('admin.'));
      const isAdminLoginRoute = pathname === configuredPath;

      return json({ isAdminDomain, isAdminLoginRoute });
    }

    // Public civic voice & complaint understanding assistant (internal engine details kept private)
    if (path === '/ai/assist' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const message = String(body?.message || '').trim();
      const step = String(body?.step || 'problem_description');
      const requestedLang = String(body?.language || 'auto');

      if (!message) {
        return json({ error: 'Message text is required.' }, 400);
      }
      if (message.length > 1500) {
        return json({ error: 'Message too long (max 1500 characters).' }, 400);
      }

      const apiKey = env.NVIDIA_API_KEY?.trim();
      const model = env.NVIDIA_MODEL?.trim() || 'nvidia/nemotron-3-ultra-550b-a55b';

      if (!apiKey) {
        return json({ assisted: false });
      }

      try {
        const systemPrompt = `You are Suno Saathi, an empathetic, formal Indian civic grievance assistant.
Understand the citizen's issue even when spoken casually or regionally, and reply ONLY with valid JSON containing these exact keys:
{
  "detectedLanguage": "en" | "hi" | "hinglish" | "bhojpuri" | "maithili",
  "category": "road_damage" | "streetlight" | "water_supply" | "garbage" | null,
  "locationHint": string | null,
  "separatedComplaints": [
    {
      "category": "road_damage" | "streetlight" | "water_supply" | "garbage",
      "description": string,
      "locationHint": string | null
    }
  ],
  "reply": string
}
Rules:
- Language guidance: requested="${requestedLang}". If requested="auto", predict the language naturally from the citizen's text. Otherwise reply in "${requestedLang}".
- Separate distinct civic problems: if the citizen mentions multiple issues (for example, broken road AND streetlight off), put each issue as its own entry in "separatedComplaints" with a clear, concise description and category. If there is 1 issue, put 1 entry in "separatedComplaints". If no civic category can be determined yet, return an empty array [].
- Step context: "${step}".
  - If step is "problem_description" or "category_clarification" and category is detected, confirm the detected category politely and ask 1 clear follow-up question in the reply language.
  - If step is "category_followup", acknowledge their details and ask for their street or landmark location.
  - If step is "location", extract locationHint cleanly and ask if they want to attach an optional photo.
- Keep "reply" concise (max 2 sentences), formal and helpful, and never mention internal technology or models.`;

        const callNim = async (targetModel: string) =>
          fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: targetModel,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: message },
              ],
              temperature: 0.2,
              max_tokens: 600,
            }),
          });

        let activeModel = model;
        let nimResponse = await callNim(activeModel);
        if (!nimResponse.ok && activeModel !== 'nvidia/nemotron-3.5-lightning-30b-a3b') {
          activeModel = 'nvidia/nemotron-3.5-lightning-30b-a3b';
          nimResponse = await callNim(activeModel);
        }

        if (!nimResponse.ok) {
          return json({ assisted: false });
        }

        const nimJson = (await nimResponse.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawContent = (nimJson?.choices?.[0]?.message?.content || '')
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .trim();
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          return json({ assisted: false });
        }

        const parsed = JSON.parse(jsonMatch[0]) as {
          detectedLanguage?: string;
          category?: string | null;
          locationHint?: string | null;
          separatedComplaints?: Array<{
            category?: string;
            description?: string;
            locationHint?: string | null;
          }>;
          reply?: string;
        };

        const detectedLanguage =
          parsed.detectedLanguage && VALID_LANGUAGES.has(parsed.detectedLanguage)
            ? parsed.detectedLanguage
            : /[\u0900-\u097F]/.test(message)
              ? 'hi'
              : 'en';
        const category =
          parsed.category && VALID_CATEGORIES.has(parsed.category) ? parsed.category : null;
        const separatedComplaints = Array.isArray(parsed.separatedComplaints)
          ? parsed.separatedComplaints
              .filter(
                (item) =>
                  item &&
                  typeof item.category === 'string' &&
                  VALID_CATEGORIES.has(item.category) &&
                  typeof item.description === 'string' &&
                  item.description.trim().length > 0
              )
              .map((item) => ({
                category: String(item.category),
                description: String(item.description).trim(),
                locationHint:
                  typeof item.locationHint === 'string' && item.locationHint.trim()
                    ? item.locationHint.trim()
                    : null,
              }))
          : [];

        return json({
          assisted: true,
          detectedLanguage,
          category,
          locationHint: typeof parsed.locationHint === 'string' ? parsed.locationHint.trim() : null,
          separatedComplaints,
          reply: typeof parsed.reply === 'string' ? parsed.reply.trim() : '',
        });
      } catch {
        return json({ assisted: false });
      }
    }

    // Auth: Public auth & voice capabilities config (zero secrets leaked)
    if (path === '/auth/config' && method === 'GET') {
      const settingsMap = await getPortalSettingsMap(env);
      const googleClientId = (env.GOOGLE_CLIENT_ID || settingsMap.get('google_client_id') || '').trim();
      const googleRedirectAvailable = Boolean(googleClientId && env.GOOGLE_CLIENT_SECRET?.trim());
      const elevenKey = (env.ELEVENLABS_API_KEY || settingsMap.get('elevenlabs_api_key') || '').trim();
      const elevenLabsVoiceId = (
        settingsMap.get('elevenlabs_voice_id') ||
        env.ELEVENLABS_VOICE_ID ||
        'EXAVITQu4vr4xnSDxMaL'
      ).trim();
      const demoCitizenSetting = settingsMap.get('demo_citizen_enabled');
      const demoAdminSetting = settingsMap.get('demo_admin_enabled');
      const localDemoDefault = env.DEMO_MODE === 'true';

      const demoCitizenEnabled =
        demoCitizenSetting === 'true' || (localDemoDefault && demoCitizenSetting !== 'false');
      const demoAdminEnabled =
        demoAdminSetting === 'true' || (localDemoDefault && demoAdminSetting !== 'false');
      const siteEnabled = settingsMap.get('site_enabled') !== 'false';
      const siteOfflineMessage = (settingsMap.get('site_offline_message') || '').trim();

      return json({
        googleClientId,
        googleRedirectAvailable,
        elevenLabsEnabled: Boolean(elevenKey),
        elevenLabsVoiceId,
        demoCitizenEnabled,
        demoAdminEnabled,
        siteEnabled,
        siteOfflineMessage,
      });
    }

    // Auth: Cloudflare OAuth Server-Side Google Authorization Code Start & Callback
    if (path === '/auth/google/start' && method === 'GET') {
      const row = await env.DB.prepare(
        "SELECT setting_value FROM portal_settings WHERE setting_key = 'google_client_id'"
      )
        .first<{ setting_value: string }>()
        .catch(() => null);
      const clientId = (env.GOOGLE_CLIENT_ID || row?.setting_value || '').trim();
      if (!clientId || !env.GOOGLE_CLIENT_SECRET?.trim()) {
        return json({ error: 'Cloudflare Google OAuth secrets are not configured yet.' }, 503);
      }

      const nextPath = url.searchParams.get('next') || '/dashboard';
      const redirectUri = `${url.origin}/api/auth/google/callback`;
      const oauthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      oauthUrl.searchParams.set('client_id', clientId);
      oauthUrl.searchParams.set('redirect_uri', redirectUri);
      oauthUrl.searchParams.set('response_type', 'code');
      oauthUrl.searchParams.set('scope', 'openid email profile');
      oauthUrl.searchParams.set('prompt', 'select_account');
      oauthUrl.searchParams.set('state', nextPath);

      return Response.redirect(oauthUrl.toString(), 302);
    }

    if (path === '/auth/google/callback' && method === 'GET') {
      const code = url.searchParams.get('code');
      const stateNext = url.searchParams.get('state') || '/dashboard';
      if (!code) {
        return Response.redirect(`${url.origin}/login?error=google_cancelled`, 302);
      }

      const row = await env.DB.prepare(
        "SELECT setting_value FROM portal_settings WHERE setting_key = 'google_client_id'"
      )
        .first<{ setting_value: string }>()
        .catch(() => null);
      const clientId = (env.GOOGLE_CLIENT_ID || row?.setting_value || '').trim();
      const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() || '';

      if (!clientId || !clientSecret) {
        return Response.redirect(`${url.origin}/login?error=google_not_configured`, 302);
      }

      const redirectUri = `${url.origin}/api/auth/google/callback`;
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        return Response.redirect(`${url.origin}/login?error=google_token_failed`, 302);
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        return Response.redirect(`${url.origin}/login?error=google_no_access_token`, 302);
      }

      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (!profileRes.ok) {
        return Response.redirect(`${url.origin}/login?error=google_profile_failed`, 302);
      }

      const googleUser = (await profileRes.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
      };
      if (!googleUser.email || !googleUser.email_verified) {
        return Response.redirect(`${url.origin}/login?error=google_email_unverified`, 302);
      }

      const email = googleUser.email.trim().toLowerCase();
      const name = (googleUser.name || email.split('@')[0] || 'Citizen').trim();
      let userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ?')
        .bind(email)
        .first<UserRow>();

      if (!userRow) {
        const uid = `usr_${randomToken(12)}`;
        const salt = randomToken(16);
        const randomHash = await hashPassword(randomToken(24), salt);
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, preferred_language, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'citizen', NULL, 'en', ?, ?)`
        )
          .bind(uid, name, email, randomHash, salt, now, now)
          .run();
        userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
          .bind(uid)
          .first<UserRow>();
      }

      if (!userRow) {
        return Response.redirect(`${url.origin}/login?error=google_user_error`, 302);
      }

      const sessionToken = await createSession(env, userRow.id);
      const safeTarget = stateNext.startsWith('/') ? stateNext : '/dashboard';
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${url.origin}${safeTarget}`,
          'Set-Cookie': buildSessionCookie(sessionToken, request, 7 * 24 * 3600),
        },
      });
    }

    // Separate Department Official Registration Portal (only reachable on Admin Domain or Hidden Admin Entry Path)
    if (path === '/portal/official-register' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const pathname = String(body?.portalPath || '').trim().replace(/\/+$/, '') || '/';
      const hostname = String(body?.hostname || '').trim().toLowerCase();

      const { results } = await env.DB.prepare(
        "SELECT setting_key, setting_value FROM portal_settings WHERE setting_key IN ('admin_login_path', 'admin_domain')"
      ).all<{ setting_key: string; setting_value: string }>();

      const settingsMap = new Map(results.map((r) => [r.setting_key, r.setting_value]));
      const configuredPath =
        (settingsMap.get('admin_login_path') || '/official-portal-access').trim().replace(/\/+$/, '') ||
        '/official-portal-access';
      const configuredDomain = (settingsMap.get('admin_domain') || '').trim().toLowerCase();

      const isAuthorizedGateway =
        (Boolean(hostname) &&
          ((Boolean(configuredDomain) && hostname === configuredDomain) ||
            hostname.startsWith('admin.') ||
            hostname.includes('-admin.'))) ||
        pathname === configuredPath;

      if (!isAuthorizedGateway) {
        return json(
          { error: 'Official department registration is restricted to the official portal.' },
          403
        );
      }

      const name = String(body?.name || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const department = String(body?.department || '').trim().toLowerCase();

      if (name.length < 2) return json({ error: 'Name must be at least 2 characters.' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid official email address required.' }, 400);
      }
      if (password.length < 6) {
        return json({ error: 'Password must be at least 6 characters.' }, 400);
      }
      if (!['roads', 'electrical', 'water', 'sanitation'].includes(department)) {
        return json({ error: 'Please select a valid department.' }, 400);
      }

      const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
        .bind(email)
        .first();
      if (existing) {
        return json({ error: 'An account with this email already exists.' }, 409);
      }

      const uid = `off_${randomToken(12)}`;
      const salt = randomToken(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, preferred_language, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'official', ?, 'en', ?, ?)`
      )
        .bind(uid, name, email, passwordHash, salt, department, now, now)
        .run();

      const token = await createSession(env, uid);
      const userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(uid)
        .first<UserRow>();

      return json(
        { user: userRow ? sanitizeUser(userRow) : null, token },
        201,
        { 'Set-Cookie': buildSessionCookie(token, request, 7 * 24 * 3600) }
      );
    }

    // Auth: Google OAuth ID Token Sign-In
    if (path === '/auth/google' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const credential = String(body?.credential || '').trim();
      if (!credential) {
        return json({ error: 'Google credential token is required.' }, 400);
      }

      const settingRow = await env.DB.prepare(
        "SELECT setting_value FROM portal_settings WHERE setting_key = 'google_client_id'"
      )
        .first<{ setting_value: string }>()
        .catch(() => null);
      const allowedClientId = (env.GOOGLE_CLIENT_ID || settingRow?.setting_value || '').trim();

      if (!allowedClientId) {
        return json({ error: 'Google Sign-In is not configured yet.' }, 503);
      }

      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      if (!verifyRes.ok) {
        return json({ error: 'Invalid or expired Google credential.' }, 401);
      }

      const tokenInfo = (await verifyRes.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string | boolean;
        name?: string;
      };

      const isVerified =
        tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
      if (tokenInfo.aud !== allowedClientId || !isVerified || !tokenInfo.email) {
        return json({ error: 'Google token audience or email verification failed.' }, 401);
      }

      const email = tokenInfo.email.trim().toLowerCase();
      const displayName = (tokenInfo.name || email.split('@')[0] || 'Citizen').trim();
      let userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ?')
        .bind(email)
        .first<UserRow>();

      if (!userRow) {
        const uid = `usr_${randomToken(12)}`;
        const salt = randomToken(16);
        const randomHash = await hashPassword(randomToken(24), salt);
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO users (id, name, email, password_hash, password_salt, role, preferred_language, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'citizen', 'en', ?, ?)`
        )
          .bind(uid, displayName, email, randomHash, salt, now, now)
          .run();

        userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
          .bind(uid)
          .first<UserRow>();
      }

      if (!userRow) {
        return json({ error: 'Could not create Google account session.' }, 500);
      }

      const token = await createSession(env, userRow.id);
      return json(
        { user: sanitizeUser(userRow, env), token },
        200,
        { 'Set-Cookie': buildSessionCookie(token, request, 7 * 24 * 3600) }
      );
    }

    // ElevenLabs Soft-Voice Text-to-Speech (supports live voice switching + D1 key/voice config)
    if (path === '/voice/tts' && method === 'POST') {
      const settingsMap = await getPortalSettingsMap(env);
      const apiKey = (env.ELEVENLABS_API_KEY || settingsMap.get('elevenlabs_api_key') || '').trim();
      if (!apiKey) {
        return json({ fallback: true }, 503);
      }

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const text = String(body?.text || '').trim();
      if (!text) {
        return json({ error: 'Text is required.' }, 400);
      }

      const requestedVoiceId =
        typeof body?.voiceId === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(body.voiceId.trim())
          ? body.voiceId.trim()
          : '';
      // EXAVITQu4vr4xnSDxMaL = ElevenLabs "Sarah" (soft, warm, natural voice)
      const voiceId = (
        requestedVoiceId ||
        settingsMap.get('elevenlabs_voice_id') ||
        env.ELEVENLABS_VOICE_ID ||
        'EXAVITQu4vr4xnSDxMaL'
      ).trim();

      const elResponse = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text: text.slice(0, 1000),
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.48,
              similarity_boost: 0.78,
              style: 0.18,
              use_speaker_boost: true,
            },
          }),
        }
      );

      if (!elResponse.ok) {
        return json({ fallback: true }, 503);
      }

      return new Response(elResponse.body, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    // ElevenLabs Speech-to-Text (Scribe v1)
    if (path === '/voice/stt' && method === 'POST') {
      const settingsMap = await getPortalSettingsMap(env);
      const apiKey = (env.ELEVENLABS_API_KEY || settingsMap.get('elevenlabs_api_key') || '').trim();
      if (!apiKey) {
        return json({ fallback: true }, 503);
      }

      const incomingForm = await request.formData().catch(() => null);
      const audioFile = incomingForm?.get('audio');
      if (!audioFile || !(audioFile instanceof Blob)) {
        return json({ error: 'Audio recording is required.' }, 400);
      }

      const outForm = new FormData();
      outForm.append('file', audioFile, 'recording.webm');
      outForm.append('model_id', 'scribe_v1');

      const langCode = incomingForm?.get('language_code');
      if (typeof langCode === 'string' && langCode.trim()) {
        outForm.append('language_code', langCode.trim());
      }

      const elRes = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
        },
        body: outForm,
      });

      if (!elRes.ok) {
        return json({ fallback: true }, 503);
      }

      const elData = (await elRes.json()) as { text?: string; language_code?: string };
      return json({
        text: elData.text || '',
        languageCode: elData.language_code || null,
      });
    }

    // Auth: Register (strictly citizen role only)
    if (path === '/auth/register' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const name = String(body?.name || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const langRaw = String(body?.preferredLanguage || 'en');
      const preferredLanguage = VALID_LANGUAGES.has(langRaw) ? langRaw : 'en';

      if (name.length < 2) return json({ error: 'Name must be at least 2 characters.' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Please enter a valid email address.' }, 400);
      }
      if (password.length < 6) {
        return json({ error: 'Password must be at least 6 characters.' }, 400);
      }

      const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
        .bind(email)
        .first();
      if (existing) {
        return json({ error: 'An account with this email already exists. Please login instead.' }, 409);
      }

      const uid = `usr_${randomToken(12)}`;
      const salt = randomToken(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO users (id, name, email, password_hash, password_salt, role, preferred_language, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'citizen', ?, ?, ?)`
      )
        .bind(uid, name, email, passwordHash, salt, preferredLanguage, now, now)
        .run();

      const token = await createSession(env, uid);
      const userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(uid)
        .first<UserRow>();

      return json(
        { user: userRow ? sanitizeUser(userRow) : null, token },
        201,
        { 'Set-Cookie': buildSessionCookie(token, request, 7 * 24 * 3600) }
      );
    }

    // Auth: Login
    if (path === '/auth/login' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');

      if (!email || !password) {
        return json({ error: 'Email and password are required.' }, 400);
      }

      const userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ?')
        .bind(email)
        .first<UserRow>();
      if (!userRow) {
        return json({ error: 'Invalid email or password.' }, 401);
      }

      const candidateHash = await hashPassword(password, userRow.password_salt);
      if (candidateHash !== userRow.password_hash) {
        return json({ error: 'Invalid email or password.' }, 401);
      }

      const token = await createSession(env, userRow.id);
      return json(
        { user: sanitizeUser(userRow, env), token },
        200,
        { 'Set-Cookie': buildSessionCookie(token, request, 7 * 24 * 3600) }
      );
    }

    // Auth: Demo quick login (governed dynamically by Super Admin toggles in D1 portal_settings)
    if (path === '/auth/demo' && method === 'POST') {
      const settingsMap = await getPortalSettingsMap(env);
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const role = body?.role === 'admin' ? 'admin' : 'citizen';

      const settingKey = role === 'admin' ? 'demo_admin_enabled' : 'demo_citizen_enabled';
      const settingVal = settingsMap.get(settingKey);
      const isEnabled =
        settingVal === 'true' || (env.DEMO_MODE === 'true' && settingVal !== 'false');

      if (!isEnabled) {
        return json(
          { error: `Demo ${role} login is currently disabled by portal security policy.` },
          403
        );
      }
      const demoEmail =
        role === 'admin' ? 'admin@demo.sunosaathi.app' : 'citizen@demo.sunosaathi.app';

      const userRow = await env.DB.prepare('SELECT * FROM users WHERE email = ?')
        .bind(demoEmail)
        .first<UserRow>();
      if (!userRow) {
        return json({ error: 'Demo accounts are not seeded in Cloudflare D1 yet.' }, 404);
      }

      const token = await createSession(env, userRow.id);
      return json(
        { user: sanitizeUser(userRow, env), token },
        200,
        { 'Set-Cookie': buildSessionCookie(token, request, 7 * 24 * 3600) }
      );
    }

    // Auth: Me
    if (path === '/auth/me' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ user: null }, 200);
      return json({ user: sanitizeUser(user, env) }, 200);
    }

    // Auth: Update profile (never allows changing role!)
    if (path === '/auth/profile' && method === 'PATCH') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const name = body?.name ? String(body.name).trim() : user.name;
      const langRaw = body?.preferredLanguage ? String(body.preferredLanguage) : user.preferred_language;
      const preferredLanguage = VALID_LANGUAGES.has(langRaw) ? langRaw : user.preferred_language;
      const now = new Date().toISOString();

      await env.DB.prepare(
        'UPDATE users SET name = ?, preferred_language = ?, updated_at = ? WHERE id = ?'
      )
        .bind(name || user.name, preferredLanguage, now, user.id)
        .run();

      const updated = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(user.id)
        .first<UserRow>();
      return json({ user: updated ? sanitizeUser(updated) : null }, 200);
    }

    // Auth: Logout
    if (path === '/auth/logout' && method === 'POST') {
      const token = extractSessionToken(request);
      if (token) {
        const tokenHash = await sha256Hex(token);
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      }
      return json({ ok: true }, 200, { 'Set-Cookie': buildSessionCookie('', request, 0) });
    }

    // Auth: Self-delete own account (every non-protected user can delete their own ID)
    if (path === '/auth/me' && method === 'DELETE') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (isSuperAdminUser(user, env)) {
        return json({ error: 'Protected Super Admin accounts cannot be self-deleted.' }, 403);
      }

      const { results: userComplaints } = await env.DB.prepare(
        'SELECT complaint_id FROM complaints WHERE user_id = ?'
      )
        .bind(user.id)
        .all<{ complaint_id: string }>();
      for (const c of userComplaints) {
        await env.DB.prepare('DELETE FROM notifications WHERE complaint_id = ?')
          .bind(c.complaint_id)
          .run();
        await env.DB.prepare('DELETE FROM status_history WHERE complaint_id = ?')
          .bind(c.complaint_id)
          .run();
      }
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();
      await env.DB.prepare('DELETE FROM complaints WHERE user_id = ?').bind(user.id).run();
      await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
      await writeSecurityAuditLog(env, user, 'self_delete_user', user.email);

      return json({ ok: true }, 200, { 'Set-Cookie': buildSessionCookie('', request, 0) });
    }

    // Complaints: List citizen's own complaints
    if (path === '/complaints' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);

      const { results } = await env.DB.prepare(
        `SELECT c.*, u.name AS submitted_by_name, u.email AS submitted_by_email
         FROM complaints c
         LEFT JOIN users u ON u.id = c.user_id
         WHERE c.user_id = ?
         ORDER BY c.created_at DESC`
      )
        .bind(user.id)
        .all<ComplaintRow>();

      return json({ complaints: results.map(mapComplaint) }, 200);
    }

    // Complaints: Create new complaint
    if (path === '/complaints' && method === 'POST') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const category = String(body?.category || '');
      const description = String(body?.description || '').trim();
      const locationText = String(body?.locationText || '').trim();
      const langRaw = String(body?.preferredLanguage || 'en');
      const preferredLanguage = VALID_LANGUAGES.has(langRaw) ? langRaw : 'en';
      const latitude =
        typeof body?.latitude === 'number' && Number.isFinite(body.latitude)
          ? body.latitude
          : null;
      const longitude =
        typeof body?.longitude === 'number' && Number.isFinite(body.longitude)
          ? body.longitude
          : null;
      const photoUrlRaw = typeof body?.photoUrl === 'string' ? body.photoUrl : null;

      if (!VALID_CATEGORIES.has(category)) {
        return json({ error: 'Invalid complaint category.' }, 400);
      }
      if (!description || description.length > 2000) {
        return json({ error: 'Description is required (max 2000 characters).' }, 400);
      }
      if (!locationText || locationText.length > 500) {
        return json({ error: 'Location is required (max 500 characters).' }, 400);
      }
      if (photoUrlRaw) {
        const isAllowedDataUrl =
          /^data:image\/(jpeg|jpg|png|webp|heic);base64,/i.test(photoUrlRaw) &&
          photoUrlRaw.length <= 2_000_000;
        if (!isAllowedDataUrl) {
          return json({ error: 'Invalid or oversized photo payload (max ~1.4MB encoded).' }, 400);
        }
      }

      const complaintId = await generateUniqueComplaintId(env);
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO complaints
         (complaint_id, user_id, category, description, location_text, latitude, longitude, photo_url, preferred_language, status, rejection_reason, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', NULL, ?, ?)`
      )
        .bind(
          complaintId,
          user.id,
          category,
          description,
          locationText,
          latitude,
          longitude,
          photoUrlRaw,
          preferredLanguage,
          now,
          now
        )
        .run();

      await env.DB.prepare(
        `INSERT INTO status_history (id, complaint_id, status, note, updated_by, created_at)
         VALUES (?, ?, 'submitted', 'Complaint submitted by citizen', ?, ?)`
      )
        .bind(`hist_${randomToken(8)}`, complaintId, user.id, now)
        .run();

      // Automatically notify the responsible Government Department
      const targetDept = CATEGORY_TO_DEPT[category] || 'roads';
      const deptLabel = DEPT_LABELS[targetDept] || 'Department';
      await env.DB.prepare(
        `INSERT INTO notifications (id, department, complaint_id, title, message, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      )
        .bind(
          `ntf_${randomToken(8)}`,
          targetDept,
          complaintId,
          `New Grievance Assigned: ${complaintId}`,
          `${deptLabel}: "${description.slice(0, 90)}" reported at ${sanitizeLocationForPublic(locationText)}`,
          now
        )
        .run();

      return json({ complaintId }, 201);
    }

    // Complaints: Track by ID (owner/official/admin gets full view, everyone else gets PII-free public view)
    const trackMatch = path.match(/^\/complaints\/([^/]+)$/);
    if (trackMatch && method === 'GET') {
      await purgeExpiredResolvedComplaints(env);
      const complaintId = decodeURIComponent(trackMatch[1]).trim().toUpperCase();
      const row = await env.DB.prepare(
        `SELECT c.*, u.name AS submitted_by_name, u.email AS submitted_by_email
         FROM complaints c
         LEFT JOIN users u ON u.id = c.user_id
         WHERE c.complaint_id = ?`
      )
        .bind(complaintId)
        .first<ComplaintRow>();

      if (!row) {
        return json({ error: 'Complaint not found.' }, 404);
      }

      const user = await getAuthenticatedUser(request, env);
      const { results: historyRows } = await env.DB.prepare(
        'SELECT * FROM status_history WHERE complaint_id = ? ORDER BY created_at ASC'
      )
        .bind(complaintId)
        .all<HistoryRow>();

      const isOwnerOrStaff =
        !!user && (user.id === row.user_id || user.role === 'admin' || user.role === 'official');

      if (isOwnerOrStaff) {
        return json(
          {
            kind: 'full',
            complaint: mapComplaint(row),
            history: historyRows.map((h) => ({
              id: h.id,
              complaintId: h.complaint_id,
              status: h.status,
              note: h.note,
              updatedBy: h.updated_by,
              createdAt: h.created_at,
            })),
          },
          200
        );
      }

      return json(
        {
          kind: 'public',
          tracking: {
            complaintId: row.complaint_id,
            category: row.category,
            locationSummary: sanitizeLocationForPublic(row.location_text),
            status: row.status,
            rejectionReason: row.rejection_reason,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            history: historyRows.map((h) => ({
              status: h.status,
              note: h.note,
              updatedAt: h.created_at,
            })),
            isPublicView: true,
          },
        },
        200
      );
    }

    // Department Officials: List complaints for official's assigned department + notifications
    if (path === '/official/complaints' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'official' && user.role !== 'admin') {
        return json({ error: 'Department official authorization required.' }, 403);
      }

      await purgeExpiredResolvedComplaints(env);

      const deptCategory =
        user.role === 'official' && user.department && user.department !== 'all'
          ? DEPT_TO_CATEGORY[user.department]
          : null;

      const { results } = deptCategory
        ? await env.DB.prepare(
            `SELECT c.*, u.name AS submitted_by_name, u.email AS submitted_by_email
             FROM complaints c
             LEFT JOIN users u ON u.id = c.user_id
             WHERE c.category = ?
             ORDER BY c.created_at DESC`
          )
            .bind(deptCategory)
            .all<ComplaintRow>()
        : await env.DB.prepare(
            `SELECT c.*, u.name AS submitted_by_name, u.email AS submitted_by_email
             FROM complaints c
             LEFT JOIN users u ON u.id = c.user_id
             ORDER BY c.created_at DESC`
          ).all<ComplaintRow>();

      return json({
        department: user.department || 'all',
        departmentLabel: DEPT_LABELS[user.department || 'all'] || 'Department',
        complaints: results.map(mapComplaint),
      });
    }

    // Official: Auto-mark a complaint as Under Review when an official opens/examines it
    const officialViewMatch = path.match(/^\/official\/complaints\/([^/]+)\/view$/);
    if (officialViewMatch && method === 'POST') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'official' && user.role !== 'admin') {
        return json({ error: 'Department official authorization required.' }, 403);
      }

      const complaintId = decodeURIComponent(officialViewMatch[1]).trim().toUpperCase();
      const existing = await env.DB.prepare('SELECT * FROM complaints WHERE complaint_id = ?')
        .bind(complaintId)
        .first<ComplaintRow>();
      if (!existing) {
        return json({ error: 'Complaint not found.' }, 404);
      }

      if (existing.status !== 'submitted') {
        return json({ ok: true, autoUpdated: false, status: existing.status });
      }

      const nowIso = new Date().toISOString();
      await env.DB.prepare(
        'UPDATE complaints SET status = ?, updated_at = ? WHERE complaint_id = ?'
      )
        .bind('under_review', nowIso, complaintId)
        .run();

      await env.DB.prepare(
        `INSERT INTO status_history (id, complaint_id, status, note, updated_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          `hist_${randomToken(8)}`,
          complaintId,
          'under_review',
          'Complaint opened and examined by department official.',
          user.id,
          nowIso
        )
        .run();

      return json({ ok: true, autoUpdated: true, status: 'under_review', updatedAt: nowIso });
    }

    if (path === '/official/notifications' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'official' && user.role !== 'admin') {
        return json({ error: 'Department official authorization required.' }, 403);
      }

      const dept = user.role === 'official' && user.department ? user.department : 'all';
      const { results } =
        dept === 'all'
          ? await env.DB.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 40').all<NotificationRow>()
          : await env.DB.prepare(
              'SELECT * FROM notifications WHERE department = ? OR department = \'all\' ORDER BY created_at DESC LIMIT 40'
            )
              .bind(dept)
              .all<NotificationRow>();

      return json({
        notifications: results.map((n) => ({
          id: n.id,
          department: n.department,
          complaintId: n.complaint_id,
          title: n.title,
          message: n.message,
          isRead: n.is_read === 1,
          createdAt: n.created_at,
        })),
        unreadCount: results.filter((n) => n.is_read === 0).length,
      });
    }

    const notifReadMatch = path.match(/^\/official\/notifications\/([^/]+)\/read$/);
    if (notifReadMatch && method === 'PATCH') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'official' && user.role !== 'admin') {
        return json({ error: 'Department official authorization required.' }, 403);
      }

      const notifId = decodeURIComponent(notifReadMatch[1]);
      if (notifId === 'all') {
        const dept = user.role === 'official' && user.department ? user.department : 'all';
        if (dept === 'all') {
          await env.DB.prepare('UPDATE notifications SET is_read = 1').run();
        } else {
          await env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE department = ?')
            .bind(dept)
            .run();
        }
      } else {
        await env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?')
          .bind(notifId)
          .run();
      }
      return json({ ok: true });
    }

    // Official or Admin: Update Status / Mark Solved (with option to wipe complaint + photo immediately or auto-purge within 1 month)
    const officialStatusMatch = path.match(/^\/official\/complaints\/([^/]+)\/status$/);
    if (officialStatusMatch && method === 'PATCH') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'official' && user.role !== 'admin') {
        return json({ error: 'Department official authorization required.' }, 403);
      }

      const complaintId = decodeURIComponent(officialStatusMatch[1]).trim().toUpperCase();
      const existing = await env.DB.prepare('SELECT * FROM complaints WHERE complaint_id = ?')
        .bind(complaintId)
        .first<ComplaintRow>();
      if (!existing) return json({ error: 'Complaint not found.' }, 404);

      if (
        user.role === 'official' &&
        user.department &&
        user.department !== 'all' &&
        CATEGORY_TO_DEPT[existing.category] !== user.department
      ) {
        return json({ error: 'This complaint belongs to another department.' }, 403);
      }

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const status = String(body?.status || '');
      const note = String(body?.note || '').trim();
      const wipeDataNow = body?.wipeDataNow === true;
      const rejectionReason =
        typeof body?.rejectionReason === 'string' ? body.rejectionReason.trim() : null;

      if (!VALID_STATUSES.has(status)) return json({ error: 'Invalid status value.' }, 400);
      if (status === 'rejected' && !rejectionReason) {
        return json({ error: 'A rejection reason is required.' }, 400);
      }

      if (status === 'resolved' && wipeDataNow) {
        await env.DB.prepare('DELETE FROM notifications WHERE complaint_id = ?').bind(complaintId).run();
        await env.DB.prepare('DELETE FROM status_history WHERE complaint_id = ?').bind(complaintId).run();
        await env.DB.prepare('DELETE FROM complaints WHERE complaint_id = ?').bind(complaintId).run();
        return json({
          ok: true,
          status: 'resolved',
          wiped: true,
          message: 'Complaint marked completely solved and all related data/photo removed.',
        });
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const resolvedAt = status === 'resolved' ? nowIso : null;
      const purgeAfter =
        status === 'resolved' ? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString() : null;

      // Also strip photo payload immediately upon resolution to protect privacy
      await env.DB.prepare(
        `UPDATE complaints
         SET status = ?, rejection_reason = ?, resolved_at = ?, purge_after = ?, photo_url = CASE WHEN ? = 'resolved' THEN NULL ELSE photo_url END, updated_at = ?
         WHERE complaint_id = ?`
      )
        .bind(status, status === 'rejected' ? rejectionReason : null, resolvedAt, purgeAfter, status, nowIso, complaintId)
        .run();

      await env.DB.prepare(
        `INSERT INTO status_history (id, complaint_id, status, note, updated_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          `hist_${randomToken(8)}`,
          complaintId,
          status,
          note || `Updated by ${user.name} (${status.replace('_', ' ')})`,
          user.id,
          nowIso
        )
        .run();

      if (status === 'resolved') {
        await env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE complaint_id = ?')
          .bind(complaintId)
          .run();
      }

      return json({ ok: true, status, wiped: false, purgeAfter, updatedAt: nowIso });
    }

    // Admin: List all complaints (auto-sweeps expired >1 month resolved records first)
    if (path === '/admin/complaints' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      await purgeExpiredResolvedComplaints(env);

      const status = url.searchParams.get('status');
      const category = url.searchParams.get('category');

      let query =
        'SELECT c.*, u.name AS submitted_by_name, u.email AS submitted_by_email FROM complaints c LEFT JOIN users u ON u.id = c.user_id WHERE 1=1';
      const bindings: unknown[] = [];

      if (status && VALID_STATUSES.has(status)) {
        query += ' AND c.status = ?';
        bindings.push(status);
      }
      if (category && VALID_CATEGORIES.has(category)) {
        query += ' AND c.category = ?';
        bindings.push(category);
      }
      query += ' ORDER BY c.created_at DESC';

      const stmt = env.DB.prepare(query);
      const { results } =
        bindings.length > 0
          ? await stmt.bind(...bindings).all<ComplaintRow>()
          : await stmt.all<ComplaintRow>();

      return json({ complaints: results.map(mapComplaint) }, 200);
    }

    // Admin: Update complaint status + append audit history
    const adminStatusMatch = path.match(/^\/admin\/complaints\/([^/]+)\/status$/);
    if (adminStatusMatch && method === 'PATCH') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const complaintId = decodeURIComponent(adminStatusMatch[1]).trim().toUpperCase();
      const existing = await env.DB.prepare('SELECT * FROM complaints WHERE complaint_id = ?')
        .bind(complaintId)
        .first<ComplaintRow>();
      if (!existing) {
        return json({ error: 'Complaint not found.' }, 404);
      }

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const status = String(body?.status || '');
      const note = String(body?.note || '').trim();
      const rejectionReason =
        typeof body?.rejectionReason === 'string' ? body.rejectionReason.trim() : null;

      if (!VALID_STATUSES.has(status)) {
        return json({ error: 'Invalid status value.' }, 400);
      }
      if (status === 'rejected' && !rejectionReason) {
        return json({ error: 'A rejection reason is required when rejecting a complaint.' }, 400);
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const resolvedAt = status === 'resolved' ? nowIso : null;
      const purgeAfter =
        status === 'resolved' ? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString() : null;

      await env.DB.prepare(
        `UPDATE complaints
         SET status = ?, rejection_reason = ?, resolved_at = ?, purge_after = ?, photo_url = CASE WHEN ? = 'resolved' THEN NULL ELSE photo_url END, updated_at = ?
         WHERE complaint_id = ?`
      )
        .bind(status, status === 'rejected' ? rejectionReason : null, resolvedAt, purgeAfter, status, nowIso, complaintId)
        .run();

      await env.DB.prepare(
        `INSERT INTO status_history (id, complaint_id, status, note, updated_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          `hist_${randomToken(8)}`,
          complaintId,
          status,
          note || `Status updated to ${status.replace('_', ' ')}`,
          user.id,
          nowIso
        )
        .run();

      return json({ ok: true, status, purgeAfter, updatedAt: nowIso }, 200);
    }

    // Admin: Purge completed reports (either >30 days expired OR forceAllCompleted)
    if (path === '/admin/complaints/purge-completed' && method === 'POST') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const forceAll = body?.forceAll === true;

      if (forceAll) {
        const { results } = await env.DB.prepare(
          "SELECT complaint_id FROM complaints WHERE status IN ('resolved', 'rejected')"
        ).all<{ complaint_id: string }>();
        for (const r of results) {
          await env.DB.prepare('DELETE FROM notifications WHERE complaint_id = ?').bind(r.complaint_id).run();
          await env.DB.prepare('DELETE FROM status_history WHERE complaint_id = ?').bind(r.complaint_id).run();
          await env.DB.prepare('DELETE FROM complaints WHERE complaint_id = ?').bind(r.complaint_id).run();
        }
        return json({ ok: true, deletedCount: results.length });
      }

      const deletedCount = await purgeExpiredResolvedComplaints(env);
      return json({ ok: true, deletedCount });
    }

    // Admin: Delete a specific complaint report & all associated photos/data
    const adminDeleteComplaintMatch = path.match(/^\/admin\/complaints\/([^/]+)$/);
    if (adminDeleteComplaintMatch && method === 'DELETE') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const complaintId = decodeURIComponent(adminDeleteComplaintMatch[1]).trim().toUpperCase();
      await env.DB.prepare('DELETE FROM notifications WHERE complaint_id = ?').bind(complaintId).run();
      await env.DB.prepare('DELETE FROM status_history WHERE complaint_id = ?').bind(complaintId).run();
      await env.DB.prepare('DELETE FROM complaints WHERE complaint_id = ?').bind(complaintId).run();
      return json({ ok: true, complaintId });
    }

    // Admin: User Management (List, Add Citizen/Official/Admin, Edit User Settings, Delete User)
    if (path === '/admin/users' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const { results } = await env.DB.prepare(
        'SELECT * FROM users ORDER BY created_at DESC'
      ).all<UserRow>();
      return json({ users: results.map((u) => sanitizeUser(u, env)) });
    }

    if (path === '/admin/users' && method === 'POST') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const name = String(body?.name || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const role = VALID_ROLES.has(String(body?.role || '')) ? String(body?.role) : 'citizen';
      const departmentRaw = String(body?.department || '').trim().toLowerCase();
      const department =
        role === 'official' && VALID_DEPARTMENTS.has(departmentRaw)
          ? departmentRaw
          : role === 'admin'
            ? 'all'
            : null;
      const langRaw = String(body?.preferredLanguage || 'en');
      const preferredLanguage = VALID_LANGUAGES.has(langRaw) ? langRaw : 'en';

      if (name.length < 2) return json({ error: 'Name must be at least 2 characters.' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid email address required.' }, 400);
      }
      if (password.length < 6) return json({ error: 'Password must be at least 6 characters.' }, 400);
      if (role === 'official' && !department) {
        return json({ error: 'Department is required for official accounts.' }, 400);
      }

      const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (existing) return json({ error: 'Email already registered.' }, 409);

      const uid = `${role === 'official' ? 'off' : 'usr'}_${randomToken(12)}`;
      const salt = randomToken(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO users (id, name, email, password_hash, password_salt, role, department, preferred_language, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(uid, name, email, passwordHash, salt, role, department, preferredLanguage, now, now)
        .run();

      const created = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(uid).first<UserRow>();
      await writeSecurityAuditLog(env, user, 'create_user', email);
      return json({ ok: true, user: created ? sanitizeUser(created, env) : null }, 201);
    }

    const adminUserMatch = path.match(/^\/admin\/users\/([^/]+)$/);
    if (adminUserMatch && method === 'PATCH') {
      const admin = await getAuthenticatedUser(request, env);
      if (!admin) return json({ error: 'Authentication required.' }, 401);
      if (admin.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const targetId = decodeURIComponent(adminUserMatch[1]);
      const target = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(targetId)
        .first<UserRow>();
      if (!target) return json({ error: 'User not found.' }, 404);
      if (isSuperAdminUser(target, env) && !isSuperAdminUser(admin, env)) {
        return json({ error: 'Only a Super Admin can modify a Super Admin account.' }, 403);
      }

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const name = body?.name ? String(body.name).trim() : target.name;
      const role =
        typeof body?.role === 'string' && VALID_ROLES.has(body.role) ? body.role : target.role;
      const departmentRaw =
        typeof body?.department === 'string' ? body.department.trim().toLowerCase() : target.department || '';
      const department =
        role === 'official' && VALID_DEPARTMENTS.has(departmentRaw)
          ? departmentRaw
          : role === 'admin'
            ? 'all'
            : null;
      const preferredLanguage =
        typeof body?.preferredLanguage === 'string' && VALID_LANGUAGES.has(body.preferredLanguage)
          ? body.preferredLanguage
          : target.preferred_language;
      const now = new Date().toISOString();

      let passwordHash = target.password_hash;
      let passwordSalt = target.password_salt;
      if (typeof body?.newPassword === 'string' && body.newPassword.length >= 6) {
        passwordSalt = randomToken(16);
        passwordHash = await hashPassword(body.newPassword, passwordSalt);
      }

      await env.DB.prepare(
        `UPDATE users SET name = ?, role = ?, department = ?, preferred_language = ?, password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?`
      )
        .bind(name, role, department, preferredLanguage, passwordHash, passwordSalt, now, targetId)
        .run();

      const updated = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(targetId)
        .first<UserRow>();
      await writeSecurityAuditLog(env, admin, 'update_user', target.email);
      return json({ ok: true, user: updated ? sanitizeUser(updated, env) : null });
    }

    if (adminUserMatch && method === 'DELETE') {
      const admin = await getAuthenticatedUser(request, env);
      if (!admin) return json({ error: 'Authentication required.' }, 401);
      if (admin.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const targetId = decodeURIComponent(adminUserMatch[1]);
      if (targetId === admin.id) {
        return json({ error: 'You cannot delete your own active admin account.' }, 400);
      }
      const target = await env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(targetId)
        .first<UserRow>();
      if (target && isSuperAdminUser(target, env)) {
        return json({ error: 'Protected Super Admin accounts cannot be deleted.' }, 403);
      }
      const { results: targetComplaints } = await env.DB.prepare(
        'SELECT complaint_id FROM complaints WHERE user_id = ?'
      )
        .bind(targetId)
        .all<{ complaint_id: string }>();
      for (const c of targetComplaints) {
        await env.DB.prepare('DELETE FROM notifications WHERE complaint_id = ?')
          .bind(c.complaint_id)
          .run();
        await env.DB.prepare('DELETE FROM status_history WHERE complaint_id = ?')
          .bind(c.complaint_id)
          .run();
      }
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetId).run();
      await env.DB.prepare('DELETE FROM complaints WHERE user_id = ?').bind(targetId).run();
      await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(targetId).run();
      if (target) {
        await writeSecurityAuditLog(env, admin, 'delete_user', target.email);
      }
      return json({ ok: true });
    }

    // Admin / Officials: Edit full complaint record in Cloudflare D1 + append audit log
    const adminEditMatch = path.match(/^\/admin\/complaints\/([^/]+)$/);
    if (adminEditMatch && method === 'PATCH') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const complaintId = decodeURIComponent(adminEditMatch[1]).trim().toUpperCase();
      const existing = await env.DB.prepare('SELECT * FROM complaints WHERE complaint_id = ?')
        .bind(complaintId)
        .first<ComplaintRow>();
      if (!existing) {
        return json({ error: 'Complaint not found.' }, 404);
      }

      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const category =
        typeof body?.category === 'string' && VALID_CATEGORIES.has(body.category)
          ? body.category
          : existing.category;
      const description =
        typeof body?.description === 'string' && body.description.trim().length > 0
          ? body.description.trim().slice(0, 2000)
          : existing.description;
      const locationText =
        typeof body?.locationText === 'string' && body.locationText.trim().length > 0
          ? body.locationText.trim().slice(0, 500)
          : existing.location_text;
      const status =
        typeof body?.status === 'string' && VALID_STATUSES.has(body.status)
          ? body.status
          : existing.status;
      const rejectionReason =
        status === 'rejected'
          ? String(body?.rejectionReason ?? existing.rejection_reason ?? '').trim()
          : null;
      const note = String(body?.note || '').trim();

      if (status === 'rejected' && !rejectionReason) {
        return json({ error: 'A rejection reason is required when status is rejected.' }, 400);
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const resolvedAt = status === 'resolved' ? existing.resolved_at || nowIso : null;
      const purgeAfter =
        status === 'resolved'
          ? existing.purge_after || new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
          : null;

      await env.DB.prepare(
        `UPDATE complaints
         SET category = ?, description = ?, location_text = ?, status = ?, rejection_reason = ?, resolved_at = ?, purge_after = ?, photo_url = CASE WHEN ? = 'resolved' THEN NULL ELSE photo_url END, updated_at = ?
         WHERE complaint_id = ?`
      )
        .bind(
          category,
          description,
          locationText,
          status,
          rejectionReason,
          resolvedAt,
          purgeAfter,
          status,
          nowIso,
          complaintId
        )
        .run();

      await env.DB.prepare(
        `INSERT INTO status_history (id, complaint_id, status, note, updated_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          `hist_${randomToken(8)}`,
          complaintId,
          status,
          note || `Official updated complaint record (${status.replace('_', ' ')})`,
          user.id,
          nowIso
        )
        .run();

      const updated = await env.DB.prepare('SELECT * FROM complaints WHERE complaint_id = ?')
        .bind(complaintId)
        .first<ComplaintRow>();

      return json({ ok: true, complaint: updated ? mapComplaint(updated) : null }, 200);
    }

    // Admin Only: Portal domain, login URL configuration, security toggles & D1 diagnostics
    if (path === '/admin/settings' && method === 'GET') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      // Purge expired sessions automatically to keep D1 clean
      await env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?')
        .bind(new Date().toISOString())
        .run()
        .catch(() => undefined);

      const [{ results: rawSettings }, usersCount, complaintsCount, historyCount, auditLogsRes] =
        await Promise.all([
          env.DB.prepare('SELECT setting_key, setting_value, updated_at FROM portal_settings').all<{
            setting_key: string;
            setting_value: string;
            updated_at: string;
          }>(),
          env.DB.prepare('SELECT COUNT(*) AS count FROM users').first<{ count: number }>(),
          env.DB.prepare('SELECT COUNT(*) AS count FROM complaints').first<{ count: number }>(),
          env.DB.prepare('SELECT COUNT(*) AS count FROM status_history').first<{ count: number }>(),
          env.DB.prepare(
            'SELECT id, actor_email, action, target, created_at FROM security_audit_logs ORDER BY created_at DESC LIMIT 20'
          )
            .all<{ id: string; actor_email: string; action: string; target: string; created_at: string }>()
            .catch(() => ({ results: [] })),
        ]);

      // Mask sensitive API key material in API responses
      const hasDbElevenKey = rawSettings.some(
        (s) => s.setting_key === 'elevenlabs_api_key' && s.setting_value.trim().length > 0
      );
      const settings = rawSettings.filter((s) => s.setting_key !== 'elevenlabs_api_key');

      return json({
        settings,
        isSuperAdmin: isSuperAdminUser(user, env),
        elevenLabsConfigured: Boolean(env.ELEVENLABS_API_KEY?.trim() || hasDbElevenKey),
        databaseConfirmed: true,
        databaseQuota: '10 GB Cloudflare D1 Free Storage Plan',
        tables: {
          users: Number(usersCount?.count ?? 0),
          complaints: Number(complaintsCount?.count ?? 0),
          statusHistory: Number(historyCount?.count ?? 0),
        },
        auditLogs: auditLogsRes.results,
      });
    }

    if (path === '/admin/settings' && method === 'PATCH') {
      const user = await getAuthenticatedUser(request, env);
      if (!user) return json({ error: 'Authentication required.' }, 401);
      if (user.role !== 'admin') return json({ error: 'Admin access required.' }, 403);

      const superAdmin = isSuperAdminUser(user, env);
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const now = new Date().toISOString();

      const upsertSetting = async (key: string, val: string) => {
        await env.DB.prepare(
          `INSERT INTO portal_settings (setting_key, setting_value, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at`
        )
          .bind(key, val, now)
          .run();
      };

      if (typeof body?.adminLoginPath === 'string') {
        let loginPath = body.adminLoginPath.trim();
        if (!loginPath.startsWith('/')) loginPath = `/${loginPath}`;
        loginPath = loginPath.replace(/\/+$/, '') || '/official-portal-access';
        await upsertSetting('admin_login_path', loginPath);
        await writeSecurityAuditLog(env, user, 'update_admin_path', loginPath);
      }

      if (typeof body?.adminDomain === 'string') {
        const domain = body.adminDomain.trim().toLowerCase();
        await upsertSetting('admin_domain', domain);
        await writeSecurityAuditLog(env, user, 'update_admin_domain', domain);
      }

      if (typeof body?.googleClientId === 'string') {
        const gid = body.googleClientId.trim();
        await upsertSetting('google_client_id', gid);
        await writeSecurityAuditLog(env, user, 'update_google_oauth', gid ? 'configured' : 'cleared');
      }

      if (typeof body?.elevenLabsVoiceId === 'string' && body.elevenLabsVoiceId.trim()) {
        const vid = body.elevenLabsVoiceId.trim();
        await upsertSetting('elevenlabs_voice_id', vid);
        await writeSecurityAuditLog(env, user, 'update_voice_id', vid);
      }

      // Super Admin Exclusives: Toggle Demo Citizen/Admin accounts & manage ElevenLabs API Key
      if (typeof body?.demoCitizenEnabled === 'boolean') {
        if (!superAdmin) {
          return json({ error: 'Only a Super Admin can enable or disable Demo Citizen access.' }, 403);
        }
        await upsertSetting('demo_citizen_enabled', body.demoCitizenEnabled ? 'true' : 'false');
        await writeSecurityAuditLog(
          env,
          user,
          'toggle_demo_citizen',
          String(body.demoCitizenEnabled)
        );
      }

      if (typeof body?.demoAdminEnabled === 'boolean') {
        if (!superAdmin) {
          return json({ error: 'Only a Super Admin can enable or disable Demo Admin access.' }, 403);
        }
        await upsertSetting('demo_admin_enabled', body.demoAdminEnabled ? 'true' : 'false');
        await writeSecurityAuditLog(env, user, 'toggle_demo_admin', String(body.demoAdminEnabled));
      }

      if (typeof body?.elevenLabsApiKey === 'string') {
        if (!superAdmin) {
          return json({ error: 'Only a Super Admin can update the ElevenLabs API key.' }, 403);
        }
        await upsertSetting('elevenlabs_api_key', body.elevenLabsApiKey.trim());
        await writeSecurityAuditLog(
          env,
          user,
          'update_elevenlabs_key',
          body.elevenLabsApiKey.trim() ? 'updated' : 'cleared'
        );
      }

      if (typeof body?.siteEnabled === 'boolean') {
        if (!superAdmin) {
          return json({ error: 'Only a Super Admin can take down or restart the website.' }, 403);
        }
        await upsertSetting('site_enabled', body.siteEnabled ? 'true' : 'false');
        await writeSecurityAuditLog(
          env,
          user,
          body.siteEnabled ? 'restart_website' : 'take_down_website',
          String(body.siteEnabled)
        );
      }

      if (typeof body?.siteOfflineMessage === 'string') {
        if (!superAdmin) {
          return json({ error: 'Only a Super Admin can update the website offline notice.' }, 403);
        }
        await upsertSetting('site_offline_message', body.siteOfflineMessage.trim());
      }

      const { results: rawSettings } = await env.DB.prepare(
        'SELECT setting_key, setting_value, updated_at FROM portal_settings'
      ).all<{ setting_key: string; setting_value: string; updated_at: string }>();

      return json({
        ok: true,
        settings: rawSettings.filter((s) => s.setting_key !== 'elevenlabs_api_key'),
      });
    }

    return json({ error: `Not found: ${method} ${path}` }, 404);
  } catch (err) {
    console.error('API Error:', err);
    return json({ error: 'Internal server error.' }, 500);
  }
}

# Suno Saathi — Awaaz Se Sarkari Seva

> **Independent Hackathon Prototype Notice:** Suno Saathi is an independent voice-first civic complaint reporting and tracking prototype built for Hackathon Round 2. It is **not** an official government portal and does not submit complaints to real government departments.

Suno Saathi enables citizens in India—especially elderly users, first-time smartphone users, and people who find complicated digital forms difficult—to report and track local civic issues simply by speaking in their preferred language.

---

## Key Features

- **Systematic 3-Step Flow:** Fast-loading **1. Intro Screen** → **2. Sign-In Portal** (Citizen & Admin) → **3. Main Activity Hub** (`Voice Saathi`, `Dashboard`, `Track Complaint`, `Admin`).
- **Two-Way Voice Assistant (STT + TTS):** Built on browser-native Web Speech APIs (`SpeechRecognition` / `webkitSpeechRecognition` + `SpeechSynthesis`) with zero paid AI APIs or secret keys required.
- **Separated Live Voice Session & Settings:** On Voice Saathi, the **Live Voice Session** stands alone with a clean microphone/status screen, while the **Chat Transcript** is hidden by default behind a `Chat (N)` toggle and all controls (Language, Voice/Text mode, Voice/Speed/Volume, Theme) live inside a **Settings (`⚙️`)** modal.
- **Multilingual Experience (English Default):** Defaults to **English (`en-IN`)**, and supports **Hindi (`hi-IN`)**, **Hinglish**, **Bhojpuri**, and **Maithili** (with transparent browser/device compatibility notices and automatic Hindi/Text fallbacks when native regional speech engines are absent).
- **Light & Dark Theme Toggle:** Instant Light/Dark mode switch in the top header (`Light` / `Dark` switch) and inside Voice Saathi Settings, persisted in `localStorage`.
- **Four Civic Categories:**
  1. Road Damage / Potholes
  2. Broken Streetlights
  3. Water Supply Problems
  4. Garbage Collection / Sanitation
- **Guided Form Fallback & Photo Upload:** Step-by-step form with GPS geolocation (graceful fallback to manual entry), optional image attachment (up to 5 MB JPEG/PNG/WebP/HEIC), and `localStorage` draft protection.
- **Unique Complaint IDs & Sanitized Public Tracking:** Generates unique IDs (`SS-2026-XXXXXX`) with a 5-stage visual timeline (`Submitted` → `Under Review` → `In Progress` → `Resolved` / `Rejected`). Public tracking returns sanitized location summaries without exposing citizen PII (`userId`, email, GPS coordinates, or private photos).
- **Role-Based Admin Dashboard:** Search, filter by status/category, inspect complaint details & photos, update statuses, append audit-trailed status history in Cloudflare D1, and enforce rejection reasons.
- **Installable PWA:** Web app manifest, icons, offline indicator, and app-shell service worker.

---

## Technology Stack (100% Cloudflare + React)

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Backend & Database (Cloudflare Only):** Cloudflare Pages Functions (`/api/*`) + Cloudflare D1 (`sunosaathi-db` SQLite) with PBKDF2-SHA256 authentication & server-enforced RBAC
- **Voice:** Browser-native Web Speech API (Speech Recognition & Speech Synthesis)
- **Local Dev & Reproducibility:** Docker Compose (`wrangler pages dev` + local Cloudflare D1 SQLite)
- **Hosting:** Cloudflare Pages + Cloudflare Pages Functions (`https://sunosaathi.pages.dev`)

---

- **Live Hosted App (Cloudflare Pages + D1):** https://sunosaathi.pages.dev
- **Public GitHub Repository:** https://github.com/risav-raj/sunosaathi

## Quick Start with Docker (Recommended)

No `.env` file, paid API keys, or cloud credentials are required.

```bash
docker compose up --build
```

Once healthy:
- **Suno Saathi App & `/api/*` Backend:** http://localhost:3000

Docker automatically builds the React frontend, applies Cloudflare D1 schema migrations (`migrations/0001_init.sql`) and seed data (`migrations/seed.sql`) into local D1 SQLite, and starts Cloudflare Pages Functions on port `3000`.

### Demo Accounts (Local Docker / Dev Mode Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| Citizen Demo | `citizen@demo.sunosaathi.app` | `demo123456` |
| Admin Demo | `admin@demo.sunosaathi.app` | `admin123456` |

---

## Local Development (Without Docker)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the frontend bundle and initialize local D1 SQLite:
   ```bash
   npm run build
   npm run db:init:local
   ```
3. Run Cloudflare Pages Functions + SPA locally on `http://localhost:3000`:
   ```bash
   npx wrangler pages dev dist --port=3000 --ip=127.0.0.1 --binding DEMO_MODE=true
   ```
   Or run Vite HMR (`npm run dev` on `:3000`, which proxies `/api` to `:8788`) alongside `npx wrangler pages dev dist --port=8788 --binding DEMO_MODE=true`.

---

## Environment Variables

The app runs out of the box with defaults even without a `.env` file. See [`.env.example`](.env.example) for optional overrides:

- `VITE_API_BASE_URL` (optional; defaults to same-origin `/api`)
- `VITE_DEMO_MODE` (`true` to display quick Demo Login buttons in local Docker/dev builds)

---

## Testing & Verification

```bash
npm run lint    # oxlint static analysis
npm run build   # TypeScript check (tsc -b) + Vite production bundle
npm test        # Vitest unit & voice flow tests
```

With Docker or local Wrangler running on `http://localhost:3000`, verify D1 API security, isolation, and admin workflow:

```bash
node scripts/verify-cloudflare-api.mjs http://localhost:3000 --demo
```

---

## Cloudflare Pages Deployment (Frontend + Backend Together)

Both frontend (`dist/`) and backend (`functions/api/[[route]].ts` + D1 `sunosaathi-db`) deploy in one step:

1. Create D1 database and set `database_id` in `wrangler.toml`:
   ```bash
   npx wrangler d1 create sunosaathi-db
   npx wrangler d1 execute sunosaathi-db --remote --file=migrations/0001_init.sql --yes
   ```
2. Build and deploy:
   ```bash
   npm run build
   npx wrangler pages deploy dist --project-name=sunosaathi --branch=main
   ```

---

## Security Notes

- **Password Hashing & Bearer Sessions:** User passwords are hashed with Web Crypto PBKDF2-SHA256 (100,000 iterations) in Cloudflare Pages Functions; sessions use random 256-bit tokens stored in D1 with expiration.
- **Zero Client Self-Promotion:** Registration always creates `role = 'citizen'`. Admin endpoints verify `user.role === 'admin'` from the D1 `users` table on every request.
- **Complaint Isolation:** Citizens can read only their own full complaint records; other citizens receive `403 Forbidden`.
- **PII-Free Public Tracking:** Unauthenticated `GET /api/complaints/:id` strips `userId`, `userEmail`, GPS coordinates, photo payloads, and `updatedBy`, and truncates `locationText` to `<= 60` characters.

---

## Project Documentation

- [Architecture Overview](docs/architecture.md)
- [YouTube Demo Script (≤ 3 min)](docs/demo-script.md)
- [Pitch Deck PDF](docs/pitch-deck.pdf)
- [QA Report](docs/qa-report.md)

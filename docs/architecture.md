# Suno Saathi — System Architecture

## 1. High-Level Overview

Suno Saathi is a React + TypeScript Single Page Application backed **100% by Cloudflare** (**Cloudflare Pages** for static frontend delivery, **Cloudflare Pages Functions** for `/api/*` REST handlers, and **Cloudflare D1** SQLite for persistent auth, complaints, and audit history) alongside **browser-native Web Speech APIs** (Speech Recognition and Speech Synthesis).

```text
+-------------------------------------------------------------------+
|                   Citizen / Admin Browser (PWA)                   |
|  React 19 + TypeScript + Tailwind CSS v4 + Dark/Light Theme       |
|                                                                   |
|  +-------------------------+   +-------------------------------+  |
|  | Voice Engine (src/voice)|   | Service Layer (src/services)  |  |
|  | - speechRecognition     |   | - apiClient.ts                |  |
|  | - ttsService            |   | - authService.ts              |  |
|  | - ConversationController|   | - complaintService.ts         |  |
|  |   (Live UI / Hidden Chat|   | - storageService.ts           |  |
|  |    + Settings Modal)    |   +---------------+---------------+  |
|  +-------------------------+                   | HTTPS / JSON     |
+------------------------------------------------|------------------+
                                                 | /api/*
                                                 v
+-------------------------------------------------------------------+
|          Cloudflare Edge / Local Docker (wrangler pages dev)      |
|  +-------------------------------------------------------------+  |
|  | Cloudflare Pages Functions (functions/api/[[route]].ts)     |  |
|  | - PBKDF2-SHA256 Auth + Bearer Sessions                      |  |
|  | - RBAC Enforcement (citizen vs admin)                       |  |
|  | - PII-Free Sanitized Public Tracking                        |  |
|  +------------------------------+------------------------------+  |
|                                 | SQL Binding (env.DB)            |
|                                 v                                 |
|  +-------------------------------------------------------------+  |
|  | Cloudflare D1 SQLite Database (sunosaathi-db)               |  |
|  | - users | sessions | complaints | status_history            |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
```

---

## 2. Voice Architecture (`src/voice/` & `src/pages/VoiceAssistantPage.tsx`)

- **Separated Live Voice Session & Hidden Chat:**
  - The main canvas displays only the clean **Live Voice Session** card: current step prompt, listening/speaking animation, large Tap-to-Speak / Stop button, inline text reply box, and final review confirmation.
  - Full conversational chat messages are hidden by default and revealed only on demand via the **`Chat (N)` / `Hide Chat`** header button.
  - All customization controls (language selector, Voice vs. Text mode, TTS voice selection, speech speed, volume, chat toggle, and **Light/Dark Theme Switch**) live behind the **Settings (`⚙️`)** modal.
- **`ttsService.ts`**:
  - Loads browser voices asynchronously and chooses the best match for English (`en-IN`), Hindi (`hi-IN`), Hinglish, Bhojpuri, or Maithili with truthful availability notes.
  - Cancels active speech before starting new utterances to avoid overlaps.
- **`speechRecognitionService.ts`**:
  - Wraps `window.SpeechRecognition` / `window.webkitSpeechRecognition` with user-friendly error mapping.
- **`voiceConversationController.ts`**:
  - Deterministic state machine (`problem_description` → `category_clarification` → `category_followup` → `location` → `photo` → `summary` → `completed`) with rules-based detection across English, Hinglish, and Hindi.

---

## 3. Cloudflare D1 Database Schema (`migrations/0001_init.sql`)

- **`users`**: `id`, `email` (unique), `name`, `password_hash`, `role` (`'citizen' | 'admin'`), `preferred_language`, `created_at`, `updated_at`.
- **`sessions`**: `token` (PK), `user_id` (FK -> `users.id`), `expires_at`, `created_at`.
- **`complaints`**: `complaint_id` (`SS-2026-XXXXXX`), `user_id`, `user_email`, `user_name`, `category`, `description`, `location_text`, `latitude`, `longitude`, `photo_url`, `preferred_language`, `status`, `rejection_reason`, `input_mode`, `created_at`, `updated_at`.
- **`status_history`**: `id`, `complaint_id` (FK -> `complaints.complaint_id`), `status`, `note`, `updated_by`, `created_at`.

---

## 4. API Routes (`functions/api/[[route]].ts`)

| Endpoint | Auth | Behavior |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Verifies Worker + D1 connectivity |
| `POST /api/auth/register` | Public | Creates citizen account (`role='citizen'`) + session token |
| `POST /api/auth/login` | Public | Verifies PBKDF2-SHA256 hash + issues session token |
| `POST /api/auth/demo` | Local Demo (`DEMO_MODE=true`) | One-click demo sign-in (`citizen` / `admin`) |
| `GET /api/auth/me` | Bearer | Returns active user profile |
| `PATCH /api/auth/profile` | Bearer | Updates `name` / `preferredLanguage` |
| `POST /api/auth/logout` | Bearer | Deletes active session row |
| `GET /api/complaints` | Citizen/Admin | Lists only the authenticated citizen's complaints |
| `POST /api/complaints` | Citizen/Admin | Validates & stores complaint + initial `submitted` history |
| `GET /api/complaints/:id` | Public / Owner / Admin | Owner/Admin gets full view; other signed-in citizens get `403`; anonymous gets PII-free public view |
| `GET /api/admin/complaints` | Admin only | Lists all complaints with filter parameters |
| `PATCH /api/admin/complaints/:id/status` | Admin only | Updates complaint status & appends `status_history` row |

---

## 5. Docker Architecture

- `Dockerfile` uses `node:22-bookworm-slim` (required for `workerd` glibc support), builds `dist/` with `VITE_DEMO_MODE=true`, and launches `scripts/start-cloudflare-local.sh`.
- `scripts/start-cloudflare-local.sh` runs `wrangler d1 execute --local` for `0001_init.sql` and `seed.sql`, then runs `wrangler pages dev dist --port=3000 --ip=0.0.0.0 --binding DEMO_MODE=true`.
- Local D1 SQLite data persists in the Docker volume `cloudflare-d1-state:/app/.wrangler/state`.

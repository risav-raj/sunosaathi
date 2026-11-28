# Suno Saathi — YouTube Demo Video Plan (Max 3 Minutes)

- **Suggested Video Title:** Suno Saathi | Voice-First Civic Complaint Prototype on Cloudflare (Awaaz Se Sarkari Seva)
- **Suggested Video Description:**
  > Suno Saathi ("Awaaz Se Sarkari Seva") is a voice-first civic complaint reporting and tracking prototype built on Cloudflare Pages, Cloudflare Pages Functions, and Cloudflare D1.
  >
  > Features demonstrated:
  > - Clean 3-step flow: Intro Screen -> Citizen/Admin Sign-In Portal -> Main Activity
  > - Separated Live Voice Session UI (with Chat Transcript hidden by default and Settings behind ⚙️)
  > - Light & Dark mode toggle switch in the header and settings modal
  > - Two-way browser-native Voice Assistant (STT + TTS) in English, Hindi, Hinglish, Bhojpuri, and Maithili
  > - Unique Complaint ID generation (`SS-2026-XXXXXX`), sanitized tracking, and Role-Based Admin Dashboard
  > - One-command local startup with `docker compose up --build`
  >
  > Note: Suno Saathi is an independent hackathon prototype and is not affiliated with any government department.

---

## Timestamped Script (Total: 2:50)

### 0:00 – 0:25 | Intro Screen & Light/Dark Theme
- **Visual:** Open Suno Saathi at `http://localhost:3000` (or `https://sunosaathi.pages.dev`). Show the clean **1. Intro** screen (English default, 5-language pills, 4 civic categories), and toggle the **Light / Dark** switch in the header.
- **Narration:**
  > "Millions of citizens struggle with complicated, text-heavy civic forms. Meet Suno Saathi—Awaaz Se Sarkari Seva—an independent voice-first civic complaint reporting and tracking prototype running 100% on Cloudflare Pages, Pages Functions, and Cloudflare D1, with accessible Light and Dark modes."

### 0:25 – 0:45 | Fast Login Portal -> Main Activity
- **Visual:** Click **Sign In / Get Started**, show Step 2 (**Sign In Portal**), and click **Citizen Demo** (or register a new citizen account) to land cleanly on **Main Activity** (`/dashboard`).
- **Narration:**
  > "The redesigned Login Portal takes citizens or admins straight into the Main Activity Hub in seconds."

### 0:45 – 1:35 | Live Voice Session, Settings Modal & Hidden Chat
- **Visual:** Open **Voice Saathi** (`/dashboard/voice`). Show the clean **Live Voice Session** screen (chat transcript is hidden!). Open the **Settings (`⚙️`)** icon to switch language/voice speed or toggle Dark Mode, close settings, tap **Tap to Speak**, report *"There is a big pothole on Main Road near Market Chowk"*, confirm location/photo, and click **Chat (N)** briefly to show the optional transcript drawer. Submit the complaint to generate `SS-2026-XXXXXX`.
- **Narration:**
  > "Notice how the Live Voice Session stays clean and distraction-free—all settings are neatly tucked behind the gear icon, and the written chat history stays hidden unless you choose to open it. After confirming the summary, Suno Saathi saves the complaint to Cloudflare D1 and generates a unique tracking ID."

### 1:35 – 2:10 | Sanitized Tracking & Privacy
- **Visual:** Track `SS-2026-XXXXXX` while logged in, then paste the URL in an incognito tab to show sanitized public tracking.
- **Narration:**
  > "Anyone with a tracking ID can view the 5-stage progress timeline, while private citizen emails, GPS coordinates, and photos stay protected by server-side access checks."

### 2:10 – 2:35 | Admin Dashboard & D1 Persistence
- **Visual:** Sign in as Admin, filter complaints, update status from `Submitted` to `In Progress`, and refresh the tracking timeline.

### 2:35 – 2:50 | Docker & Cloudflare Architecture
- **Visual:** Show `docker compose up --build` serving both frontend and local Cloudflare D1 backend at `http://localhost:3000` with zero API keys.

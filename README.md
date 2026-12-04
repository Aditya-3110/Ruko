# Ruko (रुको)

Voice-first mobile web app built to help Indians aged 50–65 pause and check suspicious calls, messages, links, or screenshots before acting.

- **Live Demo:** `[Add live deployment link here]`
- **Demo Video:** `[Add demo video link here]`

---

## What Works Right Now

### 1. Home Screen (`/`)
- High-contrast mobile-first UI (`app/page.tsx`) with three primary actions:
  - **Check a Message or Call** → `/check`
  - **I Got Scammed** → `/emergency?spoken=1` (unlocks browser `speechSynthesis` and speaks the urgent `1930` warning immediately on tap)
  - **Practice Saying No** → `/drill`
- Remembers the selected language (`hi`, `en`, `hinglish`) across all pages using `localStorage` (`ruko_language`).

### 2. Part A: Scam Checker (`/check` + `POST /api/check`)
- **Voice & Screenshot Input:** Tap-to-speak Web Speech API (`SpeechRecognition`) with `continuous = false`, client-side screenshot resizing via HTML `<canvas>` (max `1280px` JPEG at `0.8` quality), and a fallback text input.
- **Fast Local Lost-Money Check:** Detects completed payment or OTP-sharing phrases (`matchesLostMoneyEmergency` in `lib/safety.ts`) before calling the API, immediately speaking the `1930` warning and showing `Call 1930` (`tel:1930`) + `/emergency` buttons.
- **Structured Gemini Analysis:** Calls `gemini-2.5-flash` (5s `AbortController` timeout) with `gemini-2.5-flash-lite` fallback (3s timeout) and returns `{ verdict, reason, nextStep, followUpQuestion, spokenReply }`, capping follow-up questions at 2 and falling back to `"not_sure"` on timeout or API failure.
- **Auto-Spoken Output:** Automatically speaks `spokenReply` aloud using `speechSynthesis` (`hi-IN` / `en-IN`), with color-coded verdict cards and **Listen Again** / **Check Another** controls.

### 3. Part B: Emergency Help (`/emergency` + `POST /api/emergency`)
- **Immediate `1930` Guidance:** Speaks urgent steps on tap (or skips repeat if navigated from the home button with `?spoken=1`) and provides a direct `tel:1930` button.
- **4 Guided Questions:** Collects when it happened, approximate amount, payment method, and caller claim via quick-tap chips, voice input, or text.
- **Summary & Sharing:** Generates a structured complaint summary via Gemini (with deterministic offline fallback in `app/emergency/page.tsx` and `app/api/emergency/route.ts`), reads it aloud, and provides one-tap WhatsApp sharing (`wa.me`) and `cybercrime.gov.in` links.

### 4. Part C: Scam Call Practice Drill (`/drill` + `GET/POST /api/drill`)
- Interactive fake-scam-call practice powered by `lib/drill-engine.ts` and `lib/drill-scenarios.ts`, with optional Gemini line polishing (`gemini-2.5-flash`, 4.5s timeout).
- Flags 4+ consecutive digits (`looksLikeSensitiveNumber`, while allowing `1930`) and provides an end-of-call debrief.

### 5. Safety Guardrails (`lib/safety.ts`)
- Post-generation filter (`isTextSafe`, `filterCheckResponse`) splits responses on punctuation and conjunctions to block instructions asking for OTP, PIN, CVV, password, card/account numbers, screen-sharing apps (AnyDesk/TeamViewer), or money transfers—in English, Hinglish, and Hindi (Devanagari)—while preserving protective warnings (e.g., *"Never share your OTP"*).

---

## Tech Stack
- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + `Inter` and `Noto Sans Devanagari` (`next/font/google`)
- **AI:** Gemini REST API (`gemini-2.5-flash` primary, `gemini-2.5-flash-lite` fallback)
- **Voice:** Browser Web Speech API (`SpeechRecognition` / `speechSynthesis`)

---

## Setup & Running Locally

### 1. Install dependencies
```bash
npm install
```

### 2. Configure `GEMINI_API_KEY`
Copy `.env.local.example` to `.env.local` and add your Gemini API key:
```bash
cp .env.local.example .env.local
```
Edit `.env.local`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Run the development server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 4. Run tests & production build
```bash
node --test tests/safety-and-lost-money.test.mjs
npx tsc --noEmit
npm run build
```

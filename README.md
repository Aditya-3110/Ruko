# Ruko (रुको) — Voice-First Scam Protection for Seniors

> **Pause before you pay, click, or reply.**  
> A voice-first, zero-jargon mobile web app protecting Indians aged 50–65 from phone, WhatsApp, SMS, and UPI scams—in **Hindi**, **English**, and **Hinglish**.

- **Live App:** [ruko-zeta.vercel.app](https://ruko-zeta.vercel.app/)
- **Demo Video:** `[Add demo video link here]`

---

## Why Ruko

Older adults in India are frequently targeted by high-pressure phone and messaging scams (fake KYC updates, courier fee links, `.apk` downloads, screen-sharing traps, and digital-arrest calls). Ruko is designed around **zero-reading, voice-first clarity**:

- **Fits one mobile screen** with oversized tap targets (`44px–160px`), high-contrast `cool-white-slate` surfaces, and `20px+` typography (`Hanken Grotesk` + `Noto Sans Devanagari`).
- **Speaks before it expects reading**, unlocking mobile `speechSynthesis` on the very first tap so audio replies work reliably on iOS Safari and Android Chrome.
- **Built-in safety & reliability**, ensuring the app never asks for an OTP/PIN/CVV, never defaults to `"safe"` on network failure, and routes emergencies directly to **1930** and **cybercrime.gov.in**.

---

## Core Flows

| Route | Purpose | Key Capabilities |
|---|---|---|
| **`/`** | **Home** | Instant triage across 3 actions, persisted language toggle (`हिंदी \| English \| Hinglish`), and a persistent **Call 1930** helpline bar. Tapping **I got scammed** unlocks audio, speaks urgent `1930` guidance immediately, and navigates to `/emergency?spoken=1`. |
| **`/check`** | **Part A — Is This a Scam?** | `160px` tap-to-speak mic (`SpeechRecognition`, `continuous = false`, single `onEnd` submit), client-side `<canvas>` screenshot resizing (`1280px` JPEG @ `0.8`), fast local lost-money keyword detection, up to 2 follow-up questions, color-coded verdict cards, and auto-spoken replies. |
| **`/emergency`** | **Part B — I Got Scammed** | Zero-wait `1930` guidance, 4 calm one-at-a-time questions with quick-tap chips + voice/text fallback, AI-generated complaint summary (with deterministic offline fallback), read-aloud playback, and one-tap **WhatsApp** family sharing. |
| **`/drill`** | **Part C — Practice Saying No** | Safe interactive fake-call practice (`fake_kyc` and other scenarios) powered by `lib/drill-engine.ts` with optional Gemini line polishing, 4+ digit sensitive-number interception (`stopNow` while allowing `1930`), and an end-of-call red-flag debrief. |

---

## Architecture & Engineering Highlights

### 1. Resilience & Latency (`app/api/check`, `app/api/emergency`, `app/api/drill`)
- **Two-Stage Timeout & Model Fallback:** `/api/check` and `/api/emergency` call `gemini-2.5-flash` with a **5-second** `AbortController` timeout and automatically fall back to `gemini-2.5-flash-lite` with a **3-second** timeout on error or timeout.
- **Fail-Safe Verdicts:** If both models fail or time out, `/api/check` never returns `"safe"`—it returns `"not_sure"` in the user's selected language, advising them not to pay or share details and to call their bank's official number.
- **Strict Structured Output:** `/api/check` enforces `responseMimeType: "application/json"` with `{ verdict, reason, nextStep, followUpQuestion, spokenReply }` and caps `followUpQuestion` to `null` once `followUpCount >= 2`.

### 2. Post-Generation Safety Guardrails (`lib/safety.ts`)
- **`isTextSafe` & `filterCheckResponse`:** Splits generated text on punctuation and conjunctions (`but`, `lekin`, `and`, `aur`, `पर`, `लेकिन`, `और`) to block any instruction asking the user to share OTP/PIN/CVV/password/card/account numbers, install screen-sharing apps (AnyDesk/TeamViewer/APK), or transfer money—across **English**, **Hinglish**, and **Hindi (Devanagari)**—while preserving protective warnings (e.g., *"Never share your OTP"* or *"OTP किसी को न बताएं"*).
- **Verdict Preservation:** Unsafe text is replaced with a safe localized fallback while preserving `"scam"` or `"emergency"` verdicts.
- **Lost-Money Detection (`matchesLostMoneyEmergency`):** Triggers instant `1930` guidance for completed payments or shared OTPs (including Hinglish/Hindi forms) while excluding pending questions (`"Should I pay?"`) and routine utility bill checks.

### 3. Mobile Voice & Accessibility (`lib/speech.ts`)
- **Mobile Audio Unlock:** `unlockSpeechSynthesis()` speaks a silent utterance on the first user tap so subsequent async TTS calls succeed on iOS/Android.
- **Explicit Voice Selection:** Listens to `voiceschanged` to select `hi-IN` or `en-IN` voices cleanly, cancelling active TTS before starting `SpeechRecognition`.
- **Language Persistence:** Remembers the selected language across `/`, `/check`, `/emergency`, and `/drill` via `localStorage` (`ruko_language`).

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── check/route.ts        # Gemini scam analysis + safety filter
│   │   ├── drill/route.ts        # Practice drill engine + line polish
│   │   └── emergency/route.ts    # Complaint summary + offline fallback
│   ├── check/page.tsx            # Part A: Voice & screenshot checker
│   ├── drill/page.tsx            # Part C: Scam call practice drill
│   ├── emergency/page.tsx        # Part B: Urgent 1930 + guided summary
│   ├── globals.css               # Cool-white-slate tokens & CSS motion
│   ├── icon.svg                  # Raised-palm Ruko app icon
│   ├── layout.tsx                # Hanken Grotesk + Noto Sans Devanagari
│   └── page.tsx                  # Mobile-first home screen
├── components/
│   ├── Icons.tsx                 # Lucide SVG icon components
│   └── Logo.tsx                  # Ruko raised-palm SVG mark
├── lib/
│   ├── drill-engine.ts           # Deterministic drill turn & debrief logic
│   ├── drill-scenarios.ts        # Localized practice scenarios
│   ├── safety.ts                 # Post-generation safety & lost-money filter
│   ├── speech.ts                 # Web Speech API STT/TTS + audio unlock
│   └── types.ts                  # Shared TypeScript interfaces
├── public/assets/icons/          # Local Lucide SVG assets & credits
└── tests/
    ├── c-drill.test.mjs          # Drill engine tests
    └── safety-and-lost-money.test.mjs
```

---

## Tech Stack
- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS v4, `Hanken Grotesk` + `Noto Sans Devanagari` (`next/font/google`), Lucide SVG icons
- **AI:** Gemini REST API (`gemini-2.5-flash` primary, `gemini-2.5-flash-lite` fallback)
- **Voice:** Browser Web Speech API (`SpeechRecognition` & `speechSynthesis`)

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   Add your Gemini API key to `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run tests, typecheck, and production build**
   ```bash
   node --test tests/safety-and-lost-money.test.mjs
   npx tsc --noEmit
   npm run build
   ```

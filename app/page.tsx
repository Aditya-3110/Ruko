"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getStoredLanguage,
  speakText,
  unlockSpeechSynthesis,
} from "@/lib/speech";
import type { Language } from "@/lib/types";

const URGENT_1930_SPEECH: Record<"hi" | "en" | "hinglish", string> = {
  hi: "घबराइए मत। सबसे पहले अभी 1930 पर कॉल करें और अपने बैंक के ऑफिशियल नंबर पर कॉल करके पेमेंट रुकवाएं।",
  en: "Stay calm. First, call 1930 and your bank's official number right now to freeze the transaction.",
  hinglish:
    "Ghabraaiye mat. Sabse pehle abhi 1930 par call karein aur apne bank ke official number par call karke payment rukwaayein.",
};

export default function HomePage() {
  const router = useRouter();

  function handleEmergencyTap() {
    const lang: Language = getStoredLanguage("hi");
    const speechKey = lang === "en" || lang === "hinglish" ? lang : "hi";
    unlockSpeechSynthesis();
    speakText(URGENT_1930_SPEECH[speechKey], speechKey);
    router.push("/emergency?spoken=1");
  }

  return (
    <main className="flex flex-1 flex-col justify-between bg-[#F3F4F6] px-5 py-6">
      {/* Charcoal Native Hero Status Strip + Wordmark */}
      <header className="animate-fade-slide-up rounded-3xl bg-[#0F172A] p-5 text-white shadow-[0_2px_8px_rgba(15,23,42,0.08),0_12px_28px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <h1 className="text-[26px] font-bold leading-tight tracking-tight text-white">
                Ruko
              </h1>
              <p className="text-[15px] font-medium text-slate-300">
                Scam Protection · फ्रॉड से सुरक्षा
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[14px] font-semibold text-slate-100">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-[#22C55E]"
          />
          <span>Voice Protection Ready / आवाज़ सुरक्षा चालू</span>
        </div>
      </header>

      {/* Primary Tactile Action Cards */}
      <nav
        aria-label="Main actions"
        className="my-6 flex flex-1 flex-col justify-center gap-4"
      >
        {/* Primary Check Card */}
        <Link
          href="/check"
          className="animate-fade-slide-up group flex w-full flex-col justify-between rounded-3xl border border-[#BBF7D0] bg-white p-5 text-[#0F172A] shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#15803D]">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#F0FDF4] px-3 py-1 text-[13px] font-bold tracking-wide text-[#15803D]">
                CHECK
              </span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-[#475569] transition-transform duration-150 group-hover:translate-x-1"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </div>
          </div>

          <div className="mt-4">
            <span className="block text-[23px] font-bold leading-snug text-[#15803D]">
              Check a Message or Call
            </span>
            <span className="mt-0.5 block text-[21px] font-semibold leading-snug text-[#0F172A]">
              मैसेज या कॉल जाँचें
            </span>
            <span className="mt-2 block text-[16px] font-normal text-[#475569]">
              Speak or send a screenshot before you reply
            </span>
          </div>
        </Link>

        {/* Emergency Red Card: I Got Scammed */}
        <button
          type="button"
          onClick={handleEmergencyTap}
          className="animate-fade-slide-up group flex w-full flex-col justify-between rounded-3xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-left text-[#0F172A] shadow-[0_2px_8px_rgba(185,28,28,0.06),0_12px_28px_rgba(185,28,28,0.08)] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <div className="flex w-full items-center justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#B91C1C] text-white">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#FECACA] bg-white px-3 py-1 text-[13px] font-bold tracking-wide text-[#B91C1C]">
                URGENT
              </span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-[#B91C1C] transition-transform duration-150 group-hover:translate-x-1"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </div>
          </div>

          <div className="mt-4">
            <span className="block text-[23px] font-bold leading-snug text-[#B91C1C]">
              I Got Scammed
            </span>
            <span className="mt-0.5 block text-[21px] font-semibold leading-snug text-[#7F1D1D]">
              मेरे साथ फ्रॉड हुआ
            </span>
            <span className="mt-2 block text-[16px] font-medium text-[#475569]">
              Call 1930 &amp; report fast
            </span>
          </div>
        </button>

        {/* Practice Blue Card: Scam Call Drill (Part C) */}
        <Link
          href="/drill"
          className="animate-fade-slide-up group flex w-full flex-col justify-between rounded-3xl border border-[rgba(15,23,42,0.07)] bg-white p-5 text-[#0F172A] shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[13px] font-bold tracking-wide text-[#1D4ED8]">
                PRACTICE
              </span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-[#475569] transition-transform duration-150 group-hover:translate-x-1"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </div>
          </div>

          <div className="mt-4">
            <span className="block text-[23px] font-bold leading-snug text-[#1D4ED8]">
              Practice Saying No
            </span>
            <span className="mt-0.5 block text-[21px] font-semibold leading-snug text-[#0F172A]">
              फ्रॉड से बचने की प्रैक्टिस
            </span>
            <span className="mt-2 block text-[16px] font-medium text-[#475569]">
              Try a fake scam call drill / नकली कॉल पर अभ्यास करें
            </span>
          </div>
        </Link>
      </nav>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/80 pt-4 text-center">
        <p className="text-[15px] font-medium text-[#475569]">
          National Cyber Crime Helpline:{" "}
          <span className="font-semibold text-[#0F172A]">1930</span> ·{" "}
          <span className="font-semibold text-[#0F172A]">cybercrime.gov.in</span>
        </p>
      </footer>
    </main>
  );
}

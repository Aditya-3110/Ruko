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
    <main className="flex flex-1 flex-col justify-between px-5 py-7">
      {/* Clean Top Header */}
      <header className="pt-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#1D4ED8]">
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
          <h1 className="text-[28px] font-bold tracking-tight text-[#0F172A]">
            Ruko
          </h1>
        </div>
        <p className="mt-2 text-[19px] font-medium text-[#475569]">
          Scam Protection / फ्रॉड से सुरक्षा
        </p>
      </header>

      {/* Primary Action Cards */}
      <nav
        aria-label="Main actions"
        className="my-8 flex flex-1 flex-col justify-center gap-5"
      >
        {/* Primary Green Card: Check a Message or Call */}
        <Link
          href="/check"
          className="group flex w-full flex-col justify-between rounded-2xl border-2 border-[#15803D] bg-[#15803D] p-6 text-white transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
              <svg
                width="26"
                height="26"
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
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold tracking-wide text-white">
              CHECK
            </span>
          </div>

          <div className="mt-5">
            <span className="block text-[24px] font-bold leading-snug">
              Check a Message or Call
            </span>
            <span className="mt-1 block text-[22px] font-semibold leading-snug text-[#F0FDF4]">
              मैसेज या कॉल जाँचें
            </span>
            <span className="mt-2.5 block text-[17px] font-normal text-[#DCFCE7]">
              Speak or send a screenshot before you reply
            </span>
          </div>
        </Link>

        {/* Emergency Red Card: I Got Scammed */}
        <button
          type="button"
          onClick={handleEmergencyTap}
          className="group flex w-full flex-col justify-between rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-6 text-left text-[#0F172A] transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <div className="flex w-full items-start justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#B91C1C]">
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
            <span className="rounded-full border border-[#FECACA] bg-white px-3 py-1 text-sm font-bold tracking-wide text-[#B91C1C]">
              URGENT
            </span>
          </div>

          <div className="mt-5">
            <span className="block text-[24px] font-bold leading-snug text-[#B91C1C]">
              I Got Scammed
            </span>
            <span className="mt-1 block text-[22px] font-semibold leading-snug text-[#7F1D1D]">
              मेरे साथ फ्रॉड हुआ
            </span>
            <span className="mt-2.5 block text-[17px] font-medium text-[#475569]">
              Call 1930 &amp; report fast
            </span>
          </div>
        </button>

        {/* Practice Blue Card: Scam Call Drill (Part C) */}
        <Link
          href="/drill"
          className="group flex w-full flex-col justify-between rounded-2xl border-2 border-[#BFDBFE] bg-[#EFF6FF] p-6 text-[#0F172A] transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#BFDBFE] bg-white text-[#1D4ED8]">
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
            <span className="rounded-full border border-[#BFDBFE] bg-white px-3 py-1 text-sm font-bold tracking-wide text-[#1D4ED8]">
              PRACTICE
            </span>
          </div>

          <div className="mt-5">
            <span className="block text-[24px] font-bold leading-snug text-[#1D4ED8]">
              Practice Saying No
            </span>
            <span className="mt-1 block text-[22px] font-semibold leading-snug text-[#1E3A8A]">
              फ्रॉड से बचने की प्रैक्टिस
            </span>
            <span className="mt-2.5 block text-[17px] font-medium text-[#475569]">
              Try a fake scam call drill / नकली कॉल पर अभ्यास करें
            </span>
          </div>
        </Link>
      </nav>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E2E8F0] pt-4 text-center">
        <p className="text-[15px] font-medium text-[#475569]">
          National Cyber Crime Helpline:{" "}
          <span className="font-semibold text-[#0F172A]">1930</span> ·{" "}
          <span className="font-semibold text-[#0F172A]">cybercrime.gov.in</span>
        </p>
      </footer>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import {
  getStoredLanguage,
  setStoredLanguage,
  speakText,
  unlockSpeechSynthesis,
} from "@/lib/speech";
import type { Language } from "@/lib/types";

type ActiveLang = "hi" | "en" | "hinglish";

const LANGUAGE_LABELS: Array<{ id: ActiveLang; label: string }> = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
];

const HOME_COPY: Record<
  ActiveLang,
  {
    brand: string;
    tagline: string;
    checkTitle: string;
    checkSub: string;
    scamTitle: string;
    scamSub: string;
    drillTitle: string;
    call1930: string;
  }
> = {
  hi: {
    brand: "Ruko",
    tagline: "पैसे भेजने से पहले एक पल रुकें",
    checkTitle: "मैसेज या कॉल जाँचें",
    checkSub: "बोलें या स्क्रीनशॉट भेजें",
    scamTitle: "मेरे साथ फ्रॉड हुआ",
    scamSub: "तुरंत 1930 और बैंक मदद पाएँ",
    drillTitle: "नकली कॉल पर अभ्यास करें",
    call1930: "1930 पर कॉल करें (मुफ़्त हेल्पलाइन)",
  },
  en: {
    brand: "Ruko",
    tagline: "Pause before you pay or reply",
    checkTitle: "Check a message or call",
    checkSub: "Speak or send a screenshot",
    scamTitle: "I got scammed",
    scamSub: "Get instant 1930 & bank help",
    drillTitle: "Practice saying no",
    call1930: "Call 1930 (Free Helpline)",
  },
  hinglish: {
    brand: "Ruko",
    tagline: "Paise bhejne se pehle ek pal rukein",
    checkTitle: "Message ya call jaanchein",
    checkSub: "Bolein ya screenshot bhejein",
    scamTitle: "Mere saath fraud hua",
    scamSub: "Turant 1930 aur bank madad paayein",
    drillTitle: "Nakli call par practice karein",
    call1930: "1930 par call karein (Free)",
  },
};

const URGENT_1930_SPEECH: Record<ActiveLang, string> = {
  hi: "घबराइए मत। सबसे पहले अभी 1930 पर कॉल करें और अपने बैंक के ऑफिशियल नंबर पर कॉल करके पेमेंट रुकवाएं।",
  en: "Stay calm. First, call 1930 and your bank's official number right now to freeze the transaction.",
  hinglish:
    "Ghabraaiye mat. Sabse pehle abhi 1930 par call karein aur apne bank ke official number par call karke payment rukwaayein.",
};

function toActiveLang(lang: Language): ActiveLang {
  return lang === "en" || lang === "hinglish" ? lang : "hi";
}

export default function HomePage() {
  const router = useRouter();
  const [language, setLanguage] = useState<ActiveLang>("hi");

  useEffect(() => {
    setLanguage(toActiveLang(getStoredLanguage("hi")));
  }, []);

  function handleLanguageSelect(next: ActiveLang) {
    unlockSpeechSynthesis();
    setLanguage(next);
    setStoredLanguage(next);
  }

  function handleEmergencyTap() {
    const lang = toActiveLang(getStoredLanguage(language));
    unlockSpeechSynthesis();
    speakText(URGENT_1930_SPEECH[lang], lang);
    router.push("/emergency?spoken=1");
  }

  const copy = HOME_COPY[language];

  return (
    <main className="flex min-h-dvh flex-col justify-between overflow-x-hidden bg-[#F7F9F8]">
      {/* Editorial Paper & Teal Top Bar */}
      <header className="animate-fade-slide-up border-b border-[#06525C]/10 bg-white px-3.5 pt-3.5 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2.5">
            <Logo className="h-9 w-9 shrink-0 rounded-xl shadow-xs" />
            <h1 className="shrink-0 text-[26px] font-bold leading-none tracking-[-0.03em] text-[#06525C]">
              {copy.brand}
            </h1>
          </div>

          <div
            role="group"
            aria-label="Choose language"
            className="inline-flex shrink-0 rounded-full border border-[#06525C]/12 bg-[#EBF0EE] p-0.5"
          >
            {LANGUAGE_LABELS.map((item) => {
              const active = language === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLanguageSelect(item.id)}
                  className={`min-h-[32px] rounded-full px-2 text-[12px] font-semibold transition-all duration-150 ${
                    active
                      ? "bg-[#06525C] text-white shadow-xs"
                      : "text-[#0E1716]/75 hover:text-[#06525C]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-2 text-[16px] font-medium leading-snug text-[#4B5E5B]">
          {copy.tagline}
        </p>
      </header>

      {/* Main Actions (fits cleanly in 360x740 and 390x844 without scrolling) */}
      <nav
        aria-label="Main actions"
        className="flex flex-1 flex-col justify-center gap-3 px-4 py-3"
      >
        {/* Primary Focal Card: Check a message or call */}
        <Link
          href="/check"
          className="animate-stagger-1 taste-card group relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl bg-[#06525C] px-4 py-5 text-center text-white shadow-[0_10px_28px_rgba(6,82,92,0.22)] ring-1 ring-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#06525C]"
        >
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-mic-breathe pointer-events-none absolute h-[88px] w-[88px] rounded-full bg-[#F2A93B]"
            />
            <div className="relative z-10 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#F2A93B] text-[#0E1716] shadow-[0_6px_18px_rgba(242,169,59,0.4)] ring-2 ring-white/70 transition-transform duration-200 group-hover:scale-105">
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </div>
          </div>

          <span className="mt-3.5 block text-[23px] font-bold leading-tight tracking-[-0.02em]">
            {copy.checkTitle}
          </span>
          <span className="mt-0.5 block text-[16px] font-medium text-white/80">
            {copy.checkSub}
          </span>
        </Link>

        {/* High-Contrast Urgent Action: I got scammed */}
        <button
          type="button"
          onClick={handleEmergencyTap}
          className="animate-stagger-2 taste-card flex w-full items-center justify-between gap-3 rounded-3xl bg-[#B3261E] px-4 py-3.5 text-left text-white shadow-[0_8px_22px_rgba(179,38,30,0.25)] ring-1 ring-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B3261E]"
        >
          <div className="min-w-0">
            <span className="block text-[21px] font-bold leading-tight tracking-[-0.01em]">
              {copy.scamTitle}
            </span>
            <span className="mt-0.5 block text-[15px] font-medium text-white/90">
              {copy.scamSub}
            </span>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/20">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
        </button>

        {/* Secondary Action: Practice saying no */}
        <Link
          href="/drill"
          className="animate-stagger-3 taste-card flex min-h-[50px] w-full items-center justify-between gap-3 rounded-2xl border border-[#06525C]/20 bg-white px-4 py-2.5 text-[#0E1716] shadow-[0_2px_8px_rgba(6,82,92,0.05)] hover:border-[#06525C]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06525C]"
        >
          <span className="text-[18px] font-semibold text-[#06525C]">
            {copy.drillTitle}
          </span>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0 text-[#06525C]"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      </nav>

      {/* Persistent Bottom Bar: Call 1930 */}
      <footer className="animate-stagger-4 sticky bottom-0 border-t border-[#06525C]/10 bg-[#F7F9F8]/95 px-4 py-2.5 backdrop-blur-sm">
        <a
          href="tel:1930"
          className="taste-card flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0E1716] px-4 text-center text-[16px] font-semibold text-white shadow-xs"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="text-[#F2A93B]"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>{copy.call1930}</span>
        </a>
      </footer>
    </main>
  );
}

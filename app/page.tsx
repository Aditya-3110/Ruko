"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconChevronRight,
  IconMic,
  IconPhone,
  IconShieldCheck,
} from "@/components/Icons";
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
    checkAction: string;
    scamTitle: string;
    scamSub: string;
    drillTitle: string;
    drillSub: string;
    call1930: string;
  }
> = {
  hi: {
    brand: "Ruko",
    tagline: "पैसे भेजने या जवाब देने से पहले एक पल रुकें",
    checkTitle: "मैसेज या कॉल जाँचें",
    checkSub: "बोलें या स्क्रीनशॉट भेजें",
    checkAction: "अभी जाँच शुरू करें",
    scamTitle: "मेरे साथ फ्रॉड हुआ",
    scamSub: "तुरंत 1930 और बैंक मदद पाएँ",
    drillTitle: "नकली कॉल पर अभ्यास करें",
    drillSub: "सुरक्षित तरीके से 'नहीं' बोलना सीखें",
    call1930: "1930 पर कॉल करें (मुफ़्त हेल्पलाइन)",
  },
  en: {
    brand: "Ruko",
    tagline: "Pause before you pay, click, or reply",
    checkTitle: "Check a message or call",
    checkSub: "Speak aloud or send a screenshot",
    checkAction: "Tap microphone to check",
    scamTitle: "I got scammed",
    scamSub: "Get instant 1930 & bank help",
    drillTitle: "Practice saying no",
    drillSub: "Try a safe fake-call drill",
    call1930: "Call 1930 (Free Helpline)",
  },
  hinglish: {
    brand: "Ruko",
    tagline: "Paise bhejne ya reply karne se pehle ek pal rukein",
    checkTitle: "Message ya call jaanchein",
    checkSub: "Bolein ya screenshot bhejein",
    checkAction: "Check karne ke liye mic dabayein",
    scamTitle: "Mere saath fraud hua",
    scamSub: "Turant 1930 aur bank madad paayein",
    drillTitle: "Nakli call par practice karein",
    drillSub: "Safe tarike se 'Nahi' bolna seekhein",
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
    <main className="flex min-h-dvh flex-col justify-between overflow-x-hidden bg-[#f7f9fa]">
      {/* Header */}
      <header className="animate-fade-slide-up border-b border-[#1f3038]/10 bg-white px-4 pt-3.5 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2.5">
            <Logo className="h-9 w-9 shrink-0 rounded-xl shadow-xs" />
            <h1
              className="shrink-0 text-[26px] font-semibold leading-none text-[#1f3038]"
              style={{ letterSpacing: "var(--display-tracking)" }}
            >
              {copy.brand}
            </h1>
          </div>

          <div
            role="group"
            aria-label="Choose language"
            className="inline-flex shrink-0 rounded-full border border-[#1f3038]/10 bg-[#ecf0f2] p-0.5"
          >
            {LANGUAGE_LABELS.map((item) => {
              const active = language === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLanguageSelect(item.id)}
                  className={`min-h-[44px] rounded-full px-2 text-[12px] font-medium transition-all duration-150 ${
                    active
                      ? "bg-[#0d7480] text-white shadow-xs hover:bg-[#0a5f69]"
                      : "text-[#1f3038] hover:bg-[#0d7480]/12"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-2 text-[16px] font-normal leading-snug text-[#5d6b72]">
          {copy.tagline}
        </p>
      </header>

      {/* Main Actions — composed top-to-bottom without dead whitespace */}
      <nav
        aria-label="Main actions"
        className="flex flex-1 flex-col justify-between gap-3 px-4 py-3.5"
      >
        {/* Primary Focal Card: Check a message or call */}
        <Link
          href="/check"
          className="animate-stagger-1 taste-card group flex flex-1 flex-col items-center justify-center rounded-3xl bg-[#0d7480] px-5 py-5 text-center text-white shadow-[0_12px_28px_rgba(13,116,128,0.22)] ring-1 ring-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d7480]"
        >
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-mic-breathe pointer-events-none absolute h-[96px] w-[96px] rounded-full bg-white"
            />
            <div className="relative z-10 flex h-[78px] w-[78px] items-center justify-center rounded-full bg-white text-[#0d7480] shadow-md transition-transform duration-200 group-hover:scale-105">
              <IconMic className="h-9 w-9" />
            </div>
          </div>

          <span
            className="mt-4 block text-[24px] font-semibold leading-tight"
            style={{ letterSpacing: "var(--display-tracking)" }}
          >
            {copy.checkTitle}
          </span>
          <span className="mt-1 block text-[16px] font-normal text-white">
            {copy.checkSub}
          </span>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-[14px] font-medium text-white">
            <IconShieldCheck className="h-4 w-4" />
            <span>{copy.checkAction}</span>
          </span>
        </Link>

        {/* High-Contrast Urgent Action: I got scammed */}
        <button
          type="button"
          onClick={handleEmergencyTap}
          className="animate-stagger-2 taste-card flex w-full items-center justify-between gap-3 rounded-2xl bg-[#B3261E] px-4 py-4 text-left text-white shadow-[0_8px_22px_rgba(179,38,30,0.22)] ring-1 ring-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B3261E]"
        >
          <div className="min-w-0">
            <span className="block text-[21px] font-semibold leading-tight">
              {copy.scamTitle}
            </span>
            <span className="mt-0.5 block text-[15px] font-normal text-white/90">
              {copy.scamSub}
            </span>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20">
            <IconPhone className="h-5 w-5" />
          </div>
        </button>

        {/* Secondary Action: Practice saying no */}
        <Link
          href="/drill"
          className="animate-stagger-3 taste-card flex w-full items-center justify-between gap-3 rounded-2xl border border-[#1f3038]/12 bg-[#ecf0f2] px-4 py-3.5 text-[#1f3038] hover:border-[#0d7480]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7480]"
        >
          <div className="min-w-0">
            <span className="block text-[18px] font-semibold leading-tight text-[#1f3038]">
              {copy.drillTitle}
            </span>
            <span className="mt-0.5 block text-[14px] font-normal text-[#5d6b72]">
              {copy.drillSub}
            </span>
          </div>
          <IconChevronRight className="h-5 w-5 shrink-0 text-[#0d7480]" />
        </Link>
      </nav>

      {/* Persistent Bottom Bar: Call 1930 */}
      <footer className="animate-stagger-4 sticky bottom-0 border-t border-[#1f3038]/10 bg-[#f7f9fa]/95 px-4 py-2.5 backdrop-blur-sm">
        <a
          href="tel:1930"
          className="taste-card flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1f3038] px-4 text-center text-[16px] font-medium text-[#f7f9fa] shadow-xs"
        >
          <IconPhone className="h-4 w-4 text-[#f7f9fa]" />
          <span>{copy.call1930}</span>
        </a>
      </footer>
    </main>
  );
}

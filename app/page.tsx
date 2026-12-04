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
    <main className="flex min-h-dvh flex-col justify-between overflow-x-hidden bg-[#FFF9F0]">
      {/* Cinematic Deep-Teal Header Stage */}
      <header
        className="animate-fade-slide-up rounded-b-[28px] px-3.5 pt-3.5 pb-4 text-[#FFF9F0] shadow-[0_8px_24px_rgba(9,30,29,0.22)] ring-1 ring-white/10"
        style={{
          background:
            "radial-gradient(120% 120% at 50% 0%, #135E5B 0%, #091E1D 100%)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2">
            <div className="shrink-0 rounded-2xl ring-1 ring-[#FFF7E8]/30">
              <Logo className="h-9 w-9" />
            </div>
            <h1 className="shrink-0 text-[26px] font-extrabold leading-none tracking-tight text-[#FFF9F0]">
              {copy.brand}
            </h1>
          </div>

          <div
            role="group"
            aria-label="Choose language"
            className="inline-flex shrink-0 rounded-full bg-black/30 p-0.5 ring-1 ring-white/15"
          >
            {LANGUAGE_LABELS.map((item) => {
              const active = language === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLanguageSelect(item.id)}
                  className={`min-h-[32px] rounded-full px-2 text-[12px] font-bold transition-all duration-200 ${
                    active
                      ? "bg-[#F2A93B] text-[#14231F] shadow-xs"
                      : "text-[#FFF9F0]/85 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-2 text-[16px] font-medium leading-snug text-[#FFF9F0]/85">
          {copy.tagline}
        </p>
      </header>

      {/* Main Actions (fits cleanly in 360x740 and 390x844 without scrolling) */}
      <nav
        aria-label="Main actions"
        className="flex flex-1 flex-col justify-center gap-3 px-4 py-3"
      >
        {/* Cinematic Deep-Teal Hero Card with Marigold Mic Orb */}
        <Link
          href="/check"
          className="animate-stagger-1 group relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl px-4 py-5 text-center text-[#FFF9F0] shadow-[0_10px_28px_rgba(9,30,29,0.28)] ring-1 ring-white/15 transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F2A93B]"
          style={{
            background:
              "radial-gradient(100% 100% at 50% 15%, #166B67 0%, #0B2927 100%)",
          }}
        >
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-mic-breathe pointer-events-none absolute h-[88px] w-[88px] rounded-full bg-[#F2A93B]"
            />
            <div className="relative z-10 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#F2A93B] text-[#14231F] shadow-[0_6px_18px_rgba(242,169,59,0.45)] ring-2 ring-[#FFF9F0]/60 transition-transform duration-200 group-hover:scale-105">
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

          <span className="mt-3.5 block text-[23px] font-extrabold leading-tight tracking-tight">
            {copy.checkTitle}
          </span>
          <span className="mt-0.5 block text-[16px] font-medium text-[#FFF9F0]/80">
            {copy.checkSub}
          </span>
        </Link>

        {/* Solid Crimson Emergency Card */}
        <button
          type="button"
          onClick={handleEmergencyTap}
          className="animate-stagger-2 flex w-full items-center justify-between gap-3 rounded-3xl bg-[#B3261E] px-4 py-3.5 text-left text-white shadow-[0_8px_22px_rgba(179,38,30,0.3)] ring-1 ring-white/15 transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14231F]"
        >
          <div className="min-w-0">
            <span className="block text-[21px] font-extrabold leading-tight">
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

        {/* Slim Outlined Row: Practice Saying No */}
        <Link
          href="/drill"
          className="animate-stagger-3 flex min-h-[50px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#0F5C5A]/30 bg-white px-4 py-2.5 text-[#14231F] shadow-[0_2px_10px_rgba(20,35,31,0.05)] transition-all duration-150 active:scale-[0.97] hover:border-[#0F5C5A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5A]"
        >
          <span className="text-[18px] font-bold text-[#0F5C5A]">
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
            className="shrink-0 text-[#0F5C5A]"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      </nav>

      {/* Sticky Bottom Bar: Call 1930 */}
      <footer className="animate-stagger-4 sticky bottom-0 border-t border-[#0F5C5A]/15 bg-[#FFF9F0]/95 px-4 py-2.5 backdrop-blur-sm">
        <a
          href="tel:1930"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#091E1D] px-4 text-center text-[17px] font-bold text-[#FFF9F0] shadow-sm ring-1 ring-white/10 transition-all duration-150 active:scale-[0.97]"
        >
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

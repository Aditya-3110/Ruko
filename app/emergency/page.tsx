"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  createSpeechRecognition,
  getStoredLanguage,
  initVoices,
  isSpeechRecognitionSupported,
  setStoredLanguage,
  speakText,
  stopSpeaking,
  unlockSpeechSynthesis,
  type SpeechRecognitionLike,
} from "@/lib/speech";
import type { Language } from "@/lib/types";
import type {
  EmergencyDetails,
  EmergencyRequest,
  EmergencyResponse,
} from "./types";

type Phase = "urgent" | "questions" | "loading" | "summary";

const LANGUAGE_LABELS: Array<{ id: Language; label: string }> = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
];

const URGENT_SPEECH: Record<Language, string> = {
  hi: "घबराइए मत। सबसे पहले अभी 1930 पर कॉल करें और अपने बैंक के ऑफिशियल नंबर पर कॉल करके पेमेंट रुकवाएं।",
  en: "Stay calm. First, call 1930 and your bank's official number right now to freeze the transaction.",
  hinglish:
    "Ghabraaiye mat. Sabse pehle abhi 1930 par call karein aur apne bank ke official number par call karke payment rukwaayein.",
  mr: "घाबरू नका. सर्वात आधी आत्ताच 1930 वर कॉल करा आणि तुमच्या बँकेच्या अधिकृत नंबरवर कॉल करून पेमेंट थांबवा.",
};

interface QuestionConfig {
  key: keyof EmergencyDetails;
  prompt: Record<Language, string>;
  placeholder: Record<Language, string>;
  quickOptions: Record<Language, string[]>;
}

const QUESTIONS: QuestionConfig[] = [
  {
    key: "whenHappened",
    prompt: {
      hi: "यह कब हुआ?",
      en: "When did this happen?",
      hinglish: "Yeh kab hua?",
      mr: "हे कधी घडले?",
    },
    placeholder: {
      hi: "जैसे: आज सुबह 11 बजे, अभी 10 मिनट पहले...",
      en: "Example: 10 minutes ago, today morning...",
      hinglish: "Jaise: abhi 10 minute pehle, aaj subah...",
      mr: "उदाहरण: आज सकाळी 11 वाजता, आत्ता 10 मिनिटांपूर्वी...",
    },
    quickOptions: {
      hi: ["अभी-अभी", "आज", "कल", "पहले"],
      en: ["Just now", "Today", "Yesterday", "Earlier"],
      hinglish: ["Abhi-abhi", "Aaj", "Kal", "Pehle"],
      mr: ["आत्ताच", "आज", "काल", "पूर्वी"],
    },
  },
  {
    key: "amountSent",
    prompt: {
      hi: "लगभग कितने पैसे गए?",
      en: "Roughly how much money was sent?",
      hinglish: "Lagbhag kitne paise gaye?",
      mr: "अंदाजे किती पैसे गेले?",
    },
    placeholder: {
      hi: "जैसे: 10,000 रुपये, लगभग 50 हजार...",
      en: "Example: ₹10,000 or roughly ₹50,000...",
      hinglish: "Jaise: 10,000 rupaye, lagbhag 50 hazar...",
      mr: "उदाहरण: 10,000 रुपये, अंदाजे 50 हजार...",
    },
    quickOptions: {
      hi: [
        "₹5,000 से कम",
        "₹5,000 – ₹25,000",
        "₹25,000 – ₹1 लाख",
        "₹1 लाख से ज़्यादा",
      ],
      en: [
        "Under ₹5,000",
        "₹5,000 – ₹25,000",
        "₹25,000 – ₹1,00,000",
        "Over ₹1,00,000",
      ],
      hinglish: [
        "₹5,000 se kam",
        "₹5,000 – ₹25,000",
        "₹25,000 – ₹1 lakh",
        "₹1 lakh se zyada",
      ],
      mr: [
        "₹5,000 पेक्षा कमी",
        "₹5,000 – ₹25,000",
        "₹25,000 – ₹1 लाख",
        "₹1 लाखापेक्षा जास्त",
      ],
    },
  },
  {
    key: "paymentMethod",
    prompt: {
      hi: "पैसे कैसे भेजे — UPI, बैंक या कार्ड?",
      en: "How did you pay — UPI, bank transfer, or card?",
      hinglish: "Paise kaise bheje — UPI, bank transfer, ya card?",
      mr: "पैसे कसे पाठवले — UPI, बँक ट्रान्सफर की कार्ड?",
    },
    placeholder: {
      hi: "जैसे: PhonePe UPI, बैंक ट्रांसफर, डेबिट कार्ड...",
      en: "Example: UPI, bank transfer, debit/credit card...",
      hinglish: "Jaise: PhonePe UPI, bank transfer, card...",
      mr: "उदाहरण: PhonePe UPI, बँक ट्रान्सफर, डेबिट कार्ड...",
    },
    quickOptions: {
      hi: ["UPI", "बैंक ट्रांसफर", "कार्ड", "अन्य"],
      en: ["UPI", "Bank transfer", "Card", "Other"],
      hinglish: ["UPI", "Bank transfer", "Card", "Other"],
      mr: ["UPI", "बँक ट्रान्सफर", "कार्ड", "इतर"],
    },
  },
  {
    key: "callerClaim",
    prompt: {
      hi: "कॉल करने वाले ने खुद को क्या बताया (बैंक, कूरियर, पुलिस आदि)?",
      en: "What did the caller claim to be (bank, courier, police, etc.)?",
      hinglish:
        "Call karne wale ne khud ko kya bataya (bank, courier, police, etc.)?",
      mr: "कॉल करणाऱ्याने स्वतःला काय सांगितले (बँक, कुरियर, पोलीस इ.)?",
    },
    placeholder: {
      hi: "जैसे: बैंक अधिकारी, पुलिस, कूरियर वाला...",
      en: "Example: Bank staff, police, courier, electricity bill...",
      hinglish: "Jaise: Bank officer, police, courier...",
      mr: "उदाहरण: बँक अधिकारी, पोलीस, कुरियर...",
    },
    quickOptions: {
      hi: ["बैंक अधिकारी", "पुलिस / CBI", "कूरियर", "KYC / बिल"],
      en: ["Bank", "Police", "Courier", "KYC / Bill"],
      hinglish: ["Bank", "Police", "Courier", "KYC / Bill"],
      mr: ["बँक अधिकारी", "पोलीस / CBI", "कुरियर", "KYC / बिल"],
    },
  },
];

const SAFETY_REMINDER: Record<Language, string> = {
  hi: "याद रखें: कभी भी अपना OTP, PIN, CVV, पासवर्ड या पूरा कार्ड/खाता नंबर किसी को न बताएं।",
  en: "Remember: Never share your OTP, PIN, CVV, password, or full card/account number.",
  hinglish:
    "Yaad rakhein: Apna OTP, PIN, CVV, password ya poora card/account number kisi ko na batayein.",
  mr: "लक्षात ठेवा: कधीही तुमचा OTP, PIN, CVV, पासवर्ड किंवा पूर्ण कार्ड/खाते नंबर कोणालाही सांगू नका.",
};

const MIC_ERROR_SPEECH: Record<Language, string> = {
  hi: "माइक शुरू नहीं हो सका। आप नीचे विकल्प चुन सकते हैं या लिखकर जवाब दे सकते हैं।",
  en: "Microphone could not start. You can tap an option or type your answer below.",
  hinglish:
    "Mic shuru nahi ho saka. Aap neeche option chunein ya likh kar jawab dein.",
  mr: "माइक सुरू होऊ शकला नाही. तुम्ही खालील पर्याय निवडू शकता किंवा लिहून उत्तर देऊ शकता.",
};

const EMPTY_DETAILS: EmergencyDetails = {
  whenHappened: "",
  amountSent: "",
  paymentMethod: "",
  callerClaim: "",
};

export default function EmergencyPage() {
  const [language, setLanguage] = useState<Language>("hi");
  const [phase, setPhase] = useState<Phase>("urgent");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [details, setDetails] = useState<EmergencyDetails>(EMPTY_DETAILS);

  const [textInput, setTextInput] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micSupported, setMicSupported] = useState(true);
  const [summary, setSummary] = useState<EmergencyResponse | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestTranscriptRef = useRef("");
  const recognitionHandledRef = useRef(false);
  const hasSpokenUrgentRef = useRef(false);

  function speakOut(text: string, lang: Language) {
    speakText(text, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }

  function cleanupAudio() {
    stopSpeaking();
    recognitionRef.current?.abort();
    setIsListening(false);
    setIsSpeaking(false);
  }

  useEffect(() => {
    initVoices();
    setMicSupported(isSpeechRecognitionSupported());
    setLanguage(getStoredLanguage("hi"));
    const params = new URLSearchParams(window.location.search);
    if (params.get("spoken") === "1") {
      hasSpokenUrgentRef.current = true;
    }
    return () => {
      stopSpeaking();
      recognitionRef.current?.abort();
    };
  }, []);

  function handleUrgentCardFirstTap() {
    if (hasSpokenUrgentRef.current) return;
    hasSpokenUrgentRef.current = true;
    unlockSpeechSynthesis();
    speakOut(URGENT_SPEECH[language], language);
  }

  function handleLanguageChange(nextLang: Language) {
    unlockSpeechSynthesis();
    recognitionRef.current?.abort();
    setIsListening(false);
    setMicError(null);
    setLanguage(nextLang);
    setStoredLanguage(nextLang);

    if (phase === "urgent") {
      speakOut(URGENT_SPEECH[nextLang], nextLang);
    } else if (phase === "questions") {
      speakOut(QUESTIONS[questionIndex].prompt[nextLang], nextLang);
    } else if (phase === "summary") {
      void fetchSummary(details, nextLang);
    }
  }

  function handleStartHelp() {
    unlockSpeechSynthesis();
    speakOut(URGENT_SPEECH[language], language);
  }

  function handleStartQuestions() {
    unlockSpeechSynthesis();
    stopSpeaking();
    setQuestionIndex(0);
    setTextInput(details.whenHappened);
    setLiveTranscript("");
    setMicError(null);
    setPhase("questions");
    speakOut(QUESTIONS[0].prompt[language], language);
  }

  async function fetchSummary(
    finalDetails: EmergencyDetails,
    targetLang: Language
  ) {
    stopSpeaking();
    recognitionRef.current?.abort();
    setIsListening(false);
    setPhase("loading");

    try {
      const payload: EmergencyRequest = {
        language: targetLang,
        details: finalDetails,
      };

      const res = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as EmergencyResponse;
      setSummary(data);
      setPhase("summary");
      speakOut(data.spokenSummary, targetLang);
    } catch {
      const offlineFallback = buildClientSafeFallback(targetLang, finalDetails);
      setSummary(offlineFallback);
      setPhase("summary");
      speakOut(offlineFallback.spokenSummary, targetLang);
    }
  }

  function saveAnswerAndAdvance(answerText: string) {
    const currentQ = QUESTIONS[questionIndex];
    const cleanAnswer = answerText.trim();
    const updatedDetails: EmergencyDetails = {
      ...details,
      [currentQ.key]: cleanAnswer,
    };

    setDetails(updatedDetails);
    setLiveTranscript("");
    latestTranscriptRef.current = "";
    setMicError(null);

    if (questionIndex + 1 < QUESTIONS.length) {
      const nextIndex = questionIndex + 1;
      const nextQ = QUESTIONS[nextIndex];
      setQuestionIndex(nextIndex);
      setTextInput(updatedDetails[nextQ.key]);
      speakOut(nextQ.prompt[language], language);
    } else {
      setTextInput("");
      void fetchSummary(updatedDetails, language);
    }
  }

  function handlePreviousQuestion() {
    unlockSpeechSynthesis();
    recognitionRef.current?.abort();
    setIsListening(false);
    setLiveTranscript("");
    latestTranscriptRef.current = "";
    setMicError(null);

    if (questionIndex === 0) {
      setPhase("urgent");
      speakOut(URGENT_SPEECH[language], language);
      return;
    }

    const prevIndex = questionIndex - 1;
    const prevQ = QUESTIONS[prevIndex];
    setQuestionIndex(prevIndex);
    setTextInput(details[prevQ.key]);
    speakOut(prevQ.prompt[language], language);
  }

  function handleMicToggle() {
    unlockSpeechSynthesis();
    stopSpeaking();
    setMicError(null);

    if (isListening) {
      recognitionHandledRef.current = true;
      recognitionRef.current?.stop();
      setIsListening(false);
      const spoken = latestTranscriptRef.current.trim();
      if (spoken) {
        saveAnswerAndAdvance(spoken);
      }
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      const errText = MIC_ERROR_SPEECH[language];
      setMicError(errText);
      speakOut(errText, language);
      return;
    }

    latestTranscriptRef.current = "";
    setLiveTranscript("");
    recognitionHandledRef.current = false;

    const recognition = createSpeechRecognition(language, {
      onTranscript: (text) => {
        latestTranscriptRef.current = text;
        setLiveTranscript(text);
        setTextInput(text);
      },
      onError: () => {
        setIsListening(false);
        const errText = MIC_ERROR_SPEECH[language];
        setMicError(errText);
        speakOut(errText, language);
      },
      onEnd: () => {
        setIsListening(false);
        if (!recognitionHandledRef.current) {
          const spoken = latestTranscriptRef.current.trim();
          if (spoken) {
            recognitionHandledRef.current = true;
            saveAnswerAndAdvance(spoken);
          }
        }
      },
    });

    if (!recognition) {
      const errText = MIC_ERROR_SPEECH[language];
      setMicError(errText);
      speakOut(errText, language);
      return;
    }

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      const errText = MIC_ERROR_SPEECH[language];
      setMicError(errText);
      speakOut(errText, language);
    }
  }

  function handleStartOver() {
    unlockSpeechSynthesis();
    cleanupAudio();
    setDetails(EMPTY_DETAILS);
    setSummary(null);
    setQuestionIndex(0);
    setTextInput("");
    setLiveTranscript("");
    setMicError(null);
    setPhase("urgent");
    speakOut(URGENT_SPEECH[language], language);
  }

  const currentQuestion = QUESTIONS[questionIndex];

  return (
    <main className="flex flex-1 flex-col justify-between bg-[#F3F4F6]">
      {/* Sticky Native-Style Top Bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-md">
        <Link
          href="/"
          onClick={() => cleanupAudio()}
          aria-label="Back to home"
          className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[rgba(15,23,42,0.08)] bg-white px-3.5 text-[16px] font-semibold text-[#0F172A] shadow-xs transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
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
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span>Back</span>
        </Link>

        <div
          role="group"
          aria-label="Choose language"
          className="inline-flex flex-wrap rounded-full border border-[rgba(15,23,42,0.08)] bg-[#F3F4F6] p-1"
        >
          {LANGUAGE_LABELS.map((item) => {
            const active = language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLanguageChange(item.id)}
                className={`min-h-[38px] rounded-full px-3 text-[14px] font-semibold transition-all duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                  active
                    ? "bg-[#1D4ED8] text-white shadow-xs"
                    : "bg-transparent text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* PHASE 1: INSTANT URGENT STEP (zero AI wait) */}
      {phase === "urgent" && (
        <section className="flex flex-1 flex-col justify-center gap-5 px-5 py-6">
          {/* Urgent 1930 Guidance Card */}
          <div
            onClick={handleUrgentCardFirstTap}
            className="animate-fade-slide-up cursor-pointer rounded-3xl border border-[#FECACA] border-l-4 border-l-[#B91C1C] bg-[#FEF2F2] p-5 shadow-[0_2px_8px_rgba(185,28,28,0.06),0_12px_28px_rgba(185,28,28,0.08)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FECACA] bg-white px-3.5 py-1 text-[13px] font-bold tracking-wide text-[#B91C1C]">
                URGENT · CALL 1930
              </div>

              {isSpeaking && (
                <div
                  aria-label="Speaking aloud"
                  className="flex h-5 items-center gap-1"
                >
                  <span className="animate-wave-bar-1 h-4 w-1 rounded-full bg-[#B91C1C]" />
                  <span className="animate-wave-bar-2 h-4 w-1 rounded-full bg-[#B91C1C]" />
                  <span className="animate-wave-bar-3 h-4 w-1 rounded-full bg-[#B91C1C]" />
                  <span className="animate-wave-bar-4 h-4 w-1 rounded-full bg-[#B91C1C]" />
                  <span className="animate-wave-bar-5 h-4 w-1 rounded-full bg-[#B91C1C]" />
                </div>
              )}
            </div>

            <p className="mt-4 text-[22px] font-bold leading-snug text-[#0F172A]">
              {URGENT_SPEECH[language]}
            </p>
            <p className="mt-3 text-[17px] font-medium text-[#475569]">
              {language === "mr"
                ? "बँकेचा नंबर फक्त तुमच्या ATM कार्डच्या मागे किंवा पासबुकवर असलेलाच वापरा."
                : language === "hi"
                ? "बैंक का नंबर अपने ATM कार्ड के पीछे या पासबुक से ही देखें।"
                : language === "hinglish"
                ? "Bank ka number apne ATM card ke peeche ya passbook se hi dekhein."
                : "Use only the bank number printed on the back of your card or passbook."}
            </p>
          </div>

          {/* Giant 1930 Call Button */}
          <a
            href="tel:1930"
            className="animate-fade-slide-up flex min-h-[84px] w-full flex-col items-center justify-center rounded-3xl bg-[#B91C1C] px-5 py-4 text-center text-white shadow-[0_4px_14px_rgba(185,28,28,0.28)] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
          >
            <span className="flex items-center gap-2.5 text-[23px] font-bold leading-snug">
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
              <span>
                {language === "mr"
                  ? "Call 1930 / 1930 वर कॉल करा"
                  : "Call 1930 / 1930 पर कॉल करें"}
              </span>
            </span>
            <span className="mt-1 text-[15px] font-medium text-[#FEE2E2]">
              National Cyber Crime Helpline (24x7 Free)
            </span>
          </a>

          {/* Hear Urgent Steps Aloud */}
          <button
            type="button"
            onClick={handleStartHelp}
            className="animate-fade-slide-up flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[rgba(15,23,42,0.1)] bg-white px-5 py-3 text-center text-[18px] font-bold text-[#0F172A] shadow-xs transition-all duration-150 active:scale-[0.97]"
          >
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
              className="text-[#475569]"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
            <span>
              {isSpeaking
                ? "Speaking... / सुन रहे हैं"
                : language === "mr"
                ? "Hear Urgent Steps / पुन्हा ऐका"
                : "Hear Urgent Steps / फिर से सुनें"}
            </span>
          </button>

          {/* Next: Note Down Details */}
          <button
            type="button"
            onClick={handleStartQuestions}
            className="animate-fade-slide-up flex min-h-[68px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F172A] px-5 py-4 text-center text-[20px] font-bold text-white shadow-[0_2px_8px_rgba(15,23,42,0.15)] transition-all duration-150 active:scale-[0.97]"
          >
            <span>
              {language === "mr"
                ? "Next: Note Down Details / माहिती नोंदवा"
                : "Next: Note Down Details / जानकारी नोट करें"}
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
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
        </section>
      )}

      {/* PHASE 2: CALM GUIDED QUESTIONS (one at a time) */}
      {phase === "questions" && (
        <section className="flex flex-1 flex-col justify-between gap-4 px-5 py-5">
          {/* Calm Safety Reminder */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] border-l-4 border-l-[#B45309] bg-[#FFFBEB] px-4 py-3 shadow-xs">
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
              className="mt-1 shrink-0 text-[#B45309]"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <p className="text-[16px] font-semibold leading-snug text-[#0F172A]">
              {SAFETY_REMINDER[language]}
            </p>
          </div>

          {/* Single Question Card (keyed by questionIndex for fadeSlideUp) */}
          <div
            key={questionIndex}
            className="animate-fade-slide-up rounded-3xl border border-[rgba(15,23,42,0.07)] bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[14px] font-bold text-[#1D4ED8]">
                {language === "mr"
                  ? `प्रश्न ${questionIndex + 1} / ${QUESTIONS.length}`
                  : language === "hi"
                  ? `सवाल ${questionIndex + 1} / ${QUESTIONS.length}`
                  : `Question ${questionIndex + 1} of ${QUESTIONS.length}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  unlockSpeechSynthesis();
                  speakOut(currentQuestion.prompt[language], language);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#F3F4F6] px-3 text-[15px] font-semibold text-[#0F172A] transition-all duration-150 active:scale-[0.97]"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <span>
                  {language === "mr"
                    ? "पुन्हा ऐका"
                    : language === "hi"
                    ? "फिर सुनें"
                    : "Hear Again"}
                </span>
              </button>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
                style={{
                  width: `${((questionIndex + 1) / QUESTIONS.length) * 100}%`,
                }}
              />
            </div>

            <h1 className="mt-4 text-[23px] font-bold leading-snug text-[#0F172A]">
              {currentQuestion.prompt[language]}
            </h1>

            {/* Quick one-tap chips */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {currentQuestion.quickOptions[language].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    unlockSpeechSynthesis();
                    recognitionRef.current?.abort();
                    setIsListening(false);
                    saveAnswerAndAdvance(option);
                  }}
                  className="min-h-[54px] rounded-2xl border border-[rgba(15,23,42,0.08)] bg-[#F3F4F6] px-3 py-2 text-[17px] font-semibold text-[#0F172A] transition-all duration-150 hover:bg-[#E2E8F0] active:scale-[0.97]"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Circular Tactile Mic Button */}
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-[rgba(15,23,42,0.07)] bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]">
            <div className="relative flex items-center justify-center">
              {!isListening && (
                <span
                  aria-hidden="true"
                  className="animate-mic-breathe pointer-events-none absolute h-[126px] w-[126px] rounded-full bg-[#15803D]"
                />
              )}
              {isListening && (
                <>
                  <span
                    aria-hidden="true"
                    className="animate-mic-ripple pointer-events-none absolute h-[112px] w-[112px] rounded-full border-2 border-[#B91C1C]"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-mic-ripple-delayed pointer-events-none absolute h-[112px] w-[112px] rounded-full border-2 border-[#B91C1C]"
                  />
                </>
              )}

              <button
                type="button"
                onClick={handleMicToggle}
                aria-pressed={isListening}
                aria-label={
                  isListening ? "Tap to Stop" : "Tap to Answer by Voice"
                }
                className={`relative z-10 flex h-[112px] w-[112px] items-center justify-center rounded-full border-4 shadow-md transition-all duration-150 active:scale-[0.97] ${
                  isListening
                    ? "border-[#991B1B] bg-[#B91C1C] text-white"
                    : "border-[#166534] bg-[#15803D] text-white"
                }`}
              >
                {isListening ? (
                  <svg
                    width="34"
                    height="34"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  </svg>
                ) : (
                  <svg
                    width="38"
                    height="38"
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
                )}
              </button>
            </div>

            {(isListening || isSpeaking) && (
              <div
                aria-hidden="true"
                className="flex h-6 items-center justify-center gap-1.5"
              >
                <span
                  className={`animate-wave-bar-1 h-5 w-1.5 rounded-full ${
                    isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                  }`}
                />
                <span
                  className={`animate-wave-bar-2 h-5 w-1.5 rounded-full ${
                    isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                  }`}
                />
                <span
                  className={`animate-wave-bar-3 h-5 w-1.5 rounded-full ${
                    isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                  }`}
                />
                <span
                  className={`animate-wave-bar-4 h-5 w-1.5 rounded-full ${
                    isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                  }`}
                />
                <span
                  className={`animate-wave-bar-5 h-5 w-1.5 rounded-full ${
                    isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                  }`}
                />
              </div>
            )}

            <p className="text-center text-[18px] font-bold text-[#0F172A]">
              {isListening
                ? language === "mr"
                  ? "ऐकत आहे... थांबवण्यासाठी दाबा"
                  : language === "hi"
                  ? "सुन रहे हैं... रोकने के लिए दबाएँ"
                  : "Listening... Tap to Stop"
                : language === "mr"
                ? "बोलून उत्तर देण्यासाठी दाबा"
                : language === "hi"
                ? "बोलकर जवाब देने के लिए दबाएँ"
                : "Tap to Answer by Voice"}
            </p>

            {liveTranscript && (
              <div className="w-full rounded-2xl border border-[rgba(15,23,42,0.07)] bg-[#F3F4F6] p-3.5">
                <p className="text-[14px] font-semibold text-[#475569]">
                  {language === "mr"
                    ? "तुम्ही म्हणालात:"
                    : language === "hi"
                    ? "आपने कहा:"
                    : "You said:"}
                </p>
                <p className="mt-1 text-[18px] font-medium text-[#0F172A]">
                  {liveTranscript}
                </p>
              </div>
            )}

            {micError && (
              <div
                role="alert"
                className="w-full rounded-2xl border border-[#FDE68A] border-l-4 border-l-[#B45309] bg-[#FFFBEB] p-3.5 text-[16px] font-semibold text-[#0F172A]"
              >
                {micError}
              </div>
            )}

            {/* Fallback Text Input & Navigation */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                unlockSpeechSynthesis();
                saveAnswerAndAdvance(textInput);
              }}
              className={`flex w-full flex-col gap-2.5 ${
                !micSupported || micError
                  ? "rounded-2xl border-2 border-[#1D4ED8] bg-[#EFF6FF] p-3"
                  : ""
              }`}
            >
              {(!micSupported || micError) && (
                <p className="text-[15px] font-bold text-[#1D4ED8]">
                  {language === "hi"
                    ? "नीचे लिखकर जवाब दें:"
                    : "Type your answer below:"}
                </p>
              )}
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={currentQuestion.placeholder[language]}
                aria-label={currentQuestion.prompt[language]}
                className="min-h-[52px] w-full rounded-2xl border border-[#CBD5E1] bg-white px-4 text-[17px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handlePreviousQuestion}
                  className="min-h-[52px] rounded-2xl border border-[#CBD5E1] bg-white px-3 text-[16px] font-semibold text-[#0F172A] transition-all duration-150 active:scale-[0.97]"
                >
                  {language === "mr"
                    ? "मागे"
                    : language === "hi"
                    ? "पिछला"
                    : "Back"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockSpeechSynthesis();
                    saveAnswerAndAdvance(
                      language === "mr"
                        ? "माहित नाही"
                        : language === "hi"
                        ? "पता नहीं"
                        : "Not sure"
                    );
                  }}
                  className="min-h-[52px] rounded-2xl border border-[#CBD5E1] bg-[#F3F4F6] px-3 text-[16px] font-semibold text-[#475569] transition-all duration-150 active:scale-[0.97]"
                >
                  {language === "mr"
                    ? "माहित नाही"
                    : language === "hi"
                    ? "पता नहीं"
                    : "Skip"}
                </button>
                <button
                  type="submit"
                  className="min-h-[52px] rounded-2xl bg-[#1D4ED8] px-3 text-[16px] font-bold text-white transition-all duration-150 active:scale-[0.97]"
                >
                  {questionIndex + 1 === QUESTIONS.length
                    ? language === "mr"
                      ? "सारांश"
                      : language === "hi"
                      ? "सारांश"
                      : "Finish"
                    : language === "mr"
                    ? "पुढे"
                    : language === "hi"
                    ? "आगे"
                    : "Next"}
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* PHASE 3A: LOADING SUMMARY */}
      {phase === "loading" && (
        <section className="flex flex-1 flex-col items-center justify-center px-5 py-6">
          <div className="animate-fade-slide-up w-full rounded-3xl border border-[rgba(15,23,42,0.07)] bg-white p-8 text-center shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]">
            <div className="mx-auto mb-5 flex h-9 items-center justify-center gap-1.5">
              <span className="animate-wave-bar-1 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-2 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-3 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-4 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-5 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
            </div>
            <p className="text-[22px] font-bold text-[#0F172A]">
              {language === "mr"
                ? "तुमच्या तक्रारीचा सारांश तयार होत आहे..."
                : language === "hi"
                ? "आपकी शिकायत का सारांश तैयार हो रहा है..."
                : language === "hinglish"
                ? "Aapki complaint summary taiyar ho rahi hai..."
                : "Preparing your complaint summary..."}
            </p>
            <p className="mt-2 text-[17px] text-[#475569]">
              {language === "mr"
                ? "कृपया काही सेकंद थांबा"
                : language === "hi"
                ? "कृपया कुछ सेकंड रुकें"
                : "Please wait a few seconds"}
            </p>
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div className="animate-shimmer-bar h-full w-1/2 rounded-full bg-[#1D4ED8]" />
            </div>
          </div>
        </section>
      )}

      {/* PHASE 3B: FINAL SUMMARY */}
      {phase === "summary" && summary && (
        <section className="flex flex-1 flex-col gap-5 px-5 py-6">
          <div className="animate-fade-slide-up rounded-3xl border border-[rgba(15,23,42,0.07)] border-l-4 border-l-[#B91C1C] bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-1 text-[13px] font-bold text-[#B91C1C]">
                {summary.summaryTitle}
              </div>

              {isSpeaking && (
                <div
                  aria-label="Speaking aloud"
                  className="flex h-5 items-center gap-1"
                >
                  <span className="animate-wave-bar-1 h-4 w-1 rounded-full bg-[#1D4ED8]" />
                  <span className="animate-wave-bar-2 h-4 w-1 rounded-full bg-[#1D4ED8]" />
                  <span className="animate-wave-bar-3 h-4 w-1 rounded-full bg-[#1D4ED8]" />
                  <span className="animate-wave-bar-4 h-4 w-1 rounded-full bg-[#1D4ED8]" />
                  <span className="animate-wave-bar-5 h-4 w-1 rounded-full bg-[#1D4ED8]" />
                </div>
              )}
            </div>

            <div className="mt-4 whitespace-pre-line rounded-2xl border border-[rgba(15,23,42,0.06)] bg-[#F3F4F6] p-4 text-[18px] font-semibold leading-relaxed text-[#0F172A]">
              {summary.factsSummary}
            </div>

            <div className="mt-5">
              <h2 className="text-[18px] font-bold text-[#0F172A]">
                {language === "mr"
                  ? "पुढील महत्त्वाची पावले:"
                  : language === "hi"
                  ? "अगले ज़रूरी कदम:"
                  : language === "hinglish"
                  ? "Agle zaroori kadam:"
                  : "Official Next Steps:"}
              </h2>
              <ul className="mt-2.5 flex flex-col gap-2.5">
                {summary.nextSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-2xl border border-[rgba(15,23,42,0.06)] bg-[#F3F4F6] p-3.5 text-[17px] font-medium leading-snug text-[#0F172A]"
                  >
                    {idx + 1}. {step}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-[16px] font-semibold text-[#0F172A]">
              {SAFETY_REMINDER[language]}
            </div>
          </div>

          {/* THREE PRIMARY ACTION BUTTONS */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                unlockSpeechSynthesis();
                speakOut(summary.spokenSummary, language);
              }}
              className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[rgba(15,23,42,0.12)] bg-white px-5 py-3 text-center text-[18px] font-bold text-[#0F172A] shadow-xs transition-all duration-150 active:scale-[0.97]"
            >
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
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
              <span>
                {isSpeaking
                  ? "Speaking... / सुन रहे हैं"
                  : language === "mr"
                  ? "Read Aloud Again / पुन्हा ऐका"
                  : "Read Aloud Again / फिर से सुनें"}
              </span>
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                summary.whatsappText
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#15803D] px-5 py-3 text-center text-[19px] font-bold text-white shadow-sm transition-all duration-150 active:scale-[0.97]"
            >
              <span>
                {language === "mr"
                  ? "Share on WhatsApp / कुटुंबाला पाठवा"
                  : "Share on WhatsApp / परिवार को भेजें"}
              </span>
            </a>

            <a
              href="tel:1930"
              className="flex min-h-[68px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#B91C1C] px-5 py-3 text-center text-[21px] font-bold text-white shadow-[0_4px_14px_rgba(185,28,28,0.28)] transition-all duration-150 active:scale-[0.97]"
            >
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
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <span>Call 1930</span>
            </a>
          </div>

          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[54px] w-full items-center justify-center rounded-2xl border border-[rgba(15,23,42,0.1)] bg-white px-4 text-center text-[17px] font-semibold text-[#1D4ED8] transition-all duration-150 active:scale-[0.97]"
          >
            Open cybercrime.gov.in
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                unlockSpeechSynthesis();
                stopSpeaking();
                setQuestionIndex(0);
                setTextInput(details.whenHappened);
                setPhase("questions");
                speakOut(QUESTIONS[0].prompt[language], language);
              }}
              className="min-h-[52px] rounded-2xl border border-[rgba(15,23,42,0.1)] bg-white px-3 text-[16px] font-semibold text-[#0F172A] transition-all duration-150 active:scale-[0.97]"
            >
              {language === "mr"
                ? "माहिती बदला"
                : language === "hi"
                ? "जानकारी बदलें"
                : "Edit Details"}
            </button>
            <button
              type="button"
              onClick={handleStartOver}
              className="min-h-[52px] rounded-2xl bg-[#0F172A] px-3 text-[16px] font-semibold text-white transition-all duration-150 active:scale-[0.97]"
            >
              {language === "mr"
                ? "पुन्हा सुरू करा"
                : language === "hi"
                ? "फिर से शुरू करें"
                : "Start Over"}
            </button>
          </div>
        </section>
      )}

      {/* Persistent Compact Footer Helpline */}
      {phase !== "urgent" && (
        <footer className="border-t border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-md">
          <a
            href="tel:1930"
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 text-[16px] font-bold text-[#B91C1C] transition-all duration-150 active:scale-[0.97]"
          >
            Helpline 1930 · cybercrime.gov.in
          </a>
        </footer>
      )}
    </main>
  );
}

function buildClientSafeFallback(
  language: Language,
  details: EmergencyDetails
): EmergencyResponse {
  const notKnown =
    language === "mr"
      ? "माहिती दिलेली नाही"
      : language === "hi"
      ? "जानकारी नहीं दी गई"
      : language === "hinglish"
      ? "Jankari nahi di gayi"
      : "Not shared";

  const when = details.whenHappened.trim() || notKnown;
  const amount = details.amountSent.trim() || notKnown;
  const method = details.paymentMethod.trim() || notKnown;
  const claim = details.callerClaim.trim() || notKnown;

  if (language === "mr") {
    const factsSummary = [
      `• कधी घडले: ${when}`,
      `• अंदाजे रक्कम: ${amount}`,
      `• पेमेंटची पद्धत: ${method}`,
      `• कॉल करणाऱ्याचा दावा: ${claim}`,
    ].join("\n");

    return {
      summaryTitle: "तक्रारीचा सारांश",
      factsSummary,
      nextSteps: [
        "आत्ताच 1930 वर कॉल करून तक्रार नोंदवा आणि पेमेंट थांबवण्याची विनंती करा.",
        "तुमच्या बँकेच्या अधिकृत नंबरवर कॉल करून खाते/कार्ड/UPI ब्लॉक करा.",
        "cybercrime.gov.in वर तक्रार नोंदवा.",
      ],
      spokenSummary:
        "घाबरू नका. कृपया आत्ताच 1930 वर कॉल करा आणि तुमच्या बँकेच्या अधिकृत नंबरवर बोलून पेमेंट थांबवा. cybercrime.gov.in वरही तक्रार नोंदवा. कधीही कोणालाही तुमचा ओटीपी, पिन किंवा पासवर्ड सांगू नका.",
      whatsappText: `मदत हवी आहे — आत्ताच एक फसवणूक झाली आहे:\n${factsSummary}\n\nपुढील पावले:\n1. आत्ताच 1930 वर कॉल करा\n2. बँकेच्या अधिकृत नंबरवर कॉल करा\n3. cybercrime.gov.in वर तक्रार नोंदवा`,
      usedFallback: true,
    };
  }

  if (language === "hi") {
    const factsSummary = [
      `• कब हुआ: ${when}`,
      `• लगभग राशि: ${amount}`,
      `• भुगतान का तरीका: ${method}`,
      `• कॉल करने वाले का दावा: ${claim}`,
    ].join("\n");

    return {
      summaryTitle: "शिकायत का सारांश",
      factsSummary,
      nextSteps: [
        "अभी तुरंत 1930 पर कॉल करके शिकायत दर्ज कराएं और पेमेंट रुकवाएं।",
        "अपने बैंक के ऑफिशियल नंबर पर कॉल करके खाता/कार्ड/UPI ब्लॉक कराएं।",
        "cybercrime.gov.in पर लिखित शिकायत दर्ज करें।",
      ],
      spokenSummary:
        "घबराइए मत। कृपया अभी 1930 पर कॉल करें और अपने बैंक के ऑफिशियल नंबर पर बात करके पेमेंट रुकवाएं। cybercrime.gov.in पर भी रिपोर्ट करें। कभी भी किसी को अपना ओटीपी, पिन या पासवर्ड न बताएं।",
      whatsappText: `मदद चाहिए — अभी एक संदिग्ध फ्रॉड हुआ है:\n${factsSummary}\n\nअगले कदम:\n1. अभी 1930 पर कॉल करें\n2. बैंक के ऑफिशियल नंबर पर कॉल करें\n3. cybercrime.gov.in पर रिपोर्ट करें`,
      usedFallback: true,
    };
  }

  if (language === "hinglish") {
    const factsSummary = [
      `• Kab hua: ${when}`,
      `• Lagbhag rashi: ${amount}`,
      `• Payment ka tarika: ${method}`,
      `• Caller ka dawa: ${claim}`,
    ].join("\n");

    return {
      summaryTitle: "Complaint Summary",
      factsSummary,
      nextSteps: [
        "Abhi turant 1930 par call karein aur payment freeze karwayein.",
        "Apne bank ke official number par call karke account/card/UPI block karwayein.",
        "cybercrime.gov.in par complaint darj karein.",
      ],
      spokenSummary:
        "Ghabraaiye mat. Kripya abhi 1930 par call karein aur apne bank ke official number par baat karke payment rukwaayein. cybercrime.gov.in par bhi report karein. Kabhi bhi kisi ko apna OTP, PIN ya password na batayein.",
      whatsappText: `Madad chahiye — abhi ek fraud hua hai:\n${factsSummary}\n\nAgle kadam:\n1. Abhi 1930 par call karein\n2. Bank ke official number par call karein\n3. cybercrime.gov.in par report karein`,
      usedFallback: true,
    };
  }

  const factsSummary = [
    `• When it happened: ${when}`,
    `• Approximate amount: ${amount}`,
    `• Payment method: ${method}`,
    `• Caller claimed to be: ${claim}`,
  ].join("\n");

  return {
    summaryTitle: "Complaint Summary",
    factsSummary,
    nextSteps: [
      "Call 1930 immediately to report the fraud and request a payment freeze.",
      "Call your bank's official number to block your card, account, or UPI.",
      "File a complaint on cybercrime.gov.in.",
    ],
    spokenSummary:
      "Please stay calm. Call 1930 right now and call your bank's official number to freeze the payment. Also report on cybercrime.gov.in. Never share your OTP, PIN, or password with anyone.",
    whatsappText: `Need urgent help — suspected scam reported:\n${factsSummary}\n\nNext steps:\n1. Call 1930 right now\n2. Call the bank's official number\n3. Report on cybercrime.gov.in`,
    usedFallback: true,
  };
}

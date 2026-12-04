"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  createSpeechRecognition,
  initVoices,
  isSpeechRecognitionSupported,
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
    },
    placeholder: {
      hi: "जैसे: आज सुबह 11 बजे, अभी 10 मिनट पहले...",
      en: "Example: 10 minutes ago, today morning...",
      hinglish: "Jaise: abhi 10 minute pehle, aaj subah...",
    },
    quickOptions: {
      hi: ["अभी-अभी", "आज", "कल", "पहले"],
      en: ["Just now", "Today", "Yesterday", "Earlier"],
      hinglish: ["Abhi-abhi", "Aaj", "Kal", "Pehle"],
    },
  },
  {
    key: "amountSent",
    prompt: {
      hi: "लगभग कितने पैसे गए?",
      en: "Roughly how much money was sent?",
      hinglish: "Lagbhag kitne paise gaye?",
    },
    placeholder: {
      hi: "जैसे: 10,000 रुपये, लगभग 50 हजार...",
      en: "Example: ₹10,000 or roughly ₹50,000...",
      hinglish: "Jaise: 10,000 rupaye, lagbhag 50 hazar...",
    },
    quickOptions: {
      hi: ["₹5,000 से कम", "₹5,000 – ₹25,000", "₹25,000 – ₹1 लाख", "₹1 लाख से ज़्यादा"],
      en: ["Under ₹5,000", "₹5,000 – ₹25,000", "₹25,000 – ₹1,00,000", "Over ₹1,00,000"],
      hinglish: ["₹5,000 se kam", "₹5,000 – ₹25,000", "₹25,000 – ₹1 lakh", "₹1 lakh se zyada"],
    },
  },
  {
    key: "paymentMethod",
    prompt: {
      hi: "पैसे कैसे भेजे — UPI, बैंक या कार्ड?",
      en: "How did you pay — UPI, bank transfer, or card?",
      hinglish: "Paise kaise bheje — UPI, bank transfer, ya card?",
    },
    placeholder: {
      hi: "जैसे: PhonePe UPI, बैंक ट्रांसफर, डेबिट कार्ड...",
      en: "Example: UPI, bank transfer, debit/credit card...",
      hinglish: "Jaise: PhonePe UPI, bank transfer, card...",
    },
    quickOptions: {
      hi: ["UPI", "बैंक ट्रांसफर", "कार्ड", "अन्य"],
      en: ["UPI", "Bank transfer", "Card", "Other"],
      hinglish: ["UPI", "Bank transfer", "Card", "Other"],
    },
  },
  {
    key: "callerClaim",
    prompt: {
      hi: "कॉल करने वाले ने खुद को क्या बताया (बैंक, कूरियर, पुलिस आदि)?",
      en: "What did the caller claim to be (bank, courier, police, etc.)?",
      hinglish: "Call karne wale ne khud ko kya bataya (bank, courier, police, etc.)?",
    },
    placeholder: {
      hi: "जैसे: बैंक अधिकारी, पुलिस, कूरियर वाला...",
      en: "Example: Bank staff, police, courier, electricity bill...",
      hinglish: "Jaise: Bank officer, police, courier...",
    },
    quickOptions: {
      hi: ["बैंक अधिकारी", "पुलिस / CBI", "कूरियर", "KYC / बिल"],
      en: ["Bank", "Police", "Courier", "KYC / Bill"],
      hinglish: ["Bank", "Police", "Courier", "KYC / Bill"],
    },
  },
];

const SAFETY_REMINDER: Record<Language, string> = {
  hi: "याद रखें: कभी भी अपना OTP, PIN, CVV, पासवर्ड या पूरा कार्ड/खाता नंबर किसी को न बताएं।",
  en: "Remember: Never share your OTP, PIN, CVV, password, or full card/account number.",
  hinglish:
    "Yaad rakhein: Apna OTP, PIN, CVV, password ya poora card/account number kisi ko na batayein.",
};

const MIC_ERROR_SPEECH: Record<Language, string> = {
  hi: "माइक शुरू नहीं हो सका। आप नीचे विकल्प चुन सकते हैं या लिखकर जवाब दे सकते हैं।",
  en: "Microphone could not start. You can tap an option or type your answer below.",
  hinglish:
    "Mic shuru nahi ho saka. Aap neeche option chunein ya likh kar jawab dein.",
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
  const [summary, setSummary] = useState<EmergencyResponse | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestTranscriptRef = useRef("");
  const recognitionHandledRef = useRef(false);
  const autoSpokeRef = useRef(false);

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
    if (!autoSpokeRef.current) {
      autoSpokeRef.current = true;
      speakText(URGENT_SPEECH.hi, "hi", {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }
    return () => {
      stopSpeaking();
      recognitionRef.current?.abort();
    };
  }, []);

  function handleLanguageChange(nextLang: Language) {
    unlockSpeechSynthesis();
    recognitionRef.current?.abort();
    setIsListening(false);
    setMicError(null);
    setLanguage(nextLang);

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
    <main className="flex flex-1 flex-col justify-between px-4 py-5">
      {/* Top Bar: Back + Language Toggle */}
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            onClick={() => cleanupAudio()}
            className="inline-flex min-h-[54px] items-center rounded-2xl border-2 border-slate-900 bg-slate-100 px-4 text-xl font-bold text-slate-950 active:scale-[0.98]"
          >
            ← Back / वापस
          </Link>
          <span className="text-xl font-extrabold text-red-900">
            🚨 Ruko • मदद
          </span>
        </div>

        <div
          role="group"
          aria-label="Choose language"
          className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-slate-900 bg-slate-100 p-1.5"
        >
          {LANGUAGE_LABELS.map((item) => {
            const active = language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLanguageChange(item.id)}
                className={`min-h-[52px] rounded-xl text-lg font-extrabold transition-colors ${
                  active
                    ? "bg-slate-950 text-white shadow-sm"
                    : "bg-transparent text-slate-900 hover:bg-slate-200"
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
        <section className="my-5 flex flex-1 flex-col justify-center gap-5">
          <button
            type="button"
            onClick={handleStartHelp}
            className="flex min-h-[124px] w-full flex-col items-center justify-center rounded-3xl border-4 border-red-950 bg-red-600 px-5 py-6 text-center text-white shadow-lg transition-transform active:scale-[0.98] hover:bg-red-700"
          >
            <span className="mb-1 text-4xl" aria-hidden="true">
              {isSpeaking ? "🔊" : "🆘"}
            </span>
            <span className="text-2xl font-extrabold leading-snug">
              Start Help / मदद शुरू करें
            </span>
            <span className="mt-1 text-lg font-bold text-red-50">
              {isSpeaking
                ? "Speaking aloud... / आवाज़ में सुनें..."
                : "Tap to hear urgent steps / तुरंत सुनने के लिए दबाएँ"}
            </span>
          </button>

          <div className="rounded-3xl border-4 border-red-900 bg-red-50 p-5">
            <p className="text-2xl font-extrabold leading-snug text-red-950">
              {URGENT_SPEECH[language]}
            </p>
            <p className="mt-3 text-lg font-bold text-slate-900">
              {language === "hi"
                ? "बैंक का नंबर अपने ATM कार्ड के पीछे या पासबुक से ही देखें।"
                : language === "hinglish"
                ? "Bank ka number apne ATM card ke peeche ya passbook se hi dekhein."
                : "Use only the bank number printed on the back of your card or passbook."}
            </p>
          </div>

          <a
            href="tel:1930"
            className="flex min-h-[92px] w-full flex-col items-center justify-center rounded-3xl border-4 border-red-950 bg-red-800 px-5 py-4 text-center text-white shadow-lg transition-transform active:scale-[0.98] hover:bg-red-900"
          >
            <span className="text-2xl font-extrabold leading-snug">
              📞 Call 1930 / 1930 पर कॉल करें
            </span>
            <span className="mt-1 text-base font-bold text-red-100">
              National Cyber Crime Helpline (24×7 Free)
            </span>
          </a>

          <button
            type="button"
            onClick={handleStartQuestions}
            className="flex min-h-[84px] w-full items-center justify-center rounded-3xl border-4 border-slate-950 bg-slate-900 px-5 py-4 text-center text-2xl font-extrabold text-white shadow-md transition-transform active:scale-[0.98] hover:bg-slate-800"
          >
            📝 Next: Note Down Details / आगे: जानकारी नोट करें
          </button>
        </section>
      )}

      {/* PHASE 2: CALM GUIDED QUESTIONS (one at a time) */}
      {phase === "questions" && (
        <section className="my-5 flex flex-1 flex-col justify-between gap-4">
          {/* Calm Safety Reminder */}
          <div className="rounded-2xl border-2 border-amber-700 bg-amber-50 px-4 py-3">
            <p className="text-lg font-extrabold leading-snug text-slate-950">
              🔒 {SAFETY_REMINDER[language]}
            </p>
          </div>

          {/* Single Question Card */}
          <div className="rounded-3xl border-4 border-slate-900 bg-white p-5 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-xl bg-slate-900 px-3 py-1 text-base font-extrabold text-white">
                {language === "hi"
                  ? `सवाल ${questionIndex + 1} / ${QUESTIONS.length}`
                  : `Question ${questionIndex + 1} of ${QUESTIONS.length}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  unlockSpeechSynthesis();
                  speakOut(currentQuestion.prompt[language], language);
                }}
                className="min-h-[48px] rounded-xl border-2 border-slate-900 bg-slate-100 px-3 text-base font-extrabold text-slate-950 active:scale-[0.98]"
              >
                🔊 {language === "hi" ? "फिर सुनें" : "Hear Again"}
              </button>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-emerald-700 transition-all"
                style={{
                  width: `${((questionIndex + 1) / QUESTIONS.length) * 100}%`,
                }}
              />
            </div>

            <h1 className="mt-4 text-2xl font-extrabold leading-snug text-slate-950">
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
                  className="min-h-[58px] rounded-2xl border-2 border-slate-900 bg-slate-100 px-3 py-2 text-lg font-extrabold text-slate-950 transition-colors hover:bg-slate-200 active:scale-[0.98]"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Giant Mic Button */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleMicToggle}
              aria-pressed={isListening}
              className={`flex min-h-[144px] w-full flex-col items-center justify-center rounded-3xl border-4 px-5 py-5 text-center shadow-lg transition-all active:scale-[0.98] ${
                isListening
                  ? "animate-pulse border-red-950 bg-red-600 text-white"
                  : "border-emerald-950 bg-emerald-700 text-white hover:bg-emerald-800"
              }`}
            >
              <span className="mb-1 text-4xl" aria-hidden="true">
                {isListening ? "⏹️" : "🎤"}
              </span>
              <span className="text-2xl font-extrabold leading-snug">
                {isListening
                  ? language === "hi"
                    ? "सुन रहे हैं... रोकने के लिए दबाएँ"
                    : "Listening... Tap to Stop"
                  : language === "hi"
                  ? "बोलकर जवाब दें"
                  : "Tap to Answer by Voice"}
              </span>
              <span className="mt-1 text-lg font-bold">
                {isListening
                  ? "Tap when done / बोलकर दबाएँ"
                  : "Tap and speak / दबाएँ और बोलें"}
              </span>
            </button>

            {liveTranscript && (
              <div className="rounded-2xl border-2 border-slate-400 bg-slate-50 p-3.5">
                <p className="text-base font-bold text-slate-600">
                  {language === "hi" ? "आपने कहा:" : "You said:"}
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-950">
                  {liveTranscript}
                </p>
              </div>
            )}

            {micError && (
              <div
                role="alert"
                className="rounded-2xl border-2 border-amber-700 bg-amber-50 p-3.5 text-lg font-bold text-slate-950"
              >
                {micError}
              </div>
            )}

            {/* Fallback Text Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                unlockSpeechSynthesis();
                saveAnswerAndAdvance(textInput);
              }}
              className="flex flex-col gap-2.5"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={currentQuestion.placeholder[language]}
                aria-label={currentQuestion.prompt[language]}
                className="min-h-[58px] w-full rounded-2xl border-2 border-slate-500 bg-white px-4 text-lg font-medium text-slate-950 placeholder:text-slate-500 focus:border-slate-950 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handlePreviousQuestion}
                  className="min-h-[58px] rounded-2xl border-2 border-slate-900 bg-slate-100 px-3 text-lg font-extrabold text-slate-950 active:scale-[0.98]"
                >
                  ← {language === "hi" ? "पिछला" : "Back"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockSpeechSynthesis();
                    saveAnswerAndAdvance(
                      language === "hi" ? "पता नहीं" : "Not sure"
                    );
                  }}
                  className="min-h-[58px] rounded-2xl border-2 border-slate-900 bg-white px-3 text-lg font-extrabold text-slate-900 active:scale-[0.98]"
                >
                  {language === "hi" ? "पता नहीं" : "Skip"}
                </button>
                <button
                  type="submit"
                  className="min-h-[58px] rounded-2xl border-2 border-slate-950 bg-slate-900 px-3 text-lg font-extrabold text-white active:scale-[0.98]"
                >
                  {questionIndex + 1 === QUESTIONS.length
                    ? language === "hi"
                      ? "सारांश →"
                      : "Finish →"
                    : language === "hi"
                    ? "आगे →"
                    : "Next →"}
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* PHASE 3A: LOADING SUMMARY */}
      {phase === "loading" && (
        <section className="my-5 flex flex-1 flex-col items-center justify-center gap-4">
          <div className="w-full rounded-3xl border-4 border-slate-900 bg-slate-100 p-7 text-center">
            <p className="text-2xl font-extrabold text-slate-950">
              {language === "hi"
                ? "आपकी शिकायत का सारांश तैयार हो रहा है..."
                : language === "hinglish"
                ? "Aapki complaint summary taiyar ho rahi hai..."
                : "Preparing your complaint summary..."}
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-700">
              {language === "hi"
                ? "कृपया कुछ सेकंड रुकें"
                : "Please wait a few seconds"}
            </p>
          </div>
        </section>
      )}

      {/* PHASE 3B: FINAL SUMMARY */}
      {phase === "summary" && summary && (
        <section className="my-5 flex flex-1 flex-col gap-4">
          <div className="rounded-3xl border-4 border-slate-900 bg-slate-50 p-5 shadow-md">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-red-800 px-4 py-2 text-lg font-extrabold text-white">
              <span aria-hidden="true">📋</span>
              <span>{summary.summaryTitle}</span>
            </div>

            <div className="mt-4 whitespace-pre-line rounded-2xl border-2 border-slate-300 bg-white p-4 text-xl font-bold leading-relaxed text-slate-950">
              {summary.factsSummary}
            </div>

            <div className="mt-4">
              <h2 className="text-xl font-extrabold text-slate-950">
                {language === "hi"
                  ? "अगले ज़रूरी कदम:"
                  : language === "hinglish"
                  ? "Agle zaroori kadam:"
                  : "Official Next Steps:"}
              </h2>
              <ul className="mt-2 flex flex-col gap-2.5">
                {summary.nextSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-2xl border-2 border-slate-300 bg-white p-3.5 text-lg font-bold leading-snug text-slate-950"
                  >
                    {idx + 1}. {step}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-4 rounded-2xl border-2 border-amber-700 bg-amber-50 p-3.5 text-lg font-extrabold text-slate-950">
              🔒 {SAFETY_REMINDER[language]}
            </p>
          </div>

          {/* THREE GIANT ACTION BUTTONS */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                unlockSpeechSynthesis();
                speakOut(summary.spokenSummary, language);
              }}
              className="flex min-h-[84px] w-full items-center justify-center rounded-3xl border-4 border-slate-950 bg-white px-5 py-4 text-center text-2xl font-extrabold text-slate-950 shadow-md active:scale-[0.98]"
            >
              {isSpeaking
                ? "🔊 Speaking... / सुन रहे हैं..."
                : "🔊 Read Aloud Again / फिर से सुनें"}
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                summary.whatsappText
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[84px] w-full items-center justify-center rounded-3xl border-4 border-emerald-950 bg-emerald-700 px-5 py-4 text-center text-2xl font-extrabold text-white shadow-md active:scale-[0.98] hover:bg-emerald-800"
            >
              💬 Share on WhatsApp / परिवार को WhatsApp करें
            </a>

            <a
              href="tel:1930"
              className="flex min-h-[90px] w-full items-center justify-center rounded-3xl border-4 border-red-950 bg-red-700 px-5 py-4 text-center text-2xl font-extrabold text-white shadow-lg active:scale-[0.98] hover:bg-red-800"
            >
              📞 Call 1930
            </a>
          </div>

          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[64px] w-full items-center justify-center rounded-2xl border-2 border-slate-900 bg-slate-100 px-4 text-center text-xl font-extrabold text-slate-950"
          >
            🌐 Open cybercrime.gov.in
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
              className="min-h-[58px] rounded-2xl border-2 border-slate-900 bg-white px-3 text-lg font-extrabold text-slate-950"
            >
              ✏️ {language === "hi" ? "जानकारी बदलें" : "Edit Details"}
            </button>
            <button
              type="button"
              onClick={handleStartOver}
              className="min-h-[58px] rounded-2xl border-2 border-slate-950 bg-slate-900 px-3 text-lg font-extrabold text-white"
            >
              🔄 {language === "hi" ? "फिर से शुरू करें" : "Start Over"}
            </button>
          </div>
        </section>
      )}

      {/* Persistent Compact Footer Helpline */}
      {phase !== "urgent" && (
        <footer className="border-t-2 border-slate-200 pt-3">
          <a
            href="tel:1930"
            className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-red-900 bg-red-50 px-4 text-lg font-extrabold text-red-900"
          >
            📞 Helpline 1930 • cybercrime.gov.in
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
    language === "hi"
      ? "जानकारी नहीं दी गई"
      : language === "hinglish"
      ? "Jankari nahi di gayi"
      : "Not shared";

  const when = details.whenHappened.trim() || notKnown;
  const amount = details.amountSent.trim() || notKnown;
  const method = details.paymentMethod.trim() || notKnown;
  const claim = details.callerClaim.trim() || notKnown;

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

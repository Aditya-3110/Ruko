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
import type {
  CheckRequest,
  CheckResponse,
  ConversationTurn,
  Language,
  Verdict,
} from "@/lib/types";

const LOST_MONEY_PATTERNS: RegExp[] = [
  /\b(i\s+)?(already\s+)?(sent|paid|transferred|lost|gave)\s+(the\s+)?(money|amount|cash|rs|rupees|inr)\b/i,
  /\bmoney\s+(is\s+)?(gone|deducted|debited|lost|stolen)\b/i,
  /\bi\s+got\s+scammed\b/i,
  /\bpaise\s+(bhej\s+diye|de\s+diye|kat\s+gaye|chale\s+gaye|loot\s+gaye)\b/i,
  /\bpaisa\s+(bhej\s+diya|kat\s+gaya|chala\s+gaya)\b/i,
  /पैसे\s*(भेज\s*दिए|दे\s*दिए|कट\s*गए|चले\s*गए)/,
  /मेरे\s*साथ\s*फ्रॉड\s*हो\s*गया/,
];

function matchesLostMoneyEmergency(text: string): boolean {
  return LOST_MONEY_PATTERNS.some((pattern) => pattern.test(text));
}

function getEmergencyWarning(language: Language): CheckResponse {
  if (language === "hi") {
    return {
      verdict: "emergency",
      reason: "आपने बताया कि पैसे भेजे जा चुके हैं या कट गए हैं।",
      nextStep: "अभी तुरंत 1930 और अपने बैंक को कॉल करें।",
      followUpQuestion: null,
      spokenReply:
        "तुरंत 1930 और अपने बैंक को कॉल करें। बिल्कुल देर न करें।",
    };
  }
  if (language === "hinglish") {
    return {
      verdict: "emergency",
      reason: "Aapne bataya ki paise bheje ja chuke hain ya kat gaye hain.",
      nextStep: "Abhi turant 1930 aur apne bank ko call karein.",
      followUpQuestion: null,
      spokenReply: "Call 1930 and your bank right now. Bilkul der na karein.",
    };
  }
  return {
    verdict: "emergency",
    reason: "You mentioned money has already been sent or deducted.",
    nextStep: "Call 1930 and your bank right now.",
    followUpQuestion: null,
    spokenReply: "Call 1930 and your bank right now.",
  };
}

function getCalmErrorSpeech(language: Language): string {
  if (language === "hi") {
    return "माफ़ कीजिए, कुछ समस्या आ गई। कृपया फिर से कोशिश करें।";
  }
  if (language === "hinglish") {
    return "Maaf kijiye, kuch dikkat aa gayi. Kripya fir se koshish karein.";
  }
  return "Sorry, something went wrong. Please tap Retry and try again.";
}

function getMicErrorSpeech(language: Language): string {
  if (language === "hi") {
    return "माइक काम नहीं कर रहा है। आप नीचे लिखकर या फोटो भेजकर जाँच सकते हैं।";
  }
  if (language === "hinglish") {
    return "Mic kaam nahi kar raha hai. Aap neeche likh kar ya photo bhej kar check kar sakte hain.";
  }
  return "Microphone could not start. You can type below or upload a screenshot instead.";
}

const VERDICT_STYLES: Record<
  Verdict,
  {
    bg: string;
    border: string;
    badgeBg: string;
    titleEn: string;
    titleHi: string;
    icon: string;
  }
> = {
  scam: {
    bg: "bg-red-50",
    border: "border-red-800",
    badgeBg: "bg-red-700 text-white",
    titleEn: "LIKELY A SCAM • STOP",
    titleHi: "यह फ्रॉड लगता है • रुकें",
    icon: "🚨",
  },
  safe: {
    bg: "bg-emerald-50",
    border: "border-emerald-800",
    badgeBg: "bg-emerald-700 text-white",
    titleEn: "LOOKS SAFE",
    titleHi: "यह सुरक्षित लगता है",
    icon: "✅",
  },
  not_sure: {
    bg: "bg-amber-50",
    border: "border-amber-700",
    badgeBg: "bg-amber-600 text-slate-950",
    titleEn: "NOT SURE • BE CAREFUL",
    titleHi: "पक्का नहीं • सावधान रहें",
    icon: "⚠️",
  },
  need_help: {
    bg: "bg-blue-50",
    border: "border-blue-800",
    badgeBg: "bg-blue-700 text-white",
    titleEn: "OFFICIAL GUIDANCE",
    titleHi: "सही मदद और सलाह",
    icon: "ℹ️",
  },
  emergency: {
    bg: "bg-red-100",
    border: "border-red-900",
    badgeBg: "bg-red-800 text-white",
    titleEn: "EMERGENCY • ACT NOW",
    titleHi: "आपातकाल • तुरंत कॉल करें",
    icon: "🆘",
  },
};

const LANGUAGE_LABELS: Array<{ id: Language; label: string }> = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
];

export default function CheckPage() {
  const [language, setLanguage] = useState<Language>("hi");
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [transcript, setTranscript] = useState("");
  const [textInput, setTextInput] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");

  const [history, setHistory] = useState<ConversationTurn[]>([]);
  const [followUpCount, setFollowUpCount] = useState(0);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    text: string;
    img?: string;
    mime?: string;
  } | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestTranscriptRef = useRef("");

  useEffect(() => {
    initVoices();
    return () => {
      stopSpeaking();
      recognitionRef.current?.abort();
    };
  }, []);

  function playSpokenReply(text: string, lang: Language) {
    speakText(text, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }

  async function submitCheck(
    inputText: string,
    imgBase64?: string | null,
    imgMime?: string
  ) {
    const trimmed = inputText.trim();
    if (!trimmed && !imgBase64) return;

    setErrorMsg(null);
    setLastPayload({
      text: trimmed,
      img: imgBase64 ?? undefined,
      mime: imgMime,
    });

    // Fast local keyword check before API call for already-lost/sent money
    if (trimmed && matchesLostMoneyEmergency(trimmed)) {
      const emergencyRes = getEmergencyWarning(language);
      setResult(emergencyRes);
      playSpokenReply(emergencyRes.spokenReply, language);
      return;
    }

    setIsLoading(true);
    try {
      const payload: CheckRequest = {
        transcript: trimmed,
        history,
        language,
        followUpCount,
        ...(imgBase64
          ? { imageBase64: imgBase64, imageMimeType: imgMime || "image/jpeg" }
          : {}),
      };

      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as CheckResponse;
      setResult(data);

      const userTurnText = trimmed || "[Screenshot uploaded]";
      const assistantTurnText = data.followUpQuestion
        ? `${data.spokenReply} ${data.followUpQuestion}`
        : data.spokenReply;

      setHistory((prev) => [
        ...prev,
        { role: "user", text: userTurnText },
        { role: "assistant", text: assistantTurnText },
      ]);

      if (data.followUpQuestion) {
        setFollowUpCount((prev) => prev + 1);
      }

      setTextInput("");
      setImagePreview(null);

      const textToSpeak = data.followUpQuestion
        ? `${data.spokenReply} ${data.followUpQuestion}`
        : data.spokenReply;
      playSpokenReply(textToSpeak, language);
    } catch {
      const calmErr = getCalmErrorSpeech(language);
      setErrorMsg(calmErr);
      playSpokenReply(calmErr, language);
    } finally {
      setIsLoading(false);
    }
  }

  function handleMicToggle() {
    unlockSpeechSynthesis();
    stopSpeaking();
    setErrorMsg(null);

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      const finalSpoken = latestTranscriptRef.current.trim();
      if (finalSpoken) {
        void submitCheck(finalSpoken, imagePreview, imageMimeType);
      }
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      const micErr = getMicErrorSpeech(language);
      setErrorMsg(micErr);
      playSpokenReply(micErr, language);
      return;
    }

    latestTranscriptRef.current = "";
    setTranscript("");

    const recognition = createSpeechRecognition(language, {
      onTranscript: (text) => {
        latestTranscriptRef.current = text;
        setTranscript(text);
      },
      onError: () => {
        setIsListening(false);
        const micErr = getMicErrorSpeech(language);
        setErrorMsg(micErr);
        playSpokenReply(micErr, language);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });

    if (!recognition) {
      const micErr = getMicErrorSpeech(language);
      setErrorMsg(micErr);
      playSpokenReply(micErr, language);
      return;
    }

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      const micErr = getMicErrorSpeech(language);
      setErrorMsg(micErr);
      playSpokenReply(micErr, language);
    }
  }

  function handleImageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    unlockSpeechSynthesis();
    const file = event.target.files?.[0];
    if (!file) return;

    const mime = file.type || "image/jpeg";
    setImageMimeType(mime);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) return;
      setImagePreview(dataUrl);
      void submitCheck(textInput || transcript, dataUrl, mime);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function handleReset() {
    unlockSpeechSynthesis();
    stopSpeaking();
    recognitionRef.current?.abort();
    setIsListening(false);
    setIsLoading(false);
    setTranscript("");
    latestTranscriptRef.current = "";
    setTextInput("");
    setImagePreview(null);
    setHistory([]);
    setFollowUpCount(0);
    setResult(null);
    setErrorMsg(null);
    setLastPayload(null);
  }

  function handleRetry() {
    unlockSpeechSynthesis();
    if (lastPayload) {
      void submitCheck(lastPayload.text, lastPayload.img, lastPayload.mime);
    } else {
      setErrorMsg(null);
    }
  }

  const verdictStyle = result ? VERDICT_STYLES[result.verdict] : null;

  return (
    <main className="flex flex-1 flex-col justify-between px-4 py-5">
      {/* Top Bar: Back + Language Toggle */}
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            onClick={() => stopSpeaking()}
            className="inline-flex min-h-[54px] items-center rounded-2xl border-2 border-slate-900 bg-slate-100 px-4 text-xl font-bold text-slate-950 active:scale-[0.98]"
          >
            ← Back
          </Link>
          <span className="text-xl font-extrabold text-slate-900">
            Ruko • जाँचें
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
                onClick={() => {
                  unlockSpeechSynthesis();
                  setLanguage(item.id);
                }}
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

      {/* Center Interactive Area */}
      <section className="my-5 flex flex-1 flex-col justify-center gap-5">
        {/* Error Banner with Calm Retry */}
        {errorMsg && (
          <div
            role="alert"
            className="rounded-3xl border-4 border-amber-700 bg-amber-50 p-5 text-center"
          >
            <p className="text-xl font-bold text-slate-950">{errorMsg}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 min-h-[64px] w-full rounded-2xl border-2 border-slate-950 bg-amber-400 px-6 text-xl font-extrabold text-slate-950 active:scale-[0.98]"
            >
              🔄 Retry / फिर से कोशिश करें
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="rounded-3xl border-4 border-slate-900 bg-slate-100 p-7 text-center">
            <p className="text-2xl font-extrabold text-slate-950">
              Checking... जाँच हो रही है...
            </p>
            <p className="mt-2 text-lg font-medium text-slate-700">
              Please wait a moment / कृपया एक पल रुकें
            </p>
          </div>
        )}

        {/* Result Verdict Card */}
        {result && verdictStyle && !isLoading && (
          <div
            className={`rounded-3xl border-4 ${verdictStyle.border} ${verdictStyle.bg} p-5 shadow-md`}
          >
            <div
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-lg font-extrabold ${verdictStyle.badgeBg}`}
            >
              <span aria-hidden="true">{verdictStyle.icon}</span>
              <span>
                {language === "hi"
                  ? verdictStyle.titleHi
                  : verdictStyle.titleEn}
              </span>
            </div>

            <p className="mt-4 text-2xl font-extrabold leading-snug text-slate-950">
              {result.reason}
            </p>

            <p className="mt-3 rounded-2xl border-2 border-slate-900/20 bg-white/80 p-4 text-xl font-bold text-slate-950">
              👉 {result.nextStep}
            </p>

            {result.followUpQuestion && (
              <div className="mt-4 rounded-2xl border-2 border-slate-900 bg-white p-4">
                <p className="text-base font-bold uppercase tracking-wide text-slate-600">
                  Question ({followUpCount}/2)
                </p>
                <p className="mt-1 text-xl font-extrabold text-slate-950">
                  {result.followUpQuestion}
                </p>
                <p className="mt-1 text-base font-medium text-slate-700">
                  Tap the mic below to answer / जवाब देने के लिए माइक दबाएँ
                </p>
              </div>
            )}

            {/* Emergency CTAs */}
            {result.verdict === "emergency" && (
              <div className="mt-5 flex flex-col gap-3">
                <a
                  href="tel:1930"
                  className="flex min-h-[76px] w-full items-center justify-center rounded-2xl border-4 border-red-950 bg-red-700 px-5 text-center text-2xl font-extrabold text-white shadow-md"
                >
                  📞 Call 1930 Now / 1930 कॉल करें
                </a>
                <Link
                  href="/emergency"
                  className="flex min-h-[76px] w-full items-center justify-center rounded-2xl border-4 border-red-950 bg-red-900 px-5 text-center text-2xl font-extrabold text-white shadow-md"
                >
                  🚨 Open Emergency Help / मदद पेज खोलें
                </Link>
              </div>
            )}

            {/* Repeat & Check Another */}
            <div className="mt-5 grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => {
                  unlockSpeechSynthesis();
                  const text = result.followUpQuestion
                    ? `${result.spokenReply} ${result.followUpQuestion}`
                    : result.spokenReply;
                  playSpokenReply(text, language);
                }}
                className="min-h-[68px] w-full rounded-2xl border-2 border-slate-950 bg-white px-5 text-xl font-extrabold text-slate-950 active:scale-[0.98]"
              >
                {isSpeaking
                  ? "🔊 Speaking... / सुनें"
                  : "🔊 Repeat / फिर से सुनें"}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="min-h-[68px] w-full rounded-2xl border-2 border-slate-950 bg-slate-900 px-5 text-xl font-extrabold text-white active:scale-[0.98]"
              >
                🔄 Check Another / नया जाँचें
              </button>
            </div>
          </div>
        )}

        {/* Giant Mic Button (shown always unless emergency finalizes, or when answering follow-up) */}
        {(!result || result.followUpQuestion !== null) && !isLoading && (
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={handleMicToggle}
              aria-pressed={isListening}
              className={`flex min-h-[176px] w-full flex-col items-center justify-center rounded-3xl border-4 px-6 py-6 text-center shadow-lg transition-all active:scale-[0.98] ${
                isListening
                  ? "animate-pulse border-red-950 bg-red-600 text-white"
                  : "border-emerald-950 bg-emerald-700 text-white hover:bg-emerald-800"
              }`}
            >
              <span className="mb-2 text-5xl" aria-hidden="true">
                {isListening ? "⏹️" : "🎤"}
              </span>
              <span className="text-2xl font-extrabold leading-snug">
                {isListening
                  ? "Listening... Tap to Stop"
                  : result?.followUpQuestion
                  ? "Tap to Answer by Voice"
                  : "Tap to Speak"}
              </span>
              <span className="mt-1 text-xl font-bold leading-snug">
                {isListening
                  ? "सुन रहे हैं... रोकने के लिए दबाएँ"
                  : result?.followUpQuestion
                  ? "बोलकर जवाब दें"
                  : "बोलने के लिए दबाएँ"}
              </span>
            </button>

            {transcript && (
              <div className="w-full rounded-2xl border-2 border-slate-400 bg-slate-50 p-4">
                <p className="text-base font-bold text-slate-600">
                  You said / आपने कहा:
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-950">
                  {transcript}
                </p>
              </div>
            )}

            {/* Upload Screenshot Button */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="sr-only"
              aria-label="Upload screenshot or photo"
            />
            <button
              type="button"
              onClick={() => {
                unlockSpeechSynthesis();
                fileInputRef.current?.click();
              }}
              className="flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl border-4 border-slate-900 bg-amber-300 px-5 text-center text-xl font-extrabold text-slate-950 shadow-sm active:scale-[0.98] hover:bg-amber-400"
            >
              <span aria-hidden="true">📷</span>
              <span>Upload Screenshot / फोटो भेजें</span>
            </button>
          </div>
        )}
      </section>

      {/* Subtle Fallback Text Input */}
      <footer className="border-t-2 border-slate-200 pt-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockSpeechSynthesis();
            void submitCheck(textInput, imagePreview, imageMimeType);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Or type message here / यहाँ लिखें..."
            aria-label="Type message or link to check"
            className="min-h-[56px] flex-1 rounded-2xl border-2 border-slate-400 bg-white px-4 text-lg font-medium text-slate-950 placeholder:text-slate-500 focus:border-slate-950 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || (!textInput.trim() && !imagePreview)}
            className="min-h-[56px] rounded-2xl border-2 border-slate-950 bg-slate-900 px-5 text-lg font-extrabold text-white disabled:opacity-40"
          >
            Check
          </button>
        </form>
      </footer>
    </main>
  );
}

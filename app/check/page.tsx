"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { matchesLostMoneyEmergency } from "@/lib/safety";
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
import type {
  CheckRequest,
  CheckResponse,
  ConversationTurn,
  Language,
  Verdict,
} from "@/lib/types";

function getEmergencyWarning(language: Language): CheckResponse {
  if (language === "mr") {
    return {
      verdict: "emergency",
      reason: "तुम्ही सांगितले की पैसे आधीच पाठवले गेले आहेत किंवा कापले गेले आहेत.",
      nextStep: "आत्ताच 1930 आणि तुमच्या बँकेला कॉल करा.",
      followUpQuestion: null,
      spokenReply:
        "लगेच 1930 आणि तुमच्या बँकेला कॉल करा. अजिबात उशीर करू नका.",
    };
  }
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
  if (language === "mr") {
    return "माफ करा, काहीतरी तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा.";
  }
  if (language === "hi") {
    return "माफ़ कीजिए, कुछ समस्या आ गई। कृपया फिर से कोशिश करें।";
  }
  if (language === "hinglish") {
    return "Maaf kijiye, kuch dikkat aa gayi. Kripya fir se koshish karein.";
  }
  return "Sorry, something went wrong. Please tap Retry and try again.";
}

function getMicErrorSpeech(language: Language): string {
  if (language === "mr") {
    return "माइक सुरू होऊ शकला नाही. तुम्ही खाली लिहून किंवा फोटो पाठवून तपासू शकता.";
  }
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
    accentBorder: string;
    cardBg: string;
    cardBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    titleEn: string;
    titleHi: string;
  }
> = {
  scam: {
    accentBorder: "border-l-4 border-l-[#B91C1C]",
    cardBg: "bg-white",
    cardBorder: "border border-[#FECACA]",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#B91C1C]",
    badgeBorder: "border-[#FECACA]",
    titleEn: "LIKELY A SCAM",
    titleHi: "यह फ्रॉड लगता है",
  },
  safe: {
    accentBorder: "border-l-4 border-l-[#15803D]",
    cardBg: "bg-white",
    cardBorder: "border border-[#BBF7D0]",
    badgeBg: "bg-[#F0FDF4]",
    badgeText: "text-[#15803D]",
    badgeBorder: "border-[#BBF7D0]",
    titleEn: "LOOKS SAFE",
    titleHi: "यह सुरक्षित लगता है",
  },
  not_sure: {
    accentBorder: "border-l-4 border-l-[#B45309]",
    cardBg: "bg-white",
    cardBorder: "border border-[#FDE68A]",
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
    badgeBorder: "border-[#FDE68A]",
    titleEn: "NOT SURE · BE CAREFUL",
    titleHi: "पक्का नहीं · सावधान रहें",
  },
  need_help: {
    accentBorder: "border-l-4 border-l-[#1D4ED8]",
    cardBg: "bg-white",
    cardBorder: "border border-[#BFDBFE]",
    badgeBg: "bg-[#EFF6FF]",
    badgeText: "text-[#1D4ED8]",
    badgeBorder: "border-[#BFDBFE]",
    titleEn: "OFFICIAL GUIDANCE",
    titleHi: "सही मदद और सलाह",
  },
  emergency: {
    accentBorder: "border-l-4 border-l-[#B91C1C]",
    cardBg: "bg-[#FEF2F2]",
    cardBorder: "border-2 border-[#FECACA]",
    badgeBg: "bg-white",
    badgeText: "text-[#B91C1C]",
    badgeBorder: "border-[#FECACA]",
    titleEn: "EMERGENCY · ACT NOW",
    titleHi: "आपातकाल · तुरंत कॉल करें",
  },
};

const LANGUAGE_LABELS: Array<{ id: Language; label: string }> = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
];

async function resizeImageToJpeg(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Canvas context unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image"));
    };
    img.src = objectUrl;
  });
}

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
  const [micSupported, setMicSupported] = useState(true);
  const [lastPayload, setLastPayload] = useState<{
    text: string;
    img?: string;
    mime?: string;
  } | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestTranscriptRef = useRef("");
  const recognitionAbortedRef = useRef(false);
  const recognitionSubmittedRef = useRef(false);
  const submitCheckRef = useRef<
    (
      inputText: string,
      imgBase64?: string | null,
      imgMime?: string
    ) => Promise<void>
  >(async () => {});

  useEffect(() => {
    initVoices();
    setMicSupported(isSpeechRecognitionSupported());
    setLanguage(getStoredLanguage("hi"));
    return () => {
      recognitionAbortedRef.current = true;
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

  submitCheckRef.current = submitCheck;

  function handleMicToggle() {
    unlockSpeechSynthesis();
    stopSpeaking();
    setErrorMsg(null);

    if (isListening) {
      // Only call stop() and let onEnd submit exactly once
      recognitionRef.current?.stop();
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      const micErr = getMicErrorSpeech(language);
      setErrorMsg(micErr);
      playSpokenReply(micErr, language);
      return;
    }

    latestTranscriptRef.current = "";
    recognitionAbortedRef.current = false;
    recognitionSubmittedRef.current = false;
    setTranscript("");

    const recognition = createSpeechRecognition(language, {
      onTranscript: (text) => {
        latestTranscriptRef.current = text;
        setTranscript(text);
      },
      onError: () => {
        recognitionAbortedRef.current = true;
        setIsListening(false);
        const micErr = getMicErrorSpeech(language);
        setErrorMsg(micErr);
        playSpokenReply(micErr, language);
      },
      onEnd: () => {
        setIsListening(false);
        if (recognitionAbortedRef.current || recognitionSubmittedRef.current) {
          return;
        }
        const finalSpoken = latestTranscriptRef.current.trim();
        if (finalSpoken) {
          recognitionSubmittedRef.current = true;
          void submitCheckRef.current(finalSpoken, imagePreview, imageMimeType);
        }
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

  async function handleImageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    unlockSpeechSynthesis();
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const resizedDataUrl = await resizeImageToJpeg(file, 1280, 0.8);
      setImageMimeType("image/jpeg");
      setImagePreview(resizedDataUrl);
      void submitCheck(textInput || transcript, resizedDataUrl, "image/jpeg");
    } catch {
      const calmErr = getCalmErrorSpeech(language);
      setErrorMsg(calmErr);
      playSpokenReply(calmErr, language);
    }
  }

  function handleReset() {
    unlockSpeechSynthesis();
    recognitionAbortedRef.current = true;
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
    <main className="flex flex-1 flex-col justify-between bg-[#F3F4F6]">
      {/* Sticky Native-Style Top Bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-md">
        <Link
          href="/"
          onClick={() => {
            recognitionAbortedRef.current = true;
            stopSpeaking();
            recognitionRef.current?.abort();
          }}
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
                onClick={() => {
                  unlockSpeechSynthesis();
                  setLanguage(item.id);
                  setStoredLanguage(item.id);
                }}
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

      {/* Center Stage */}
      <section className="flex flex-1 flex-col justify-center gap-5 px-5 py-6">
        {/* Error Card */}
        {errorMsg && (
          <div
            role="alert"
            className="animate-fade-slide-up rounded-3xl border border-[#FDE68A] border-l-4 border-l-[#B45309] bg-[#FFFBEB] p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]"
          >
            <p className="text-[19px] font-semibold text-[#0F172A]">
              {errorMsg}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 flex min-h-[56px] w-full items-center justify-center rounded-2xl border border-[#B45309] bg-white px-5 text-[18px] font-bold text-[#B45309] transition-all duration-150 active:scale-[0.97]"
            >
              Retry / फिर से कोशिश करें
            </button>
          </div>
        )}

        {/* Animated Shimmer Loading State */}
        {isLoading && (
          <div className="animate-fade-slide-up rounded-3xl border border-[rgba(15,23,42,0.07)] bg-white p-7 text-center shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]">
            <div className="mx-auto mb-5 flex h-9 items-center justify-center gap-1.5">
              <span className="animate-wave-bar-1 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-2 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-3 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-4 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
              <span className="animate-wave-bar-5 h-7 w-1.5 rounded-full bg-[#1D4ED8]" />
            </div>
            <p className="text-[22px] font-bold text-[#0F172A]">
              Checking message...
            </p>
            <p className="mt-1 text-[18px] font-medium text-[#475569]">
              जाँच हो रही है... कृपया एक पल रुकें
            </p>
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div className="animate-shimmer-bar h-full w-1/2 rounded-full bg-[#1D4ED8]" />
            </div>
          </div>
        )}

        {/* Verdict / Emergency Card */}
        {result && verdictStyle && !isLoading && (
          <div
            className={`animate-fade-slide-up rounded-3xl ${verdictStyle.cardBorder} ${verdictStyle.accentBorder} ${verdictStyle.cardBg} p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]`}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[13px] font-bold tracking-wide ${verdictStyle.badgeBorder} ${verdictStyle.badgeBg} ${verdictStyle.badgeText}`}
              >
                <span>
                  {language === "hi"
                    ? verdictStyle.titleHi
                    : verdictStyle.titleEn}
                </span>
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

            <p className="mt-4 text-[22px] font-bold leading-snug text-[#0F172A]">
              {result.reason}
            </p>

            <div className="mt-4 rounded-2xl border border-[rgba(15,23,42,0.06)] bg-[#F3F4F6] p-4">
              <p className="text-[13px] font-bold uppercase tracking-wide text-[#475569]">
                Next Step / अगला कदम
              </p>
              <p className="mt-1 text-[19px] font-semibold text-[#0F172A]">
                {result.nextStep}
              </p>
            </div>

            {result.followUpQuestion && (
              <div className="mt-4 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-[#1D4ED8]">
                  Question ({followUpCount}/2)
                </p>
                <p className="mt-1 text-[20px] font-bold text-[#0F172A]">
                  {result.followUpQuestion}
                </p>
                <p className="mt-1 text-[16px] text-[#475569]">
                  Tap the mic below to answer / बोलकर जवाब दें
                </p>
              </div>
            )}

            {/* Emergency Override CTAs */}
            {result.verdict === "emergency" && (
              <div className="mt-5 flex flex-col gap-3">
                <a
                  href="tel:1930"
                  className="flex min-h-[68px] w-full items-center justify-center gap-3 rounded-2xl bg-[#B91C1C] px-5 text-center text-[21px] font-bold text-white shadow-sm transition-all duration-150 active:scale-[0.97]"
                >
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
                  <span>Call 1930</span>
                </a>
                <Link
                  href="/emergency"
                  className="flex min-h-[60px] w-full items-center justify-center rounded-2xl border-2 border-[#B91C1C] bg-white px-5 text-center text-[19px] font-bold text-[#B91C1C] transition-all duration-150 active:scale-[0.97]"
                >
                  Open Emergency Guide
                </Link>
              </div>
            )}

            {/* Listen Again & Check Another */}
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  unlockSpeechSynthesis();
                  const text = result.followUpQuestion
                    ? `${result.spokenReply} ${result.followUpQuestion}`
                    : result.spokenReply;
                  playSpokenReply(text, language);
                }}
                className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[rgba(15,23,42,0.12)] bg-white px-5 text-[18px] font-bold text-[#0F172A] transition-all duration-150 active:scale-[0.97]"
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
                    : "Listen Again / फिर से सुनें"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[58px] w-full items-center justify-center rounded-2xl bg-[#0F172A] px-5 text-[18px] font-bold text-white transition-all duration-150 active:scale-[0.97]"
              >
                Check Another / नया जाँचें
              </button>
            </div>
          </div>
        )}

        {/* Elevated White Voice Stage Card */}
        {(!result || result.followUpQuestion !== null) && !isLoading && (
          <div className="animate-fade-slide-up flex flex-col items-center gap-5 rounded-3xl border border-[rgba(15,23,42,0.07)] bg-white p-6 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.06)]">
            {/* Circular Tactile Mic Button */}
            <div className="flex flex-col items-center pt-2">
              <div className="relative flex items-center justify-center">
                {!isListening && (
                  <span
                    aria-hidden="true"
                    className="animate-mic-breathe pointer-events-none absolute h-[142px] w-[142px] rounded-full bg-[#15803D]"
                  />
                )}
                {isListening && (
                  <>
                    <span
                      aria-hidden="true"
                      className="animate-mic-ripple pointer-events-none absolute h-[124px] w-[124px] rounded-full border-2 border-[#B91C1C]"
                    />
                    <span
                      aria-hidden="true"
                      className="animate-mic-ripple-delayed pointer-events-none absolute h-[124px] w-[124px] rounded-full border-2 border-[#B91C1C]"
                    />
                  </>
                )}

                <button
                  type="button"
                  onClick={handleMicToggle}
                  aria-pressed={isListening}
                  aria-label={
                    isListening ? "Tap to Stop listening" : "Tap to Speak"
                  }
                  className={`relative z-10 flex h-[124px] w-[124px] items-center justify-center rounded-full border-4 shadow-md transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                    isListening
                      ? "border-[#991B1B] bg-[#B91C1C] text-white"
                      : "border-[#166534] bg-[#15803D] text-white"
                  }`}
                >
                  {isListening ? (
                    <svg
                      width="38"
                      height="38"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg
                      width="42"
                      height="42"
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

              {/* 5-bar Live Audio Equalizer Waveform */}
              {(isListening || isSpeaking) && (
                <div
                  aria-hidden="true"
                  className="mt-4 flex h-7 items-center justify-center gap-1.5"
                >
                  <span
                    className={`animate-wave-bar-1 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-2 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-3 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-4 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-5 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B91C1C]" : "bg-[#1D4ED8]"
                    }`}
                  />
                </div>
              )}

              <div className="mt-4 text-center">
                <p className="text-[21px] font-bold text-[#0F172A]">
                  {isListening
                    ? "Tap to Stop"
                    : result?.followUpQuestion
                    ? "Tap to Answer"
                    : "Tap to Speak"}
                </p>
                <p className="text-[19px] font-medium text-[#475569]">
                  {isListening
                    ? "रोकने के लिए दबाएं"
                    : result?.followUpQuestion
                    ? "जवाब देने के लिए दबाएं"
                    : "बोलने के लिए दबाएं"}
                </p>
              </div>
            </div>

            {transcript && (
              <div className="w-full rounded-2xl border border-[rgba(15,23,42,0.07)] bg-[#F3F4F6] p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-[#475569]">
                  You said / आपने कहा
                </p>
                <p className="mt-1 text-[19px] font-medium text-[#0F172A]">
                  {transcript}
                </p>
              </div>
            )}

            {/* Secondary Outlined Upload Screenshot Button */}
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
              className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl border border-[rgba(15,23,42,0.12)] bg-[#F3F4F6] px-5 text-center text-[18px] font-semibold text-[#0F172A] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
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
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span>Upload Screenshot / फोटो भेजें</span>
            </button>
          </div>
        )}
      </section>

      {/* Fallback Text Input */}
      <footer
        className={`border-t px-4 py-3 ${
          !micSupported || errorMsg
            ? "border-[#1D4ED8] bg-[#EFF6FF]"
            : "border-slate-200/70 bg-white/85 backdrop-blur-md"
        }`}
      >
        {(!micSupported || errorMsg) && (
          <p className="mb-2 text-[15px] font-bold text-[#1D4ED8]">
            {language === "hi"
              ? "माइक काम न करे तो यहाँ लिखकर जाँचें:"
              : "Type or paste the message here to check:"}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockSpeechSynthesis();
            void submitCheck(textInput, imagePreview, imageMimeType);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Or type message here / यहाँ लिखें..."
            aria-label="Type message or link to check"
            className="min-h-[48px] flex-1 rounded-2xl border border-[#CBD5E1] bg-white px-4 text-[17px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || (!textInput.trim() && !imagePreview)}
            aria-label="Send message"
            className="flex h-[48px] min-w-[64px] items-center justify-center rounded-2xl bg-[#1D4ED8] px-4 text-[16px] font-semibold text-white transition-all duration-150 active:scale-[0.97] disabled:bg-[#CBD5E1] disabled:text-[#64748B]"
          >
            Send
          </button>
        </form>
      </footer>
    </main>
  );
}

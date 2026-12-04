"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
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
      reason:
        "तुम्ही सांगितले की पैसे आधीच पाठवले गेले आहेत किंवा कापले गेले आहेत.",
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
    accentBorder: string;
    cardBg: string;
    cardBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    titleEn: string;
    titleHi: string;
    titleHinglish: string;
  }
> = {
  scam: {
    accentBorder: "border-l-4 border-l-[#B3261E]",
    cardBg: "bg-white",
    cardBorder: "border border-[#FECACA]",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#B3261E]",
    badgeBorder: "border-[#FECACA]",
    titleEn: "LIKELY A SCAM",
    titleHi: "यह फ्रॉड लगता है",
    titleHinglish: "YEH SCAM LAGTA HAI",
  },
  safe: {
    accentBorder: "border-l-4 border-l-[#0F5C5A]",
    cardBg: "bg-white",
    cardBorder: "border border-[#0F5C5A]/25",
    badgeBg: "bg-[#0F5C5A]/10",
    badgeText: "text-[#0F5C5A]",
    badgeBorder: "border-[#0F5C5A]/25",
    titleEn: "LOOKS SAFE",
    titleHi: "यह सुरक्षित लगता है",
    titleHinglish: "SAFE LAGTA HAI",
  },
  not_sure: {
    accentBorder: "border-l-4 border-l-[#F2A93B]",
    cardBg: "bg-white",
    cardBorder: "border border-[#F2A93B]/50",
    badgeBg: "bg-[#FFF8EC]",
    badgeText: "text-[#9A5B00]",
    badgeBorder: "border-[#F2A93B]/60",
    titleEn: "NOT SURE · BE CAREFUL",
    titleHi: "पक्का नहीं · सावधान रहें",
    titleHinglish: "PAKKA NAHI · SAVDHAAN RAHEIN",
  },
  need_help: {
    accentBorder: "border-l-4 border-l-[#0F5C5A]",
    cardBg: "bg-white",
    cardBorder: "border border-[#0F5C5A]/25",
    badgeBg: "bg-[#0F5C5A]/10",
    badgeText: "text-[#0F5C5A]",
    badgeBorder: "border-[#0F5C5A]/25",
    titleEn: "OFFICIAL GUIDANCE",
    titleHi: "सही मदद और सलाह",
    titleHinglish: "SAHI MADAD",
  },
  emergency: {
    accentBorder: "border-l-4 border-l-[#B3261E]",
    cardBg: "bg-[#FEF2F2]",
    cardBorder: "border-2 border-[#FECACA]",
    badgeBg: "bg-white",
    badgeText: "text-[#B3261E]",
    badgeBorder: "border-[#FECACA]",
    titleEn: "EMERGENCY · ACT NOW",
    titleHi: "आपातकाल · तुरंत कॉल करें",
    titleHinglish: "EMERGENCY · ABHI CALL KAREIN",
  },
};

const LANGUAGE_LABELS: Array<{ id: Language; label: string }> = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
];

const CHECK_COPY: Record<
  "hi" | "en" | "hinglish",
  {
    back: string;
    tapToSpeak: string;
    tapToStop: string;
    tapToAnswer: string;
    uploadScreenshot: string;
    examplesHeading: string;
    examples: string[];
    checkingTitle: string;
    checkingSub: string;
    nextStepLabel: string;
    answerPrompt: string;
    listenAgain: string;
    speaking: string;
    checkAnother: string;
    call1930: string;
    openEmergency: string;
    retry: string;
    youSaid: string;
    typePlaceholder: string;
    send: string;
    fallbackLabel: string;
  }
> = {
  hi: {
    back: "वापस",
    tapToSpeak: "बोलने के लिए दबाएँ",
    tapToStop: "रोकने के लिए दबाएँ",
    tapToAnswer: "बोलकर जवाब दें",
    uploadScreenshot: "स्क्रीनशॉट भेजें",
    examplesHeading: "उदाहरण — आप ऐसे पूछ सकते हैं:",
    examples: [
      "“बैंक से कॉल आया है, OTP माँग रहे हैं।”",
      "“बिजली बिल का लिंक आया है, क्या खोलूँ?”",
      "“कूरियर वाला 5 रुपये भेजने को बोल रहा है।”",
    ],
    checkingTitle: "जाँच हो रही है...",
    checkingSub: "कृपया एक पल रुकें",
    nextStepLabel: "अगला कदम",
    answerPrompt: "जवाब देने के लिए नीचे माइक दबाएँ",
    listenAgain: "फिर से सुनें",
    speaking: "सुन रहे हैं...",
    checkAnother: "नया जाँचें",
    call1930: "1930 पर कॉल करें",
    openEmergency: "आपातकाल मदद खोलें",
    retry: "फिर से कोशिश करें",
    youSaid: "आपने कहा",
    typePlaceholder: "यहाँ मैसेज या लिंक लिखें...",
    send: "भेजें",
    fallbackLabel: "माइक काम न करे तो यहाँ लिखकर जाँचें:",
  },
  en: {
    back: "Back",
    tapToSpeak: "Tap to Speak",
    tapToStop: "Tap to Stop",
    tapToAnswer: "Tap to Answer",
    uploadScreenshot: "Upload Screenshot",
    examplesHeading: "Try saying something like:",
    examples: [
      "“Someone from my bank is asking for my OTP.”",
      "“I got an SMS link to update my KYC.”",
      "“A courier caller asked me to pay ₹5.”",
    ],
    checkingTitle: "Checking message...",
    checkingSub: "Please wait a moment",
    nextStepLabel: "Next Step",
    answerPrompt: "Tap the mic below to answer",
    listenAgain: "Listen Again",
    speaking: "Speaking...",
    checkAnother: "Check Another",
    call1930: "Call 1930",
    openEmergency: "Open Emergency Guide",
    retry: "Retry",
    youSaid: "You said",
    typePlaceholder: "Type or paste message here...",
    send: "Send",
    fallbackLabel: "Type or paste the message here to check:",
  },
  hinglish: {
    back: "Vaapas",
    tapToSpeak: "Bolne ke liye dabayein",
    tapToStop: "Rokne ke liye dabayein",
    tapToAnswer: "Bolkar jawaab dein",
    uploadScreenshot: "Screenshot bhejein",
    examplesHeading: "Aise pooch sakte hain:",
    examples: [
      "“Bank se call aaya hai, OTP maang rahe hain.”",
      "“KYC update karne ka link aaya hai.”",
      "“Courier wala ₹5 bhejne ko bol raha hai.”",
    ],
    checkingTitle: "Jaanch ho rahi hai...",
    checkingSub: "Kripya ek pal rukein",
    nextStepLabel: "Agla Kadam",
    answerPrompt: "Jawaab dene ke liye neeche mic dabayein",
    listenAgain: "Fir se sunein",
    speaking: "Sun rahe hain...",
    checkAnother: "Naya jaanchein",
    call1930: "1930 par call karein",
    openEmergency: "Emergency help kholein",
    retry: "Fir se koshish karein",
    youSaid: "Aapne kaha",
    typePlaceholder: "Yahan message ya link likhein...",
    send: "Bhejein",
    fallbackLabel: "Mic kaam na kare to yahan likhein:",
  },
};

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
      onError: (errorCode) => {
        recognitionAbortedRef.current = true;
        setIsListening(false);
        if (errorCode === "aborted") {
          return;
        }
        const micErr =
          errorCode === "no-speech"
            ? language === "hi"
              ? "कोई आवाज़ नहीं सुनाई दी। फिर से माइक दबाएँ और बोलें।"
              : language === "hinglish"
              ? "Koi aawaz nahi sunai di. Fir se mic dabayein aur bolein."
              : "Did not hear anything. Tap the mic and speak clearly."
            : getMicErrorSpeech(language);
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

  const copyKey =
    language === "en" || language === "hinglish" ? language : "hi";
  const copy = CHECK_COPY[copyKey];
  const verdictStyle = result ? VERDICT_STYLES[result.verdict] : null;

  return (
    <main className="flex flex-1 flex-col justify-between overflow-x-hidden bg-[#F7F9F8]">
      {/* Editorial Paper & Teal Top Bar */}
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-[#1f3038]/10 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/"
              onClick={() => {
                recognitionAbortedRef.current = true;
                stopSpeaking();
                recognitionRef.current?.abort();
              }}
              aria-label={copy.back}
              className="taste-card inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#1f3038]/12 bg-[#ecf0f2] px-2.5 text-[15px] font-medium text-[#1f3038]"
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
                className="text-[#0d7480]"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span>{copy.back}</span>
            </Link>
            <Logo className="h-8 w-8 shrink-0 rounded-lg shadow-xs" />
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
                  onClick={() => {
                    unlockSpeechSynthesis();
                    setLanguage(item.id);
                    setStoredLanguage(item.id);
                  }}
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
      </header>

      {/* Center Stage (mic placed higher) */}
      <section className="flex flex-1 flex-col justify-start gap-3 px-4 pt-3 pb-3">
        {/* Error Card */}
        {errorMsg && (
          <div
            role="alert"
            className="animate-fade-slide-up rounded-3xl border border-[#F2A93B] border-l-4 border-l-[#F2A93B] bg-white p-5 shadow-sm"
          >
            <p className="text-[19px] font-semibold text-[#14231F]">
              {errorMsg}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-[#F2A93B] px-5 text-[18px] font-bold text-[#14231F] transition-all duration-150 active:scale-[0.97]"
            >
              {copy.retry}
            </button>
          </div>
        )}

        {/* Animated Shimmer Loading State */}
        {isLoading && (
          <div className="animate-fade-slide-up rounded-3xl border border-[#0F5C5A]/15 bg-white p-7 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-9 items-center justify-center gap-1.5">
              <span className="animate-wave-bar-1 h-7 w-1.5 rounded-full bg-[#0F5C5A]" />
              <span className="animate-wave-bar-2 h-7 w-1.5 rounded-full bg-[#0F5C5A]" />
              <span className="animate-wave-bar-3 h-7 w-1.5 rounded-full bg-[#0F5C5A]" />
              <span className="animate-wave-bar-4 h-7 w-1.5 rounded-full bg-[#0F5C5A]" />
              <span className="animate-wave-bar-5 h-7 w-1.5 rounded-full bg-[#0F5C5A]" />
            </div>
            <p className="text-[22px] font-bold text-[#14231F]">
              {copy.checkingTitle}
            </p>
            <p className="mt-1 text-[17px] font-medium text-[#14231F]/70">
              {copy.checkingSub}
            </p>
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#FFF8EC]">
              <div className="animate-shimmer-bar h-full w-1/2 rounded-full bg-[#F2A93B]" />
            </div>
          </div>
        )}

        {/* Verdict / Emergency Card */}
        {result && verdictStyle && !isLoading && (
          <div
            className={`animate-fade-slide-up rounded-3xl ${verdictStyle.cardBorder} ${verdictStyle.accentBorder} ${verdictStyle.cardBg} p-5 shadow-[0_2px_8px_rgba(20,35,31,0.06),0_12px_28px_rgba(20,35,31,0.08)]`}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[13px] font-bold tracking-wide ${verdictStyle.badgeBorder} ${verdictStyle.badgeBg} ${verdictStyle.badgeText}`}
              >
                <span>
                  {copyKey === "hi"
                    ? verdictStyle.titleHi
                    : copyKey === "hinglish"
                    ? verdictStyle.titleHinglish
                    : verdictStyle.titleEn}
                </span>
              </div>

              {isSpeaking && (
                <div
                  aria-label="Speaking aloud"
                  className="flex h-5 items-center gap-1"
                >
                  <span className="animate-wave-bar-1 h-4 w-1 rounded-full bg-[#0F5C5A]" />
                  <span className="animate-wave-bar-2 h-4 w-1 rounded-full bg-[#0F5C5A]" />
                  <span className="animate-wave-bar-3 h-4 w-1 rounded-full bg-[#0F5C5A]" />
                  <span className="animate-wave-bar-4 h-4 w-1 rounded-full bg-[#0F5C5A]" />
                  <span className="animate-wave-bar-5 h-4 w-1 rounded-full bg-[#0F5C5A]" />
                </div>
              )}
            </div>

            <p className="mt-4 text-[22px] font-bold leading-snug text-[#14231F]">
              {result.reason}
            </p>

            <div className="mt-4 rounded-2xl border border-[#0F5C5A]/15 bg-[#FFF8EC] p-4">
              <p className="text-[13px] font-bold uppercase tracking-wide text-[#0F5C5A]">
                {copy.nextStepLabel}
              </p>
              <p className="mt-1 text-[19px] font-semibold text-[#14231F]">
                {result.nextStep}
              </p>
            </div>

            {result.followUpQuestion && (
              <div className="mt-4 rounded-2xl border border-[#0F5C5A]/20 bg-[#0F5C5A]/5 p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-[#0F5C5A]">
                  ({followUpCount}/2)
                </p>
                <p className="mt-1 text-[20px] font-bold text-[#14231F]">
                  {result.followUpQuestion}
                </p>
                <p className="mt-1 text-[16px] text-[#14231F]/75">
                  {copy.answerPrompt}
                </p>
              </div>
            )}

            {/* Emergency Override CTAs */}
            {result.verdict === "emergency" && (
              <div className="mt-5 flex flex-col gap-3">
                <a
                  href="tel:1930"
                  className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-[#B3261E] px-5 text-center text-[21px] font-bold text-white shadow-sm transition-all duration-150 active:scale-[0.97]"
                >
                  <span>{copy.call1930}</span>
                </a>
                <Link
                  href="/emergency"
                  className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-[#B3261E] bg-white px-5 text-center text-[18px] font-bold text-[#B3261E] transition-all duration-150 active:scale-[0.97]"
                >
                  {copy.openEmergency}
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
                className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#0F5C5A] bg-white px-5 text-[18px] font-bold text-[#0F5C5A] transition-all duration-150 active:scale-[0.97]"
              >
                <span>{isSpeaking ? copy.speaking : copy.listenAgain}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#0F5C5A] px-5 text-[18px] font-bold text-[#FFF8EC] transition-all duration-150 active:scale-[0.97]"
              >
                {copy.checkAnother}
              </button>
            </div>
          </div>
        )}

        {/* Elevated Voice Stage Card with 160px Mic */}
        {(!result || result.followUpQuestion !== null) && !isLoading && (
          <div className="animate-fade-slide-up flex flex-col items-center gap-3 rounded-3xl border border-[#0F5C5A]/15 bg-white p-4 shadow-[0_2px_8px_rgba(20,35,31,0.05),0_12px_28px_rgba(20,35,31,0.07)]">
            <div className="flex flex-col items-center pt-1">
              <div className="relative flex items-center justify-center">
                {!isListening && (
                  <span
                    aria-hidden="true"
                    className="animate-mic-breathe pointer-events-none absolute h-[178px] w-[178px] rounded-full bg-[#F2A93B]"
                  />
                )}
                {isListening && (
                  <>
                    <span
                      aria-hidden="true"
                      className="animate-mic-ripple pointer-events-none absolute h-[160px] w-[160px] rounded-full border-2 border-[#B3261E]"
                    />
                    <span
                      aria-hidden="true"
                      className="animate-mic-ripple-delayed pointer-events-none absolute h-[160px] w-[160px] rounded-full border-2 border-[#B3261E]"
                    />
                  </>
                )}

                <button
                  type="button"
                  onClick={handleMicToggle}
                  aria-pressed={isListening}
                  aria-label={isListening ? copy.tapToStop : copy.tapToSpeak}
                  className={`taste-card relative z-10 flex h-[160px] w-[160px] items-center justify-center rounded-full border-4 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d7480] ${
                    isListening
                      ? "border-[#7F1D1D] bg-[#B3261E] text-white"
                      : "border-[#0d7480]/20 bg-[#0d7480] text-white"
                  }`}
                >
                  {isListening ? (
                    <svg
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg
                      width="56"
                      height="56"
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
                  )}
                </button>
              </div>

              {(isListening || isSpeaking) && (
                <div
                  aria-hidden="true"
                  className="mt-4 flex h-7 items-center justify-center gap-1.5"
                >
                  <span
                    className={`animate-wave-bar-1 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B3261E]" : "bg-[#0F5C5A]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-2 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B3261E]" : "bg-[#0F5C5A]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-3 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B3261E]" : "bg-[#0F5C5A]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-4 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B3261E]" : "bg-[#0F5C5A]"
                    }`}
                  />
                  <span
                    className={`animate-wave-bar-5 h-6 w-1.5 rounded-full ${
                      isListening ? "bg-[#B3261E]" : "bg-[#0F5C5A]"
                    }`}
                  />
                </div>
              )}

              <p className="mt-3.5 text-center text-[22px] font-extrabold text-[#14231F]">
                {isListening
                  ? copy.tapToStop
                  : result?.followUpQuestion
                  ? copy.tapToAnswer
                  : copy.tapToSpeak}
              </p>
            </div>

            {transcript && (
              <div className="w-full rounded-2xl border border-[#0F5C5A]/15 bg-[#FFF8EC] p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-[#0F5C5A]">
                  {copy.youSaid}
                </p>
                <p className="mt-1 text-[19px] font-medium text-[#14231F]">
                  {transcript}
                </p>
              </div>
            )}

            {/* Three Example Sentences Below Mic */}
            {!result && !transcript && (
              <div className="w-full rounded-2xl bg-[#FFF8EC] p-3.5">
                <p className="text-[14px] font-bold text-[#0F5C5A]">
                  {copy.examplesHeading}
                </p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {copy.examples.map((ex) => (
                    <li
                      key={ex}
                      className="text-[16px] font-medium leading-snug text-[#14231F]"
                    >
                      {ex}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Upload Screenshot Button */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="sr-only"
              aria-label={copy.uploadScreenshot}
            />
            <button
              type="button"
              onClick={() => {
                unlockSpeechSynthesis();
                fileInputRef.current?.click();
              }}
              className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#0F5C5A] bg-white px-4 text-center text-[18px] font-bold text-[#0F5C5A] transition-all duration-150 active:scale-[0.97]"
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
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span>{copy.uploadScreenshot}</span>
            </button>
          </div>
        )}
      </section>

      {/* Fallback Text Input (sticky bottom-0 + min-w-0 + shrink-0 so it never clips at 360x740) */}
      <footer
        className={`sticky bottom-0 z-10 border-t px-4 py-2.5 ${
          !micSupported || errorMsg
            ? "border-[#F2A93B] bg-[#FFFBEB]"
            : "border-[#06525C]/10 bg-white/95 backdrop-blur-md"
        }`}
      >
        {(!micSupported || errorMsg) && (
          <p className="mb-2 text-[15px] font-semibold text-[#06525C]">
            {copy.fallbackLabel}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockSpeechSynthesis();
            void submitCheck(textInput, imagePreview, imageMimeType);
          }}
          className="flex w-full items-center gap-2"
        >
          <input
            id="check-message-input"
            name="message"
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={copy.typePlaceholder}
            aria-label={copy.typePlaceholder}
            className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-[#1f3038]/20 bg-[#f7f9fa] px-3.5 text-[16px] text-[#1f3038] placeholder:text-[#5d6b72] focus:border-[#0d7480] focus:outline-2 focus:outline-offset-0 focus:outline-[#0d7480]"
          />
          <button
            type="submit"
            disabled={isLoading || (!textInput.trim() && !imagePreview)}
            aria-label={copy.send}
            className="taste-card h-[48px] shrink-0 rounded-2xl bg-[#06525C] px-4 text-[16px] font-semibold text-white disabled:bg-[#EBF0EE] disabled:text-[#4B5E5B]"
          >
            {copy.send}
          </button>
        </form>
      </footer>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import type {
  DrillDebrief,
  DrillHistoryEntry,
  DrillResponse,
  DrillScenarioSummary,
  ScenarioId,
} from "@/lib/drill-types";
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

const LANGUAGE_LABELS: Array<{ id: Language; label: string }> = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
];

const UI_TEXT: Record<
  Language,
  {
    back: string;
    title: string;
    subtitle: string;
    chooseCall: string;
    practiceBanner: string;
    stopPractice: string;
    callerBadge: string;
    youBadge: string;
    replay: string;
    tapToSpeak: string;
    listening: string;
    sendReply: string;
    hangUp: string;
    typePlaceholder: string;
    sendTyped: string;
    hintLabel: string;
    turnLabel: (t: number, total: number) => string;
    debriefTitlePassed: string;
    debriefTitlePartly: string;
    debriefTitleFell: string;
    caughtHeading: string;
    missedHeading: string;
    tipHeading: string;
    realLifeReminder: string;
    practiceAgain: string;
    anotherCall: string;
    micUnavailable: string;
  }
> = {
  hi: {
    back: "वापस",
    title: "नकली कॉल अभ्यास",
    subtitle: "असली कॉल से पहले 'नहीं' बोलने का अभ्यास करें",
    chooseCall: "अभ्यास के लिए एक कॉल चुनें:",
    practiceBanner: "⚠️ यह केवल अभ्यास है — असली कॉल नहीं है।",
    stopPractice: "अभ्यास रोकें",
    callerBadge: "📞 नकली कॉलर",
    youBadge: "आप",
    replay: "🔊 फिर सुनें",
    tapToSpeak: "🎤 बोलकर जवाब दें",
    listening: "सुन रहे हैं... बोलें",
    sendReply: "जवाब भेजें",
    hangUp: "📵 फ़ोन काटें",
    typePlaceholder: "या यहाँ अपना जवाब लिखें...",
    sendTyped: "भेजें",
    hintLabel: "सुझाव:",
    turnLabel: (t, total) => `कदम ${t} / ${total}`,
    debriefTitlePassed: "शाबाश! आप सुरक्षित रहे",
    debriefTitlePartly: "अच्छा प्रयास! एक बात ध्यान रखें",
    debriefTitleFell: "कोई बात नहीं, अभ्यास से ही सीखते हैं",
    caughtHeading: "✅ आपने सही पकड़ा",
    missedHeading: "⚠️ इस संकेत से सावधान रहें",
    tipHeading: "💡 अगली बार क्या करें",
    realLifeReminder:
      "असली जीवन में: फ़ोन काटें, फिर 1930 या अपने बैंक कार्ड के नंबर पर कॉल करें।",
    practiceAgain: "🔄 फिर से अभ्यास करें",
    anotherCall: "दूसरा कॉल चुनें",
    micUnavailable: "माइक उपलब्ध नहीं है। नीचे लिखकर जवाब दें।",
  },
  en: {
    back: "Back",
    title: "Scam Call Practice",
    subtitle: "Practise saying NO to a fake scam caller safely",
    chooseCall: "Pick a practice call:",
    practiceBanner: "⚠️ This is only practice. It is not a real call.",
    stopPractice: "Stop",
    callerBadge: "📞 Fake Caller",
    youBadge: "You",
    replay: "🔊 Replay",
    tapToSpeak: "🎤 Tap & Speak Your Reply",
    listening: "Listening... Speak now",
    sendReply: "Send Reply",
    hangUp: "📵 Hang Up Call",
    typePlaceholder: "Or type your reply here...",
    sendTyped: "Send",
    hintLabel: "Tip:",
    turnLabel: (t, total) => `Step ${t} of ${total}`,
    debriefTitlePassed: "Well Done! You Stayed Safe",
    debriefTitlePartly: "Good Effort! Watch One Trick",
    debriefTitleFell: "Good Practice! Here Is What To Watch",
    caughtHeading: "✅ Warning Signs You Caught",
    missedHeading: "⚠️ Warning Sign To Watch For",
    tipHeading: "💡 What To Do Next Time",
    realLifeReminder:
      "In real life: hang up, then call 1930 or the official number on your bank card.",
    practiceAgain: "🔄 Practice Again",
    anotherCall: "Pick Another Call",
    micUnavailable: "Microphone not available. You can type your reply below.",
  },
  hinglish: {
    back: "Vaapas",
    title: "Scam Call Practice",
    subtitle: "Asli call se pehle 'Nahi' bolne ki practice karein",
    chooseCall: "Practice ke liye ek call chunein:",
    practiceBanner: "⚠️ Yeh sirf practice hai — asli call nahi hai.",
    stopPractice: "Rokein",
    callerBadge: "📞 Nakli Caller",
    youBadge: "Aap",
    replay: "🔊 Dobara Sunein",
    tapToSpeak: "🎤 Bolkar Jawaab Dein",
    listening: "Sun rahe hain... Boliye",
    sendReply: "Jawaab Bhejein",
    hangUp: "📵 Phone Kaatein",
    typePlaceholder: "Ya yahan apna jawaab likhein...",
    sendTyped: "Bhejein",
    hintLabel: "Madad:",
    turnLabel: (t, total) => `Step ${t} / ${total}`,
    debriefTitlePassed: "Shabaash! Aap Surakshit Rahe",
    debriefTitlePartly: "Achhi Koshish! Ek Baat Dhyan Rakhein",
    debriefTitleFell: "Koi Baat Nahi, Practice Se Hi Seekhte Hain",
    caughtHeading: "✅ Aapne Sahi Pakda",
    missedHeading: "⚠️ Is Sanket Se Savdhaan Rahein",
    tipHeading: "💡 Agli Baar Kya Karein",
    realLifeReminder:
      "Asli zindagi mein: phone kaatein, fir 1930 ya apne bank card ke number par call karein.",
    practiceAgain: "🔄 Fir Se Practice Karein",
    anotherCall: "Doosra Call Chunein",
    micUnavailable: "Mic available nahi hai. Neeche likhkar jawaab dein.",
  },
  mr: {
    back: "← मुख्य पान",
    title: "स्कॅम कॉल सराव",
    subtitle: "खऱ्या कॉलपूर्वी 'नाही' म्हणण्याचा सुरक्षित सराव करा",
    chooseCall: "सरावासाठी एक कॉल निवडा:",
    practiceBanner: "हा फक्त सराव आहे — हा खरा कॉल नाही.",
    stopPractice: "थांबवा",
    callerBadge: "नकली कॉलर",
    youBadge: "तुम्ही",
    replay: "पुन्हा ऐका",
    tapToSpeak: "बोलून उत्तर द्या",
    listening: "ऐकत आहे... बोला",
    sendReply: "उत्तर पाठवा",
    hangUp: "कॉल बंद करा",
    typePlaceholder: "किंवा येथे तुमचे उत्तर लिहा...",
    sendTyped: "पाठवा",
    hintLabel: "मदत:",
    turnLabel: (t, total) => `पायरी ${t} / ${total}`,
    debriefTitlePassed: "शाबास! तुम्ही सुरक्षित राहिलात",
    debriefTitlePartly: "चांगला प्रयत्न! एक गोष्ट लक्षात ठेवा",
    debriefTitleFell: "काही हरकत नाही, सरावानेच शिकता येते",
    caughtHeading: "तुम्ही बरोबर ओळखले",
    missedHeading: "या धोक्याच्या चिन्हापासून सावध राहा",
    tipHeading: "पुढच्या वेळी काय करावे",
    realLifeReminder:
      "खऱ्या आयुष्यात: फोन बंद करा, मग 1930 किंवा तुमच्या बँक कार्डवरच्या नंबरवर कॉल करा.",
    practiceAgain: "पुन्हा सराव करा",
    anotherCall: "दुसरा कॉल निवडा",
    micUnavailable: "माइक उपलब्ध नाही. खाली लिहून उत्तर द्या.",
  },
};

export default function DrillPage() {
  const [language, setLanguage] = useState<Language>("hi");
  const [scenarios, setScenarios] = useState<DrillScenarioSummary[]>([]);
  const [activeScenario, setActiveScenario] = useState<ScenarioId | null>(null);
  const [history, setHistory] = useState<DrillHistoryEntry[]>([]);
  const [turn, setTurn] = useState(1);
  const [totalTurns, setTotalTurns] = useState(4);
  const [refuseHint, setRefuseHint] = useState<string | null>(null);
  const [stopNowMsg, setStopNowMsg] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<DrillDebrief | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [typedInput, setTypedInput] = useState("");
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestTranscriptRef = useRef("");
  const ui = UI_TEXT[language];

  useEffect(() => {
    initVoices();
    setLanguage(getStoredLanguage("hi"));
    return () => {
      stopSpeaking();
      recognitionRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/drill?lang=${language}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.scenarios)) {
          setScenarios(data.scenarios);
        }
      })
      .catch(() => {
        // Ignore transient fetch errors
      });
    return () => {
      cancelled = true;
    };
  }, [language]);

  function speak(text: string, lang: Language) {
    speakText(text, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }

  async function startScenario(id: ScenarioId) {
    unlockSpeechSynthesis();
    stopSpeaking();
    recognitionRef.current?.abort();
    setIsListening(false);
    setIsLoading(true);
    setStopNowMsg(null);
    setDebrief(null);
    setTranscript("");
    setTypedInput("");
    setMicError(null);

    try {
      const res = await fetch("/api/drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          start: true,
          scenario: id,
        }),
      });
      const data = (await res.json()) as DrillResponse;
      setActiveScenario(id);
      setTurn(data.turn);
      setTotalTurns(data.totalTurns);
      setRefuseHint(data.refuseHint);
      if (data.callerLine) {
        setHistory([{ role: "caller", text: data.callerLine }]);
        speak(data.callerLine, language);
      } else {
        setHistory([]);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function submitUserReply(replyText: string) {
    const clean = replyText.trim();
    if (!clean || !activeScenario || isLoading) return;

    unlockSpeechSynthesis();
    stopSpeaking();
    recognitionRef.current?.stop();
    setIsListening(false);
    setIsLoading(true);
    setStopNowMsg(null);
    setTranscript("");
    setTypedInput("");
    latestTranscriptRef.current = "";

    const tentativeHistory: DrillHistoryEntry[] = [
      ...history,
      { role: "user", text: clean },
    ];

    try {
      const res = await fetch("/api/drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          scenario: activeScenario,
          history: tentativeHistory,
        }),
      });
      const data = (await res.json()) as DrillResponse;

      if (data.stopNow) {
        // Do NOT store or echo sensitive digits
        setStopNowMsg(data.stopNow);
        speak(data.stopNow, language);
        return;
      }

      if (data.done && data.debrief) {
        setHistory(tentativeHistory);
        setDebrief(data.debrief);
        speak(data.debrief.summary, language);
        return;
      }

      const nextHistory: DrillHistoryEntry[] = data.callerLine
        ? [...tentativeHistory, { role: "caller", text: data.callerLine }]
        : tentativeHistory;

      setHistory(nextHistory);
      setTurn(data.turn);
      setTotalTurns(data.totalTurns);
      setRefuseHint(data.refuseHint);

      if (data.callerLine) {
        speak(data.callerLine, language);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function toggleListening() {
    unlockSpeechSynthesis();
    stopSpeaking();
    setMicError(null);

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      const captured = latestTranscriptRef.current.trim();
      if (captured) {
        void submitUserReply(captured);
      }
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setMicError(ui.micUnavailable);
      return;
    }

    setTranscript("");
    latestTranscriptRef.current = "";

    const rec = createSpeechRecognition(language, {
      onTranscript: (text) => {
        setTranscript(text);
        latestTranscriptRef.current = text;
      },
      onError: (errorCode) => {
        setIsListening(false);
        if (errorCode === "not-allowed" || errorCode === "service-not-allowed") {
          setMicError(
            language === "hi"
              ? "माइक की अनुमति बंद है। ब्राउज़र सेटिंग में माइक चालू करें या नीचे लिखें।"
              : language === "hinglish"
              ? "Mic permission band hai. Browser settings mein mic allow karein ya neeche likhein."
              : "Microphone permission is blocked. Allow mic in browser settings or type below."
          );
        } else if (errorCode === "network") {
          setMicError(
            language === "hi"
              ? "आवाज़ पहचानने के लिए इंटरनेट/Chrome ज़रूरी है। आप नीचे लिख सकते हैं।"
              : language === "hinglish"
              ? "Voice ke liye internet/Chrome zaroori hai. Aap neeche likh sakte hain."
              : "Voice recognition needs an internet connection in Chrome. You can type below."
          );
        } else {
          setMicError(`${ui.micUnavailable} (${errorCode})`);
        }
      },
      onEnd: () => {
        setIsListening(false);
      },
    });

    if (!rec) {
      setMicError(ui.micUnavailable);
      return;
    }

    recognitionRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setMicError(ui.micUnavailable);
    }
  }

  function resetToPicker() {
    stopSpeaking();
    recognitionRef.current?.abort();
    setIsListening(false);
    setActiveScenario(null);
    setHistory([]);
    setDebrief(null);
    setStopNowMsg(null);
    setTranscript("");
    setTypedInput("");
  }

  const lastCallerLine = [...history]
    .reverse()
    .find((h) => h.role === "caller")?.text;

  return (
    <main className="flex flex-1 flex-col overflow-x-hidden bg-[#FFF9F0]">
      {/* Cinematic Deep-Teal Header */}
      <header
        className="sticky top-0 z-10 rounded-b-[24px] px-3 py-3 text-[#FFF9F0] shadow-[0_6px_20px_rgba(9,30,29,0.2)] ring-1 ring-white/10"
        style={{
          background:
            "radial-gradient(120% 120% at 50% 0%, #135E5B 0%, #091E1D 100%)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/"
              onClick={() => stopSpeaking()}
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-white/15 px-2.5 text-[15px] font-bold text-[#FFF9F0] ring-1 ring-white/15 transition-all duration-150 active:scale-[0.97]"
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
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span>{ui.back}</span>
            </Link>
            <Logo className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-[#FFF7E8]/30" />
          </div>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex shrink-0 rounded-full bg-black/30 p-0.5 ring-1 ring-white/15"
          >
            {LANGUAGE_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setLanguage(item.id);
                  setStoredLanguage(item.id);
                }}
                className={`min-h-[32px] rounded-full px-2 text-[12px] font-bold transition-all duration-150 ${
                  language === item.id
                    ? "bg-[#F2A93B] text-[#14231F]"
                    : "text-[#FFF9F0]/85 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col px-4 py-5">

      {/* Screen 1: Scenario Picker */}
      {!activeScenario && (
        <section className="mt-5 flex flex-1 flex-col">
          <h1 className="text-3xl font-extrabold text-slate-950">
            {ui.title}
          </h1>
          <p className="mt-1 text-lg font-medium text-slate-700">
            {ui.subtitle}
          </p>

          <p className="mt-5 text-lg font-bold text-slate-900">
            {ui.chooseCall}
          </p>

          <div className="mt-3 flex flex-col gap-3">
            {scenarios.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={isLoading}
                onClick={() => void startScenario(s.id)}
                className="flex w-full items-center gap-3 rounded-2xl border-2 border-[#0F5C5A]/20 bg-white px-3.5 py-4 text-left shadow-xs transition-all duration-150 active:scale-[0.97] hover:border-[#0F5C5A]"
              >
                <span className="shrink-0 text-3xl" aria-hidden="true">
                  {s.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[19px] font-extrabold leading-snug text-[#14231F]">
                    {s.title}
                  </div>
                  <div className="mt-0.5 text-[15px] font-medium leading-snug text-[#14231F]/75">
                    {s.subtitle}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Screen 2: Active Practice Call */}
      {activeScenario && !debrief && (
        <section className="mt-4 flex flex-1 flex-col justify-between gap-4">
          {/* Always-visible Practice Banner */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-amber-800 bg-amber-100 px-3 py-2.5">
            <span className="text-sm font-extrabold text-amber-950">
              {ui.practiceBanner}
            </span>
            <button
              type="button"
              onClick={resetToPicker}
              className="shrink-0 rounded-xl border-2 border-slate-900 bg-white px-3 py-1.5 text-sm font-bold text-slate-950"
            >
              {ui.stopPractice}
            </button>
          </div>

          <div className="text-center text-sm font-bold uppercase tracking-wide text-slate-600">
            {ui.turnLabel(turn, totalTurns)}
          </div>

          {/* Chat Bubbles */}
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
            {history.map((entry, idx) =>
              entry.role === "caller" ? (
                <div
                  key={idx}
                  className="rounded-3xl border-3 border-dashed border-red-700 bg-red-50 p-4 text-slate-950"
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="rounded-full bg-red-700 px-3 py-0.5 text-xs font-extrabold text-white">
                      {ui.callerBadge}
                    </span>
                    {entry.text === lastCallerLine && (
                      <button
                        type="button"
                        onClick={() => speak(entry.text, language)}
                        className="rounded-xl border border-red-800 bg-white px-2.5 py-1 text-xs font-bold text-red-900"
                      >
                        {isSpeaking ? "🔊 ..." : ui.replay}
                      </button>
                    )}
                  </div>
                  <p className="text-xl font-bold leading-snug">{entry.text}</p>
                </div>
              ) : (
                <div
                  key={idx}
                  className="ml-6 rounded-3xl bg-emerald-700 p-4 text-white"
                >
                  <div className="mb-1 text-xs font-bold uppercase text-emerald-100">
                    {ui.youBadge}
                  </div>
                  <p className="text-lg font-semibold leading-snug">
                    {entry.text}
                  </p>
                </div>
              )
            )}

            {/* App Safety Interruption */}
            {stopNowMsg && (
              <div
                role="alert"
                className="rounded-3xl border-4 border-amber-700 bg-amber-100 p-4 text-slate-950"
              >
                <p className="text-lg font-extrabold leading-snug">
                  ⚠️ {stopNowMsg}
                </p>
              </div>
            )}
          </div>

          {/* Gentle Hint */}
          {refuseHint && (
            <div className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800">
              <span className="font-extrabold">{ui.hintLabel}</span>{" "}
              {refuseHint}
            </div>
          )}

          {/* Voice + Action Controls */}
          <div className="flex flex-col gap-3 border-t-2 border-slate-200 pt-3">
            {transcript && (
              <div className="rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-3 text-base font-bold text-slate-950">
                “{transcript}”
                <button
                  type="button"
                  onClick={() => void submitUserReply(transcript)}
                  className="mt-2 block w-full rounded-xl bg-emerald-700 py-2.5 text-center text-base font-extrabold text-white"
                >
                  {ui.sendReply}
                </button>
              </div>
            )}

            {micError && (
              <p className="text-center text-sm font-bold text-amber-800">
                {micError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={toggleListening}
                className={`flex min-h-[68px] items-center justify-center rounded-2xl border-4 px-3 text-center text-lg font-extrabold shadow-md ${
                  isListening
                    ? "animate-pulse border-red-950 bg-red-600 text-white"
                    : "border-emerald-950 bg-emerald-700 text-white"
                }`}
              >
                {isListening ? ui.listening : ui.tapToSpeak}
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() =>
                  void submitUserReply(
                    language === "hi"
                      ? "मैं फोन काट रहा हूँ।"
                      : "I am hanging up."
                  )
                }
                className="flex min-h-[68px] items-center justify-center rounded-2xl border-4 border-slate-950 bg-slate-800 px-3 text-center text-lg font-extrabold text-white shadow-md"
              >
                {ui.hangUp}
              </button>
            </div>

            {/* Typed Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitUserReply(typedInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={ui.typePlaceholder}
                className="min-h-[50px] min-w-0 flex-1 rounded-2xl border border-[#0F5C5A]/30 bg-white px-4 text-base font-medium text-[#14231F] focus:border-[#0F5C5A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !typedInput.trim()}
                className="min-h-[50px] shrink-0 rounded-2xl bg-[#0F5C5A] px-5 text-base font-extrabold text-[#FFF8EC] disabled:opacity-40"
              >
                {ui.sendTyped}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Screen 3: Friendly Debrief */}
      {activeScenario && debrief && (
        <section className="mt-5 flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <div
              className={`rounded-3xl border-4 p-5 text-center ${
                debrief.result === "passed"
                  ? "border-emerald-800 bg-emerald-50"
                  : debrief.result === "partly"
                  ? "border-amber-700 bg-amber-50"
                  : "border-red-800 bg-red-50"
              }`}
            >
              <div className="text-4xl" aria-label={`${debrief.stars} of 3 stars`}>
                {"⭐".repeat(debrief.stars)}
                {"☆".repeat(3 - debrief.stars)}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-950">
                {debrief.result === "passed"
                  ? ui.debriefTitlePassed
                  : debrief.result === "partly"
                  ? ui.debriefTitlePartly
                  : ui.debriefTitleFell}
              </h1>
              <p className="mt-3 text-lg font-semibold leading-snug text-slate-900">
                {debrief.summary}
              </p>
              <button
                type="button"
                onClick={() => speak(debrief.summary, language)}
                className="mt-3 inline-flex rounded-xl border-2 border-slate-900 bg-white px-4 py-2 text-sm font-bold text-slate-950"
              >
                {ui.replay}
              </button>
            </div>

            {debrief.caught.length > 0 && (
              <div className="rounded-3xl border-2 border-emerald-700 bg-emerald-50 p-4">
                <h2 className="text-lg font-extrabold text-emerald-950">
                  {ui.caughtHeading}
                </h2>
                <ul className="mt-2 flex flex-col gap-2">
                  {debrief.caught.map((flag) => (
                    <li
                      key={flag.id}
                      className="rounded-xl bg-white px-3 py-2 text-base font-bold text-emerald-950"
                    >
                      {flag.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {debrief.missed.length > 0 && (
              <div className="rounded-3xl border-2 border-red-700 bg-red-50 p-4">
                <h2 className="text-lg font-extrabold text-red-950">
                  {ui.missedHeading}
                </h2>
                <ul className="mt-2 flex flex-col gap-2">
                  {debrief.missed.map((flag) => (
                    <li key={flag.id} className="rounded-xl bg-white p-3">
                      <div className="text-base font-extrabold text-red-950">
                        {flag.label}
                      </div>
                      <div className="mt-1 text-sm font-medium text-slate-800">
                        {flag.explanation}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-3xl border-2 border-blue-800 bg-blue-50 p-4">
              <h2 className="text-lg font-extrabold text-blue-950">
                {ui.tipHeading}
              </h2>
              <p className="mt-1 text-base font-bold text-slate-900">
                {debrief.tip}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-700">
                {ui.realLifeReminder}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 pb-4">
            <button
              type="button"
              onClick={() => void startScenario(activeScenario)}
              className="min-h-[64px] w-full rounded-2xl border-4 border-amber-900 bg-amber-400 text-xl font-extrabold text-slate-950"
            >
              {ui.practiceAgain}
            </button>
            <button
              type="button"
              onClick={resetToPicker}
              className="min-h-[58px] w-full rounded-2xl border-2 border-slate-900 bg-slate-100 text-lg font-bold text-slate-950"
            >
              {ui.anotherCall}
            </button>
          </div>
        </section>
      )}
      </div>
    </main>
  );
}

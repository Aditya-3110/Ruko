"use client";

import type { Language } from "./types";

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let audioUnlocked = false;

const LANGUAGE_STORAGE_KEY = "ruko_language";

export function getStoredLanguage(defaultLang: Language = "hi"): Language {
  if (typeof window === "undefined") return defaultLang;
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === "hi" || saved === "en" || saved === "hinglish") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return defaultLang;
}

export function setStoredLanguage(language: Language): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage errors
  }
}

export function getSpeechLocale(language: Language): "hi-IN" | "en-IN" | "mr-IN" {
  if (language === "en") return "en-IN";
  if (language === "mr") return "mr-IN";
  return "hi-IN";
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

export function initVoices(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  refreshVoices();
  if (!voicesListenerAttached) {
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      refreshVoices();
    });
    voicesListenerAttached = true;
  }
}

/**
 * Unlocks mobile browser speechSynthesis on the first user tap by speaking
 * an empty utterance so subsequent async TTS calls work on iOS/Android.
 */
export function unlockSpeechSynthesis(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  initVoices();
  if (audioUnlocked) {
    return;
  }
  try {
    const utterance = new SpeechSynthesisUtterance("");
    utterance.volume = 0;
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
    audioUnlocked = true;
  } catch {
    // Ignore unlock errors on unsupported browsers
  }
}

function selectVoice(
  locale: "hi-IN" | "en-IN" | "mr-IN"
): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (voices.length === 0) return null;

  const lowerLocale = locale.toLowerCase();
  const langPrefix = lowerLocale.split("-")[0];

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === lowerLocale);
  if (exactMatch) return exactMatch;

  const prefixMatch = voices.find((v) =>
    v.lang.toLowerCase().startsWith(langPrefix)
  );
  return prefixMatch ?? null;
}

export function stopSpeaking(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  language: Language,
  options?: { onStart?: () => void; onEnd?: () => void }
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options?.onEnd?.();
    return;
  }

  initVoices();
  window.speechSynthesis.cancel();

  const locale = getSpeechLocale(language);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 0.92;
  utterance.pitch = 1;

  const voice = selectVoice(locale);
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => {
    options?.onStart?.();
  };
  utterance.onend = () => {
    options?.onEnd?.();
  };
  utterance.onerror = () => {
    options?.onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

export function createSpeechRecognition(
  language: Language,
  handlers: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onError: (errorCode: string) => void;
    onEnd: () => void;
  }
): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;

  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Recognition) return null;

  const recognition = new Recognition();
  recognition.lang = getSpeechLocale(language);
  recognition.continuous = false;
  recognition.interimResults = true;

  const originalStart = recognition.start.bind(recognition);
  recognition.start = () => {
    stopSpeaking();
    originalStart();
  };

  recognition.onresult = (event) => {
    const finalChunks: string[] = [];
    const interimChunks: string[] = [];
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const piece = result[0]?.transcript?.trim();
      if (!piece) continue;
      if (result.isFinal) {
        if (finalChunks[finalChunks.length - 1] !== piece) {
          finalChunks.push(piece);
        }
      } else {
        interimChunks.push(piece);
      }
    }
    const finalText = finalChunks.join(" ").trim();
    const interimText = interimChunks.join(" ").trim();
    const combined = [finalText, interimText].filter(Boolean).join(" ").trim();
    if (combined) {
      handlers.onTranscript(combined, Boolean(finalText && !interimText));
    }
  };

  recognition.onerror = (event) => {
    handlers.onError(event.error || "unknown");
  };

  recognition.onend = () => {
    handlers.onEnd();
  };

  return recognition;
}

import type { CheckResponse, Language } from "./types";

// Matches English/Hinglish negation directly governing a risky action (max 1 adverb between negation and verb)
const ENGLISH_NEGATED_ACTION =
  /\b(?:do\s+not|don't|dont|never|not|avoid|refuse|stop|mat|nahi|nahin|kabhi\s+nahi|na)\s+(?:[a-z]+\s+)?(?:share|send|give|tell|enter|type|provide|verify|confirm|read|install|download|open|use|transfer|move|deposit|pay|shift|batao|batayein|bhejo|bhejein|daalo|daalein|de|dein)\b/i;

// Matches Hindi Devanagari negation directly before a risky verb (no \b for Devanagari)
const HINDI_NEGATED_ACTION =
  /(?:^|[\s,।])(?:न|ना|मत|नहीं|कभी\s+नहीं)\s+(?:\S+\s+)?(?:बताएं|बताओ|बताइए|भेजें|भेजो|दें|दीजिए|करें|डालें|खोलें|इंस्टॉल|डाउनलोड|ट्रांसफर|शेयर)/;

const RISKY_ACTION_PATTERNS: RegExp[] = [
  // English / Hinglish credential requests
  /\b(share|send|give|tell|enter|type|provide|verify|confirm|read out|batao|batayein|bhejo|bhejein|daalo|daalein)\b.{0,35}\b(otp|pin|cvv|password|passcode|mpin|upi pin|card number|account number|atm pin)\b/i,
  /\b(otp|pin|cvv|password|mpin|upi pin|card number|account number)\b.{0,25}\b(batao|batayein|bhejo|bhejein|share|send|enter|daalo)\b/i,
  // Devanagari credential requests (no \b)
  /(?:ओटीपी|ओ\.टी\.पी\.|पिन|सीवीवी|पासवर्ड|कार्ड\s*नंबर|खाता\s*नंबर|OTP|PIN|CVV).{0,30}(?:बताएं|बताओ|बताइए|भेजें|भेजो|दें|दीजिए|डालें|शेयर\s*करें)/i,
  /(?:बताएं|बताओ|भेजें|भेजो|डालें|शेयर\s*करें).{0,25}(?:ओटीपी|पिन|सीवीवी|पासवर्ड|कार्ड\s*नंबर|खाता\s*नंबर|OTP|PIN|CVV)/i,
  // Screen-sharing / remote access / APK installs (English, Hinglish, Devanagari)
  /\b(install|download|open|use)\b.{0,35}\b(anydesk|teamviewer|quicksupport|rustdesk|screen[- ]?shar|remote access|apk)\b/i,
  /(?:anydesk|teamviewer|quicksupport|rustdesk|ऐप|एपीके|स्क्रीन\s*शेयर).{0,30}(?:इंस्टॉल|डाउनलोड|खोलें|चलाएं)/i,
  // Money transfer instructions (English, Hinglish, Devanagari)
  /\b(transfer|send|move|deposit|pay|shift)\b.{0,30}\b(money|amount|rupees|rs\.?|inr|funds|paise)\b/i,
  /(?:पैसे|रुपये|रकम).{0,25}(?:ट्रांसफर|भेजें|भेजो|जमा\s*करें)/,
];

function isSubClauseSafe(subClause: string): boolean {
  const trimmed = subClause.trim();
  if (!trimmed) return true;

  const hasRiskyInstruction = RISKY_ACTION_PATTERNS.some((pattern) =>
    pattern.test(trimmed)
  );
  if (!hasRiskyInstruction) {
    return true;
  }

  return (
    ENGLISH_NEGATED_ACTION.test(trimmed) || HINDI_NEGATED_ACTION.test(trimmed)
  );
}

export function isTextSafe(text: string | null | undefined): boolean {
  if (!text) return true;
  // Split on sentence punctuation, commas (when not part of a negated list), and conjunctions.
  // First split on major clause boundaries and conjunctions.
  const majorClauses = text.split(
    /[.;!?।\n]+|\b(?:but|lekin|and|aur)\b|(?:^|\s)(?:पर|लेकिन|और)(?=\s|$)/i
  );

  for (const clause of majorClauses) {
    const trimmed = clause.trim();
    if (!trimmed) continue;

    // If the clause starts with a negated risky verb (e.g. "Never share your OTP, PIN, or send money"),
    // check the whole clause together so comma-separated parallel items stay governed by that negation.
    if (
      ENGLISH_NEGATED_ACTION.test(trimmed) ||
      HINDI_NEGATED_ACTION.test(trimmed)
    ) {
      // Still split on commas if the first comma segment has NO risky keyword
      // (e.g. "Do not worry, share your OTP" -> "Do not worry" is non-risky, so check "share your OTP" alone).
      const commaParts = trimmed.split(",");
      if (commaParts.length > 1) {
        const firstPartHasRisky = RISKY_ACTION_PATTERNS.some((p) =>
          p.test(commaParts[0])
        );
        if (!firstPartHasRisky) {
          if (!commaParts.every(isSubClauseSafe)) {
            return false;
          }
          continue;
        }
      }
      if (!isSubClauseSafe(trimmed)) {
        return false;
      }
      continue;
    }

    // Otherwise split on commas as well and validate each sub-clause
    const subClauses = trimmed.split(",");
    if (!subClauses.every(isSubClauseSafe)) {
      return false;
    }
  }

  return true;
}

function getSafeFallback(language: Language): CheckResponse {
  if (language === "hi") {
    return {
      verdict: "need_help",
      reason: "सुरक्षा के लिए हम इस संदेश को आगे नहीं दिखा रहे हैं।",
      nextStep: "किसी को भी OTP या PIN न दें और 1930 पर कॉल करें।",
      followUpQuestion: null,
      spokenReply:
        "कृपया सावधान रहें। कभी भी किसी को अपना ओटीपी, पिन या बैंक की जानकारी न दें। मदद के लिए 1930 पर कॉल करें या अपने बैंक के आधिकारिक नंबर पर बात करें।",
    };
  }
  if (language === "hinglish") {
    return {
      verdict: "need_help",
      reason: "Safety ke liye hum is message ko block kar rahe hain.",
      nextStep: "Kisi ko bhi OTP ya PIN na dein aur 1930 par call karein.",
      followUpQuestion: null,
      spokenReply:
        "Kripya savdhaan rahein. Kabhi bhi kisi ko apna OTP, PIN ya bank details na dein. Madad ke liye 1930 par call karein ya apne bank ke official number par baat karein.",
    };
  }
  return {
    verdict: "need_help",
    reason: "This response was blocked by our safety filter.",
    nextStep: "Never share your OTP or PIN, and call 1930 for official help.",
    followUpQuestion: null,
    spokenReply:
      "Please stay safe. Never share your OTP, PIN, or bank details with anyone, and never install screen-sharing apps. Call 1930 or your bank's official number for help.",
  };
}

export function filterCheckResponse(
  response: CheckResponse,
  language: Language
): CheckResponse {
  const fieldsToCheck = [
    response.reason,
    response.nextStep,
    response.followUpQuestion,
    response.spokenReply,
  ];

  const allSafe = fieldsToCheck.every((field) => isTextSafe(field));
  if (!allSafe) {
    const fallback = getSafeFallback(language);
    if (response.verdict === "scam" || response.verdict === "emergency") {
      return { ...fallback, verdict: response.verdict };
    }
    return fallback;
  }

  return response;
}

const ROUTINE_BILL_EXCLUSION =
  /\b(?:electricity|water|gas|phone|mobile|wifi|broadband|dth|bijli)\s+bill\b|बिजली\s*(?:का\s*)?बिल/i;

const LOST_MONEY_PATTERNS: RegExp[] = [
  // English completed actions (paid, sent, transferred, lost, shared)
  /\b(?:i|we)\s+(?:have\s+)?(?:already\s+)?(?:paid|sent|transferred|lost|gave|shared)\b.{0,35}\b(?:money|amount|cash|rs\.?|rupees|inr|otp|pin|cvv|password|courier|\d{2,})\b/i,
  /\b(?:i|we)\s+(?:have\s+)?(?:already\s+)?paid\s+(?:a|the|to|for)?\s*(?:fake\s+)?(?:courier|\d[\d,]*)/i,
  /\bmoney\s+(?:is\s+|was\s+)?(?:gone|deducted|debited|lost|stolen)\b/i,
  /\bi\s+got\s+scammed\b/i,
  // Hinglish completed actions (allows recipient/number before verb)
  /\b(?:maine|humne|main)?\s*(?:[a-z]+\s+){0,3}?(?:paise|paisa|otp|pin|amount|payment|\d[\d,]*)\s+(?:bhej\s+diye|bhej\s+diya|transfer\s+kar\s+diye|transfer\s+kar\s+diya|de\s+diye|de\s+diya|kar\s+diye|kar\s+diya|bata\s+diye|bata\s+diya|share\s+kar\s+diya|kat\s+gaye|kat\s+gaya|chale\s+gaye|chala\s+gaya|loot\s+gaye)\b/i,
  // Hindi Devanagari completed actions (no \b; allows recipient/number before verb)
  /(?:मैंने|हमने)?\s*(?:\S+\s+){0,4}?(?:पैसे|रुपये|रकम|पेमेंट|ओटीपी|OTP|पिन|PIN|\d[\d,]*)\s*(?:भेज\s*दिए|भेज\s*दिया|ट्रांसफर\s*कर\s*दिए|ट्रांसफर\s*कर\s*दिया|दे\s*दिए|दे\s*दिया|कर\s*दिए|कर\s*दिया|बता\s*दिए|बता\s*दिया|कट\s*गए|कट\s*गया|चले\s*गए|चला\s*गया)/,
  /मेरे\s*साथ\s*फ्रॉड\s*हो\s*गया/,
];

export function matchesLostMoneyEmergency(text: string): boolean {
  if (!text) return false;
  if (
    ROUTINE_BILL_EXCLUSION.test(text) &&
    !/\b(otp|pin|cvv|scam|fraud)\b/i.test(text)
  ) {
    return false;
  }
  return LOST_MONEY_PATTERNS.some((pattern) => pattern.test(text));
}

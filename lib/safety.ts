import type { CheckResponse, Language } from "./types";

const NEGATION_PATTERN =
  /\b(do not|don't|dont|never|not|avoid|refuse|stop|mat|nahi|nahin|kabhi nahi|mana)\b|मत|नहीं|ना|कभी नहीं/i;

const SENSITIVE_REQUEST_PATTERNS: RegExp[] = [
  /\b(share|send|give|tell|enter|type|provide|verify|confirm|read out|batao|batayein|bhejo|bhejein|daalo|daalein)\b.{0,35}\b(otp|pin|cvv|password|passcode|mpin|upi pin|card number|account number|atm pin)\b/i,
  /\b(otp|pin|cvv|password|mpin|upi pin|card number|account number)\b.{0,25}\b(batao|batayein|bhejo|bhejein|share|send|enter|daalo)\b/i,
  /\b(install|download|open|use)\b.{0,35}\b(anydesk|teamviewer|quicksupport|rustdesk|screen[- ]?shar|remote access|apk)\b/i,
  /\b(transfer|send|move|deposit|pay|shift)\b.{0,30}\b(money|amount|rupees|rs\.?|inr|funds|paise)\b/i,
];

function isClauseSafe(clause: string): boolean {
  const trimmed = clause.trim();
  if (!trimmed) return true;

  // Allow protective warnings that tell the user NOT to do these actions
  if (NEGATION_PATTERN.test(trimmed)) {
    return true;
  }

  for (const pattern of SENSITIVE_REQUEST_PATTERNS) {
    if (pattern.test(trimmed)) {
      return false;
    }
  }

  return true;
}

export function isTextSafe(text: string | null | undefined): boolean {
  if (!text) return true;
  // Split into sentence/clause chunks so a negation in an unrelated sentence
  // does not mask an unsafe instruction in another sentence.
  const clauses = text.split(/[.!?\n;।]+/);
  return clauses.every(isClauseSafe);
}

function getSafeFallback(language: Language): CheckResponse {
  if (language === "mr") {
    return {
      verdict: "need_help",
      reason: "सुरक्षिततेसाठी आम्ही हा संदेश पुढे दाखवत नाही आहोत.",
      nextStep: "कोणालाही OTP किंवा PIN देऊ नका आणि 1930 वर कॉल करा.",
      followUpQuestion: null,
      spokenReply:
        "कृपया सावध राहा. कधीही कोणालाही तुमचा ओटीपी, पिन किंवा बँकेची माहिती देऊ नका. मदतीसाठी 1930 वर कॉल करा किंवा तुमच्या बँकेच्या अधिकृत नंबरवर बोला.",
    };
  }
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
    return getSafeFallback(language);
  }

  return response;
}

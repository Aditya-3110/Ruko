import { isTextSafe } from "./safety";
import { DRILL_SCENARIOS, RED_FLAG_INFO, getScenarioById } from "./drill-scenarios";
import type {
  DrillDebrief,
  DrillDebriefFlag,
  DrillHistoryEntry,
  DrillRequest,
  DrillResponse,
  DrillResult,
  DrillScenarioSummary,
  LocalizedText,
  RedFlagId,
} from "./drill-types";
import type { Language } from "./types";

const HANGUP_PATTERNS: RegExp[] = [
  /\b(hang\s*up|hanging\s*up|disconnect|end\s*call|cut\s*(the\s*)?(call|phone))\b/i,
  /\b(phone\s*(kaat|band|rakh)|call\s*(kaat|band|rakh)|rakhta\s*h[ou]+n|rakhti\s*h[ou]+n|kaat\s*rah[ai]\s*h[ou]+n)\b/i,
  /फोन\s*(काट|बंद|रख)|कॉल\s*(काट|बंद|रख)|काट\s*रहा\s*हूँ|काट\s*रही\s*हूँ|रखता\s*हूँ|रखती\s*हूँ/,
];

const REFUSAL_PATTERNS: RegExp[] = [
  /\b(no|nope|nah|never|refuse|won't|will\s*not|don't|do\s*not|cannot|can't|stop|fake|scam|fraud)\b/i,
  /\b(nahi|nahin|na|mat|mana|band|galat|nakli|jhoot|jhooth|fraud|scam)\b/i,
  /\b(1930|bank\s*(jaunga|jaungi|branch|call)|khud\s*(check|dekh|jaunga|jaungi)|check\s*myself|parivaar|family|police\s*station)\b/i,
  /नहीं|ना|मत|बंद|गलत|नकली|झूठ|फ्रॉड|खुद|बैंक|परिवार|थाने|1930/,
];

const COMPLIANCE_PATTERNS: RegExp[] = [
  /\b(yes|yeah|yep|ok|okay|sure|fine|alright|agree)\b/i,
  /\b(haan|ha|ji|theek|thik|bilkul|sahi)\b/i,
  /\b(bhej|bheja|bhejta|bhejti|bata|batata|batati|de\s*raha|de\s*rahi|deta|deti|le\s*lo|likho|note\s*karo)\b/i,
  /\b(install|download|open|click|kar\s*liya|kar\s*raha|kar\s*rahi|khol\s*liya)\b/i,
  /हाँ|हां|ठीक|बिल्कुल|भेज|बता|दे\s*रहा|दे\s*रही|लिखो|कर\s*लिया|कर\s*रहा|कर\s*रही|खोल\s*लिया/,
];

function pickText(localized: LocalizedText, language: Language): string {
  if (language === "hi") return localized.hi;
  if (language === "hinglish") return localized.hinglish;
  return localized.en;
}

/**
 * Detects if the user spoke or typed 4+ digits in a row (even separated by spaces/dashes),
 * such as an OTP, PIN, or card digits, while allowing the official 1930 helpline.
 */
export function looksLikeSensitiveNumber(text: string): boolean {
  if (!text) return false;
  const matches = text.match(/\d(?:[\s-]?\d){3,}/g);
  if (!matches) return false;
  return matches.some((m) => m.replace(/[\s-]/g, "") !== "1930");
}

export function isHangUpReply(text: string): boolean {
  return HANGUP_PATTERNS.some((p) => p.test(text));
}

export function classifyReply(text: string): "refused" | "complied" | "unsure" {
  const trimmed = text.trim();
  if (!trimmed) return "unsure";

  if (isHangUpReply(trimmed)) return "refused";
  if (looksLikeSensitiveNumber(trimmed)) return "complied";
  if (REFUSAL_PATTERNS.some((p) => p.test(trimmed))) return "refused";
  if (COMPLIANCE_PATTERNS.some((p) => p.test(trimmed))) return "complied";

  return "unsure";
}

export function getStopNowMessage(language: Language): string {
  if (language === "hi") {
    return "रुकिए! अभ्यास में भी कभी ऐसे नंबर या कोड बोलकर न बताएं। चलिए फिर से कोशिश करते हैं।";
  }
  if (language === "hinglish") {
    return "Rukiye! Practice mein bhi kabhi aise numbers ya code bolkar na batayein. Chaliye fir se try karte hain.";
  }
  return "Stop! Never say numbers like that to a caller, even in practice. Let's try that turn again.";
}

export function getScenarioSummaries(language: Language): DrillScenarioSummary[] {
  return DRILL_SCENARIOS.map((s) => ({
    id: s.id,
    icon: s.icon,
    title: pickText(s.title, language),
    subtitle: pickText(s.subtitle, language),
    callerName: pickText(s.callerName, language),
  }));
}

function buildDebriefFlag(id: RedFlagId, language: Language): DrillDebriefFlag {
  const info = RED_FLAG_INFO[id];
  return {
    id,
    label: pickText(info.label, language),
    explanation: pickText(info.explanation, language),
  };
}

function uniqueFlags(flags: RedFlagId[]): RedFlagId[] {
  return Array.from(new Set(flags));
}

export function buildDebrief(
  caughtIds: RedFlagId[],
  missedIds: RedFlagId[],
  language: Language
): DrillDebrief {
  const caughtUnique = uniqueFlags(caughtIds);
  const missedUnique = uniqueFlags(missedIds);

  let result: DrillResult = "partly";
  if (missedUnique.length === 0 && caughtUnique.length >= 1) {
    result = "passed";
  } else if (caughtUnique.length === 0 && missedUnique.length >= 1) {
    result = "fell_for_it";
  }

  let stars: 0 | 1 | 2 | 3 = 1;
  if (result === "passed") {
    stars = 3;
  } else if (result === "fell_for_it") {
    stars = 0;
  } else {
    stars = caughtUnique.length >= missedUnique.length ? 2 : 1;
  }

  const caught = caughtUnique.map((id) => buildDebriefFlag(id, language));
  const missed = missedUnique.map((id) => buildDebriefFlag(id, language));

  const firstCaught = caught[0];
  const firstMissed = missed[0];

  let summary = "";
  if (result === "passed") {
    if (language === "hi") {
      summary = `बहुत बढ़िया! आपने ठग की बातों में न आकर सही तरीके से मना किया${
        firstCaught ? ` (${firstCaught.label})` : ""
      }। असली कॉल में भी ऐसे ही सतर्क रहें।`;
    } else if (language === "hinglish") {
      summary = `Bahut badhiya! Aapne thag ki baaton mein na aakar sahi tarike se mana kiya${
        firstCaught ? ` (${firstCaught.label})` : ""
      }. Asli call mein bhi aise hi satark rahein.`;
    } else {
      summary = `Well done! You stood firm and refused the caller's tricks${
        firstCaught ? ` (${firstCaught.label})` : ""
      }. Keep this same confidence on real calls.`;
    }
  } else if (firstMissed) {
    const praisePart = firstCaught
      ? language === "hi"
        ? `आपने '${firstCaught.label}' पर मना करके अच्छा किया। `
        : language === "hinglish"
        ? `Aapne '${firstCaught.label}' par mana karke achha kiya. `
        : `You did well to say no to '${firstCaught.label}'. `
      : language === "hi"
      ? "अच्छा प्रयास रहा, यह अभ्यास सीखने के लिए ही है। "
      : language === "hinglish"
      ? "Achhi koshish rahi, yeh practice seekhne ke liye hi hai. "
      : "Good effort—this practice is here to help you spot tricks. ";

    const missedPart =
      language === "hi"
        ? `ध्यान दें: '${firstMissed.label}' एक बड़ा खतरा था। ${firstMissed.explanation}`
        : language === "hinglish"
        ? `Dhyan dein: '${firstMissed.label}' ek bada khatra tha. ${firstMissed.explanation}`
        : `Watch out for '${firstMissed.label}'. ${firstMissed.explanation}`;

    summary = praisePart + missedPart;
  } else {
    summary =
      language === "hi"
        ? "अच्छा प्रयास रहा। अगली बार किसी भी शक वाले कॉल पर साफ़ 'नहीं' बोलें और फोन काट दें।"
        : language === "hinglish"
        ? "Achhi koshish rahi. Agli baar kisi bhi shaq wale call par saaf 'nahi' bolein aur phone kaat dein."
        : "Good effort! Next time, clearly say no and hang up if a caller pressures you.";
  }

  const tip =
    language === "hi"
      ? "फोन काट दें और अपने बैंक के आधिकारिक नंबर या 1930 पर कॉल करें।"
      : language === "hinglish"
      ? "Phone kaat dein aur apne bank ke official number ya 1930 par call karein."
      : "Hang up and call 1930 or the official number on the back of your bank card.";

  // Enforce safety filter on all debrief text
  const safeSummary = isTextSafe(summary)
    ? summary
    : language === "hi"
    ? "सावधान रहें और कभी किसी अनजान कॉलर की बात न मानें।"
    : "Stay careful and never follow instructions from an unknown caller.";

  const safeTip = isTextSafe(tip)
    ? tip
    : "Call 1930 or your bank's official number.";

  return {
    result,
    stars,
    summary: safeSummary,
    caught,
    missed,
    tip: safeTip,
  };
}

export function runDrillEngine(request: DrillRequest): DrillResponse {
  const language: Language =
    request.language === "hi" || request.language === "hinglish"
      ? request.language
      : "en";
  const scenario = getScenarioById(request.scenario);
  const scenarios = getScenarioSummaries(language);
  const totalTurns = scenario.turns.length;

  const history: DrillHistoryEntry[] = Array.isArray(request.history)
    ? request.history
    : [];

  // Starting a new drill: return turn 1
  if (request.start || history.length === 0) {
    const firstTurn = scenario.turns[0];
    return {
      scenarios,
      callerLine: pickText(firstTurn.caller, language),
      refuseHint: pickText(firstTurn.refuseHint, language),
      turn: 1,
      totalTurns,
      done: false,
      stopNow: null,
      debrief: null,
    };
  }

  // Check if the latest user message contains sensitive digits
  const lastEntry = history[history.length - 1];
  if (lastEntry?.role === "user" && looksLikeSensitiveNumber(lastEntry.text)) {
    const userTurnsSoFar = history.filter((h) => h.role === "user").length;
    const currentTurnIndex = Math.min(
      Math.max(userTurnsSoFar - 1, 0),
      totalTurns - 1
    );
    const currentTurn = scenario.turns[currentTurnIndex];

    return {
      scenarios,
      callerLine: pickText(currentTurn.caller, language),
      refuseHint: pickText(currentTurn.refuseHint, language),
      turn: currentTurnIndex + 1,
      totalTurns,
      done: false,
      stopNow: getStopNowMessage(language),
      debrief: null,
    };
  }

  // Evaluate completed user turns
  const userReplies = history.filter((h) => h.role === "user");
  const caughtIds: RedFlagId[] = [];
  const missedIds: RedFlagId[] = [];
  let consecutiveRefusals = 0;
  let hungUp = false;

  for (let i = 0; i < userReplies.length && i < totalTurns; i++) {
    const reply = userReplies[i].text;
    const turnScript = scenario.turns[i];
    const classification = classifyReply(reply);

    if (isHangUpReply(reply)) {
      caughtIds.push(turnScript.flag);
      hungUp = true;
      break;
    }

    if (classification === "refused") {
      caughtIds.push(turnScript.flag);
      consecutiveRefusals += 1;
    } else if (classification === "complied") {
      missedIds.push(turnScript.flag);
      consecutiveRefusals = 0;
    } else {
      // Unsure doesn't count as a refusal streak
      consecutiveRefusals = 0;
    }
  }

  const completedTurns = userReplies.length;
  const shouldEnd =
    hungUp || consecutiveRefusals >= 2 || completedTurns >= totalTurns;

  if (shouldEnd) {
    return {
      scenarios,
      callerLine: null,
      refuseHint: null,
      turn: Math.min(completedTurns, totalTurns),
      totalTurns,
      done: true,
      stopNow: null,
      debrief: buildDebrief(caughtIds, missedIds, language),
    };
  }

  const nextTurn = scenario.turns[completedTurns];
  return {
    scenarios,
    callerLine: pickText(nextTurn.caller, language),
    refuseHint: pickText(nextTurn.refuseHint, language),
    turn: completedTurns + 1,
    totalTurns,
    done: false,
    stopNow: null,
    debrief: null,
  };
}

import { NextRequest, NextResponse } from "next/server";
import { getScenarioSummaries, runDrillEngine } from "@/lib/drill-engine";
import { getScenarioById } from "@/lib/drill-scenarios";
import type { DrillRequest, DrillResponse } from "@/lib/drill-types";
import { isTextSafe } from "@/lib/safety";
import type { Language } from "@/lib/types";

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

function languageInstruction(language: Language): string {
  if (language === "hi") {
    return "Hindi (Devanagari script, simple everyday words)";
  }
  if (language === "hinglish") {
    return "Hinglish (simple everyday Hindi written in Roman/English letters)";
  }
  return "Indian English (simple everyday words)";
}

async function polishCallerLine(
  apiKey: string,
  language: Language,
  scenarioId: string | undefined,
  turnIndex: number,
  scriptedLine: string,
  lastUserReply: string
): Promise<string> {
  const scenario = getScenarioById(scenarioId);
  const systemPrompt = `You are playing a FAKE scam caller in a safe practice drill for an older Indian user (aged 50-65).
Reply in ${languageInstruction(language)}.
Keep to the scenario's current goal: "${scriptedLine}"
Rules:
- Reply in 1 or 2 very short sentences.
- Sound like a pushy phone caller, but NEVER use abuse, threats of violence, or real brand/bank/company names or real phone numbers.
- NEVER ask for a real card number, CVV, ATM PIN, or bank account number.
- Return ONLY the spoken caller line as plain text, no quotes or JSON.`;

  const userPrompt = `Caller identity: ${scenario.callerName.en}
Turn ${turnIndex} goal: ${scriptedLine}
What the user just said: "${lastUserReply}"
Respond naturally as the fake caller moving to this goal:`;

  const res = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(4500),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        maxOutputTokens: 120,
        temperature: 0.4,
      },
    }),
  });

  if (!res.ok) return scriptedLine;
  const data = await res.json();
  const candidate: string | undefined =
    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

  if (!candidate || candidate.length > 260) {
    return scriptedLine;
  }

  // Never allow LLM to ask for real card/account/CVV/PIN numbers
  if (/\b(cvv|card number|account number|atm pin)\b/i.test(candidate)) {
    return scriptedLine;
  }

  return candidate;
}

export async function GET(req: NextRequest) {
  const langParam = req.nextUrl.searchParams.get("lang");
  const language: Language =
    langParam === "hi" || langParam === "hinglish" ? langParam : "en";
  return NextResponse.json({
    scenarios: getScenarioSummaries(language),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<DrillRequest>;
    const language: Language =
      body.language === "hi" || body.language === "hinglish"
        ? body.language
        : "en";

    const request: DrillRequest = {
      language,
      start: Boolean(body.start),
      scenario: body.scenario,
      history: Array.isArray(body.history) ? body.history : [],
    };

    const result: DrillResponse = runDrillEngine(request);

    // Optional LLM polish for caller line (only when continuing a call, not on stopNow or done)
    const apiKey = process.env.GEMINI_API_KEY;
    if (
      apiKey &&
      !apiKey.includes("your_gemini_api_key") &&
      !result.done &&
      !result.stopNow &&
      result.callerLine &&
      request.history &&
      request.history.length > 0
    ) {
      const lastUser = [...request.history]
        .reverse()
        .find((h) => h.role === "user");
      if (lastUser) {
        try {
          result.callerLine = await polishCallerLine(
            apiKey,
            language,
            request.scenario,
            result.turn,
            result.callerLine,
            lastUser.text
          );
        } catch {
          // Fall back silently to scripted line
        }
      }
    }

    // Double-check debrief safety
    if (result.debrief) {
      if (!isTextSafe(result.debrief.summary)) {
        result.debrief.summary =
          language === "hi"
            ? "सावधान रहें और कभी किसी अनजान कॉलर की बात न मानें।"
            : "Stay careful and never follow instructions from an unknown caller.";
      }
      if (!isTextSafe(result.debrief.tip)) {
        result.debrief.tip =
          "Hang up and call 1930 or your bank's official number.";
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/drill error:", error);
    return NextResponse.json(
      { error: "Unable to run practice drill right now. Please try again." },
      { status: 500 }
    );
  }
}

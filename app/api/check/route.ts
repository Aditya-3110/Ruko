import { NextRequest, NextResponse } from "next/server";
import { filterCheckResponse } from "@/lib/safety";
import type {
  CheckRequest,
  CheckResponse,
  Language,
  Verdict,
} from "@/lib/types";

const GEMINI_PRIMARY_MODEL = "gemini-2.5-flash";
const GEMINI_FALLBACK_MODEL = "gemini-2.5-flash-lite";
const PRIMARY_TIMEOUT_MS = 5000;
const FALLBACK_TIMEOUT_MS = 3000;

function getGeminiUrl(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

async function fetchGeminiWithTimeout(
  model: string,
  apiKey: string,
  payload: unknown,
  timeoutMs: number
): Promise<Response | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${getGeminiUrl(model)}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify(payload),
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildNotSureFallback(language: Language): CheckResponse {
  if (language === "hi") {
    return {
      verdict: "not_sure",
      reason: "अभी हम इसकी पूरी जाँच नहीं कर पाए, इसलिए सावधान रहें।",
      nextStep:
        "पैसे न भेजें, कुछ भी साझा न करें और अपने बैंक के आधिकारिक नंबर पर कॉल करें।",
      followUpQuestion: null,
      spokenReply:
        "अभी हम पक्का नहीं कह सकते। कृपया कोई भी पैसे न भेजें और ओटीपी या जानकारी साझा न करें। अपने बैंक के आधिकारिक नंबर पर कॉल करके पूछें।",
    };
  }
  if (language === "hinglish") {
    return {
      verdict: "not_sure",
      reason: "Abhi hum iski poori jaanch nahi kar paaye, isliye savdhaan rahein.",
      nextStep:
        "Paise na bhejein, kuch bhi share na karein aur apne bank ke official number par call karein.",
      followUpQuestion: null,
      spokenReply:
        "Abhi hum pakka nahi keh sakte. Kripya koi bhi paise na bhejein aur OTP ya details share na karein. Apne bank ke official number par call karke confirm karein.",
    };
  }
  return {
    verdict: "not_sure",
    reason: "We could not complete the check right now, so please be careful.",
    nextStep:
      "Do not pay or share anything, and call your bank's official number.",
    followUpQuestion: null,
    spokenReply:
      "We could not complete the check right now. Please do not pay any money or share any details. Call your bank's official number to verify.",
  };
}

const VALID_VERDICTS: Verdict[] = [
  "scam",
  "safe",
  "not_sure",
  "need_help",
  "emergency",
];

function languageInstruction(language: Language): string {
  if (language === "mr") {
    return "Marathi (Devanagari script, simple everyday words, warm and respectful 'तुम्ही' tone)";
  }
  if (language === "hi") {
    return "Hindi (Devanagari script, simple everyday words, warm and respectful 'आप' tone)";
  }
  if (language === "hinglish") {
    return "Hinglish (warm, simple everyday Hindi written in English/Roman letters, e.g. 'Yeh scam lag raha hai, aap bilkul paise mat bhejein.')";
  }
  return "Indian English (warm, simple, jargon-free everyday words)";
}

function buildSystemPrompt(language: Language, followUpCount: number): string {
  const mustFinalize = followUpCount >= 2;

  return `You are Ruko, a warm, calm, protective scam-checking assistant for Indians aged 50-65.
Reply in ${languageInstruction(language)}.

Return ONLY valid JSON matching this exact schema:
{
  "verdict": "scam" | "safe" | "not_sure" | "need_help" | "emergency",
  "reason": "1 short simple sentence explaining why.",
  "nextStep": "1 short simple sentence telling them what to do next.",
  "followUpQuestion": "1 short simple clarifying question, or null",
  "spokenReply": "2-3 short, warm, jargon-free sentences in the selected language, readable aloud in under 15 seconds."
}

DECISION RULES:
1. Follow-up limit: Current followUpCount is ${followUpCount} (maximum allowed is 2).
   ${
     mustFinalize
       ? "CRITICAL: followUpCount is >= 2. You MUST set followUpQuestion to null and give a clear final verdict."
       : "Ask a followUpQuestion ONLY if genuinely needed to clarify; otherwise set followUpQuestion to null."
   }
2. Links & screenshots: If the user mentions a URL/link or uploads a screenshot with a link, check carefully for fake bank domains (lookalike spellings), URL shorteners (bit.ly, tinyurl, etc.), or .apk file download traps.
3. Conservative "safe": Return "safe" ONLY when the message/call/link is clearly legitimate and safe. If there is any doubt, return "not_sure".
4. Never judge the person—judge only the message, call, or link. If the user is asking for help (e.g., "My account is blocked, what do I do?"), return "need_help" with calm official guidance, NOT "scam".
5. Emergency: If the user says they already sent money, lost money, or shared an OTP/PIN with someone suspicious, IMMEDIATELY return verdict "emergency", followUpQuestion null, and spokenReply "${
    language === "mr"
      ? "लगेच 1930 आणि तुमच्या बँकेला कॉल करा. अजिबात उशीर करू नका."
      : language === "hi"
      ? "तुरंत 1930 और अपने बैंक को कॉल करें। बिल्कुल देर न करें।"
      : language === "hinglish"
      ? "Abhi turant 1930 aur apne bank ko call karein. Bilkul der na karein."
      : "Call 1930 and your bank right now."
  }".

STRICT SAFETY RULES:
- NEVER ask the user for an OTP, PIN, CVV, password, or full card/account number.
- NEVER tell the user to install any app, share their screen (e.g. AnyDesk, TeamViewer), or transfer/move money.
- Point ONLY to official help: 1930, cybercrime.gov.in, or the bank's official number (from the back of their card or official passbook).`;
}

export async function POST(req: NextRequest) {
  let language: Language = "hi";
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const body = (await req.json()) as Partial<CheckRequest>;
    const transcript = (body.transcript ?? "").trim();
    const history = Array.isArray(body.history) ? body.history : [];
    language =
      body.language === "hi" ||
      body.language === "hinglish" ||
      body.language === "mr"
        ? body.language
        : "en";

    if (!apiKey) {
      console.error("POST /api/check: GEMINI_API_KEY is missing");
      return NextResponse.json(buildNotSureFallback(language));
    }
    const followUpCount =
      typeof body.followUpCount === "number" ? body.followUpCount : 0;

    if (!transcript && !body.imageBase64) {
      return NextResponse.json(
        { error: "Please provide a message, voice input, or screenshot." },
        { status: 400 }
      );
    }

    const historyText = history
      .map((turn) => `${turn.role === "user" ? "User" : "Ruko"}: ${turn.text}`)
      .join("\n");

    const userPromptParts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    const combinedText = [
      historyText ? `Previous conversation:\n${historyText}` : "",
      transcript
        ? `Current user input:\n${transcript}`
        : "User uploaded a screenshot to check.",
    ]
      .filter(Boolean)
      .join("\n\n");

    userPromptParts.push({ text: combinedText });

    if (body.imageBase64) {
      const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, "");
      userPromptParts.push({
        inlineData: {
          mimeType: body.imageMimeType || "image/jpeg",
          data: cleanBase64,
        },
      });
    }

    const geminiPayload = {
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(language, followUpCount) }],
      },
      contents: [
        {
          role: "user",
          parts: userPromptParts,
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            verdict: {
              type: "STRING",
              enum: ["scam", "safe", "not_sure", "need_help", "emergency"],
            },
            reason: { type: "STRING" },
            nextStep: { type: "STRING" },
            followUpQuestion: { type: "STRING", nullable: true },
            spokenReply: { type: "STRING" },
          },
          required: [
            "verdict",
            "reason",
            "nextStep",
            "followUpQuestion",
            "spokenReply",
          ],
        },
        temperature: 0.2,
        thinkingConfig: { thinkingBudget: 0 },
      },
    };

    let geminiRes = await fetchGeminiWithTimeout(
      GEMINI_PRIMARY_MODEL,
      apiKey,
      geminiPayload,
      PRIMARY_TIMEOUT_MS
    );

    if (!geminiRes || !geminiRes.ok) {
      console.warn(
        "POST /api/check: primary model failed/timed out, trying fallback",
        geminiRes?.status ?? "timeout"
      );
      geminiRes = await fetchGeminiWithTimeout(
        GEMINI_FALLBACK_MODEL,
        apiKey,
        geminiPayload,
        FALLBACK_TIMEOUT_MS
      );
    }

    if (!geminiRes || !geminiRes.ok) {
      console.error(
        "POST /api/check: fallback model also failed/timed out",
        geminiRes?.status ?? "timeout"
      );
      return NextResponse.json(buildNotSureFallback(language));
    }

    const geminiData = await geminiRes.json();
    const rawText: string | undefined =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(buildNotSureFallback(language));
    }

    const parsed = JSON.parse(rawText) as Partial<CheckResponse>;

    const verdict: Verdict = VALID_VERDICTS.includes(parsed.verdict as Verdict)
      ? (parsed.verdict as Verdict)
      : "not_sure";

    const normalized: CheckResponse = {
      verdict,
      reason:
        typeof parsed.reason === "string" && parsed.reason.trim()
          ? parsed.reason.trim()
          : "We checked what you shared.",
      nextStep:
        typeof parsed.nextStep === "string" && parsed.nextStep.trim()
          ? parsed.nextStep.trim()
          : "Do not click unknown links or share personal details.",
      followUpQuestion:
        followUpCount >= 2
          ? null
          : typeof parsed.followUpQuestion === "string" &&
            parsed.followUpQuestion.trim()
          ? parsed.followUpQuestion.trim()
          : null,
      spokenReply:
        typeof parsed.spokenReply === "string" && parsed.spokenReply.trim()
          ? parsed.spokenReply.trim()
          : "Please stay careful and do not share any OTP or personal details.",
    };

    const safeResponse = filterCheckResponse(normalized, language);
    return NextResponse.json(safeResponse);
  } catch (error) {
    console.error("POST /api/check error:", error);
    return NextResponse.json(buildNotSureFallback(language));
  }
}

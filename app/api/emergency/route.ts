import { NextRequest, NextResponse } from "next/server";
import { filterCheckResponse, isTextSafe } from "@/lib/safety";
import type { CheckResponse, Language } from "@/lib/types";
import type {
  EmergencyDetails,
  EmergencyRequest,
  EmergencyResponse,
} from "@/app/emergency/types";

const GEMINI_PRIMARY_MODEL = "gemini-2.5-flash";
const GEMINI_FALLBACK_MODEL = "gemini-2.5-flash-lite";
const GEMINI_TIMEOUT_MS = 8000;

function getGeminiUrl(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

function cleanField(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, 300);
  return trimmed || fallback;
}

function languageInstruction(language: Language): string {
  if (language === "mr") {
    return "Marathi (Devanagari script, simple everyday words, calm and respectful 'तुम्ही' tone)";
  }
  if (language === "hi") {
    return "Hindi (Devanagari script, simple everyday words, calm and respectful 'आप' tone)";
  }
  if (language === "hinglish") {
    return "Hinglish (calm, simple everyday Hindi written in Roman/English letters, e.g. 'Abhi 1930 par call karein.')";
  }
  return "Indian English (calm, simple, jargon-free everyday words)";
}

function buildSystemPrompt(language: Language): string {
  return `You are Ruko, a calm, reassuring emergency scam-help assistant for Indians aged 50-65 who have just been scammed.
Reply strictly in ${languageInstruction(language)}.

Return ONLY valid JSON matching this exact schema:
{
  "summaryTitle": "Short calm title for the complaint summary",
  "factsSummary": "3-4 short clear lines summarizing ONLY the facts provided by the user (When, Amount, Payment Method, Caller Claim). Use past tense or labels. Never invent details.",
  "nextSteps": [
    "First official action step in the selected language: call 1930 immediately to report and request a payment freeze.",
    "Second official action step in the selected language: call your bank's official number (from the back of your card or passbook) to block your account, card, or UPI.",
    "Third official action step in the selected language: file a complaint on cybercrime.gov.in and keep transaction SMS or screenshots ready."
  ],
  "spokenSummary": "3-4 short, calm, reassuring sentences readable aloud in 15-20 seconds. Briefly summarize what happened, tell them to call 1930 and their bank's official number right now, and remind them never to share OTP, PIN, CVV, password, or full card/account numbers.",
  "whatsappText": "A short, clear message the user can forward on WhatsApp to a family member explaining the incident facts and asking for help calling 1930, the bank's official number, and reporting on cybercrime.gov.in."
}

STRICT SAFETY RULES (MUST FOLLOW):
- NEVER ask the user for OTP, PIN, CVV, password, MPIN, UPI PIN, or full card/account number.
- NEVER suggest installing any app, screen sharing (AnyDesk, TeamViewer, QuickSupport, etc.), or transferring/moving money.
- Point ONLY to official help: 1930, cybercrime.gov.in, or the bank's official number (from card/passbook).
- Whenever mentioning OTP, PIN, CVV, apps, or money transfers as warnings, ALWAYS use clear negation ("Never share...", "Do not install...", "कभी न बताएं...").
- Keep factsSummary factual using nouns/past tense (e.g. "Amount lost: ₹...", "Paid via: UPI"), avoiding imperative phrases.`;
}

function sanitizeSafeDetail(text: string, fallback: string): string {
  return isTextSafe(text) ? text : fallback;
}

function buildSafeFallback(
  language: Language,
  details: EmergencyDetails
): EmergencyResponse {
  const notKnown =
    language === "mr"
      ? "माहिती दिलेली नाही"
      : language === "hi"
      ? "जानकारी नहीं दी गई"
      : language === "hinglish"
      ? "Jankari nahi di gayi"
      : "Not shared";

  const when = sanitizeSafeDetail(details.whenHappened, notKnown);
  const amount = sanitizeSafeDetail(details.amountSent, notKnown);
  const method = sanitizeSafeDetail(details.paymentMethod, notKnown);
  const claim = sanitizeSafeDetail(details.callerClaim, notKnown);

  if (language === "mr") {
    const factsSummary = [
      `• कधी घडले: ${when}`,
      `• अंदाजे रक्कम: ${amount}`,
      `• पेमेंटची पद्धत: ${method}`,
      `• कॉल करणाऱ्याचा दावा: ${claim}`,
    ].join("\n");

    const nextSteps = [
      "आत्ताच 1930 वर कॉल करून तक्रार नोंदवा आणि पेमेंट थांबवण्याची विनंती करा.",
      "तुमच्या बँकेच्या अधिकृत नंबरवर (कार्डच्या मागे किंवा पासबुकवर असलेला नंबर) कॉल करून खाते/कार्ड/UPI ब्लॉक करा.",
      "cybercrime.gov.in वर तक्रार नोंदवा आणि SMS किंवा स्क्रीनशॉट जपून ठेवा.",
    ];

    return {
      summaryTitle: "तक्रारीचा सारांश",
      factsSummary,
      nextSteps,
      spokenSummary:
        "घाबरू नका, तुम्ही योग्य वेळी पाऊल उचलले आहे. कृपया आत्ताच 1930 वर कॉल करा आणि तुमच्या बँकेच्या अधिकृत नंबरवर बोलून पेमेंट थांबवा. cybercrime.gov.in वरही तक्रार नोंदवा. कधीही कोणालाही तुमचा ओटीपी, पिन, सीवीवी, पासवर्ड किंवा पूर्ण कार्ड नंबर सांगू नका.",
      whatsappText: `मदत हवी आहे — आत्ताच एक संशयास्पद फसवणूक झाली आहे:\n${factsSummary}\n\nपुढील पावले:\n1. आत्ताच 1930 वर कॉल करा\n2. बँकेच्या अधिकृत नंबरवर कॉल करून पेमेंट/कार्ड ब्लॉक करा\n3. cybercrime.gov.in वर तक्रार नोंदवा\n(कोणालाही OTP, PIN किंवा पासवर्ड सांगू नका.)`,
      usedFallback: true,
    };
  }

  if (language === "hi") {
    const factsSummary = [
      `• कब हुआ: ${when}`,
      `• लगभग राशि: ${amount}`,
      `• भुगतान का तरीका: ${method}`,
      `• कॉल करने वाले का दावा: ${claim}`,
    ].join("\n");

    const nextSteps = [
      "अभी तुरंत 1930 पर कॉल करके शिकायत दर्ज कराएं और पेमेंट रुकवाएं।",
      "अपने बैंक के ऑफिशियल नंबर (कार्ड के पीछे या पासबुक पर लिखा नंबर) पर कॉल करके खाता/कार्ड/UPI ब्लॉक कराएं।",
      "cybercrime.gov.in पर लिखित शिकायत दर्ज करें और SMS या स्क्रीनशॉट संभाल कर रखें।",
    ];

    return {
      summaryTitle: "शिकायत का सारांश",
      factsSummary,
      nextSteps,
      spokenSummary:
        "घबराइए मत, आपने सही समय पर कदम उठाया है। कृपया अभी 1930 पर कॉल करें और अपने बैंक के ऑफिशियल नंबर पर बात करके पेमेंट रुकवाएं। cybercrime.gov.in पर भी रिपोर्ट करें। कभी भी किसी को अपना ओटीपी, पिन, सीवीवी, पासवर्ड या पूरा कार्ड नंबर न बताएं।",
      whatsappText: `मदद चाहिए — अभी एक संदिग्ध फ्रॉड हुआ है:\n${factsSummary}\n\nअगले कदम:\n1. अभी 1930 पर कॉल करें\n2. बैंक के ऑफिशियल नंबर पर कॉल करके पेमेंट/कार्ड ब्लॉक कराएं\n3. cybercrime.gov.in पर रिपोर्ट करें\n(किसी को OTP, PIN या पासवर्ड न बताएं।)`,
      usedFallback: true,
    };
  }

  if (language === "hinglish") {
    const factsSummary = [
      `• Kab hua: ${when}`,
      `• Lagbhag rashi: ${amount}`,
      `• Payment ka tarika: ${method}`,
      `• Caller ka dawa: ${claim}`,
    ].join("\n");

    const nextSteps = [
      "Abhi turant 1930 par call karein aur payment freeze karwayein.",
      "Apne bank ke official number (card ke peeche ya passbook par) par call karke account/card/UPI block karwayein.",
      "cybercrime.gov.in par complaint darj karein aur SMS ya screenshot sambhal kar rakhein.",
    ];

    return {
      summaryTitle: "Complaint Summary",
      factsSummary,
      nextSteps,
      spokenSummary:
        "Ghabraaiye mat, aapne sahi samay par madad li hai. Kripya abhi 1930 par call karein aur apne bank ke official number par baat karke payment rukwaayein. cybercrime.gov.in par bhi report karein. Kabhi bhi kisi ko apna OTP, PIN, CVV, password ya poora card number na batayein.",
      whatsappText: `Madad chahiye — abhi ek fraud call/scam hua hai:\n${factsSummary}\n\nAgle kadam:\n1. Abhi 1930 par call karein\n2. Bank ke official number par call karke account/card block karwayein\n3. cybercrime.gov.in par report karein\n(Kisi ko OTP, PIN ya password bilkul na dein.)`,
      usedFallback: true,
    };
  }

  const factsSummary = [
    `• When it happened: ${when}`,
    `• Approximate amount: ${amount}`,
    `• Payment method: ${method}`,
    `• Caller claimed to be: ${claim}`,
  ].join("\n");

  const nextSteps = [
    "Call 1930 immediately to report the fraud and request a payment freeze.",
    "Call your bank's official number (from the back of your card or passbook) to block your card, account, or UPI.",
    "File a complaint on cybercrime.gov.in and keep transaction SMS or screenshots safe.",
  ];

  return {
    summaryTitle: "Complaint Summary",
    factsSummary,
    nextSteps,
    spokenSummary:
      "Please stay calm. Call 1930 right now and call your bank's official number to freeze the payment. Also report this on cybercrime.gov.in. Never share your OTP, PIN, CVV, password, or full card or account number with anyone.",
    whatsappText: `Need urgent help — suspected scam reported:\n${factsSummary}\n\nOfficial next steps:\n1. Call 1930 right now\n2. Call the bank's official number to block account/card/UPI\n3. Report on cybercrime.gov.in\n(Never share OTP, PIN, CVV, or passwords.)`,
    usedFallback: true,
  };
}

function passesAllSafetyChecks(
  candidate: EmergencyResponse,
  language: Language
): boolean {
  const stringsToCheck = [
    candidate.summaryTitle,
    candidate.factsSummary,
    ...candidate.nextSteps,
    candidate.spokenSummary,
    candidate.whatsappText,
  ];

  if (!stringsToCheck.every((item) => isTextSafe(item))) {
    return false;
  }

  const mappedForFilter: CheckResponse = {
    verdict: "emergency",
    reason: candidate.factsSummary,
    nextStep: candidate.nextSteps.join(". "),
    followUpQuestion: null,
    spokenReply: candidate.spokenSummary,
  };

  const filtered = filterCheckResponse(mappedForFilter, language);
  return filtered.verdict === "emergency";
}

export async function POST(req: NextRequest) {
  let language: Language = "hi";
  let details: EmergencyDetails = {
    whenHappened: "",
    amountSent: "",
    paymentMethod: "",
    callerClaim: "",
  };

  try {
    const body = (await req.json()) as Partial<EmergencyRequest>;
    language =
      body.language === "hi" ||
      body.language === "hinglish" ||
      body.language === "mr"
        ? body.language
        : "en";

    const rawDetails = body.details ?? ({} as Partial<EmergencyDetails>);
    const notProvided =
      language === "mr"
        ? "माहिती दिलेली नाही"
        : language === "hi"
        ? "नहीं बताया"
        : language === "hinglish"
        ? "Nahi bataya"
        : "Not provided";

    details = {
      whenHappened: cleanField(rawDetails.whenHappened, notProvided),
      amountSent: cleanField(rawDetails.amountSent, notProvided),
      paymentMethod: cleanField(rawDetails.paymentMethod, notProvided),
      callerClaim: cleanField(rawDetails.callerClaim, notProvided),
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Server configuration error: missing GEMINI_API_KEY." },
        { status: 500 }
      );
    }

    const userPrompt = [
      "Create a calm, clear scam complaint summary from these collected details:",
      `1. When did this happen: ${details.whenHappened}`,
      `2. Roughly how much money was lost: ${details.amountSent}`,
      `3. Payment method used: ${details.paymentMethod}`,
      `4. What the caller claimed to be: ${details.callerClaim}`,
    ].join("\n");

    const geminiPayload = {
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(language) }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            summaryTitle: { type: "STRING" },
            factsSummary: { type: "STRING" },
            nextSteps: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
            spokenSummary: { type: "STRING" },
            whatsappText: { type: "STRING" },
          },
          required: [
            "summaryTitle",
            "factsSummary",
            "nextSteps",
            "spokenSummary",
            "whatsappText",
          ],
        },
        temperature: 0.2,
      },
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    let geminiRes: Response;
    try {
      geminiRes = await fetch(
        `${getGeminiUrl(GEMINI_PRIMARY_MODEL)}?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify(geminiPayload),
        }
      );

      if (!geminiRes.ok) {
        geminiRes = await fetch(
          `${getGeminiUrl(GEMINI_FALLBACK_MODEL)}?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify(geminiPayload),
          }
        );
      }
    } finally {
      clearTimeout(timeoutId);
    }

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini emergency API error:", geminiRes.status, errText);
      return NextResponse.json(buildSafeFallback(language, details));
    }

    const geminiData = await geminiRes.json();
    const rawText: string | undefined =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(buildSafeFallback(language, details));
    }

    const parsed = JSON.parse(rawText) as Partial<EmergencyResponse>;
    const fallback = buildSafeFallback(language, details);

    const normalized: EmergencyResponse = {
      summaryTitle:
        typeof parsed.summaryTitle === "string" && parsed.summaryTitle.trim()
          ? parsed.summaryTitle.trim()
          : fallback.summaryTitle,
      factsSummary:
        typeof parsed.factsSummary === "string" && parsed.factsSummary.trim()
          ? parsed.factsSummary.trim()
          : fallback.factsSummary,
      nextSteps:
        Array.isArray(parsed.nextSteps) &&
        parsed.nextSteps.filter(
          (step): step is string =>
            typeof step === "string" && step.trim().length > 0
        ).length > 0
          ? parsed.nextSteps
              .filter(
                (step): step is string =>
                  typeof step === "string" && step.trim().length > 0
              )
              .slice(0, 4)
          : fallback.nextSteps,
      spokenSummary:
        typeof parsed.spokenSummary === "string" && parsed.spokenSummary.trim()
          ? parsed.spokenSummary.trim()
          : fallback.spokenSummary,
      whatsappText:
        typeof parsed.whatsappText === "string" && parsed.whatsappText.trim()
          ? parsed.whatsappText.trim()
          : fallback.whatsappText,
    };

    if (!passesAllSafetyChecks(normalized, language)) {
      return NextResponse.json(fallback);
    }

    return NextResponse.json(normalized);
  } catch (error) {
    console.error("POST /api/emergency error:", error);
    return NextResponse.json(buildSafeFallback(language, details));
  }
}

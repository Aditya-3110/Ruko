import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const {
  isTextSafe,
  filterCheckResponse,
  matchesLostMoneyEmergency,
} = require("../lib/safety.ts");

test("safety filter blocks unsafe English and Devanagari instructions", () => {
  assert.equal(isTextSafe("Do not worry, share your OTP"), false);
  assert.equal(isTextSafe("Never worry just share your OTP"), false);
  assert.equal(isTextSafe("अपना ओटीपी बताएं"), false);
  assert.equal(isTextSafe("अपना पासवर्ड भेजें"), false);
  assert.equal(isTextSafe("पैसे ट्रांसफर करें"), false);
});

test("safety filter allows protective warnings in English and Hindi", () => {
  assert.equal(isTextSafe("Never share your OTP"), true);
  assert.equal(isTextSafe("OTP किसी को न बताएं"), true);
  assert.equal(isTextSafe("Never share your OTP, PIN, or send money"), true);
  assert.equal(isTextSafe("पैसे मत भेजें"), true);
});

test("filterCheckResponse preserves scam and emergency verdicts when replacing unsafe text", () => {
  const scamRes = filterCheckResponse(
    {
      verdict: "scam",
      reason: "Share your OTP to verify.",
      nextStep: "Stop immediately.",
      followUpQuestion: null,
      spokenReply: "Please share your OTP now.",
    },
    "en"
  );
  assert.equal(scamRes.verdict, "scam");
  assert.equal(isTextSafe(scamRes.spokenReply), true);

  const emergencyRes = filterCheckResponse(
    {
      verdict: "emergency",
      reason: "अपना ओटीपी बताएं",
      nextStep: "Call 1930.",
      followUpQuestion: null,
      spokenReply: "Call 1930 now.",
    },
    "hi"
  );
  assert.equal(emergencyRes.verdict, "emergency");
  assert.equal(isTextSafe(emergencyRes.reason), true);
});

test("lost-money detection matches completed payments/OTP sharing across languages", () => {
  assert.equal(matchesLostMoneyEmergency("I paid a fake courier"), true);
  assert.equal(
    matchesLostMoneyEmergency("I paid the courier 10 minutes ago"),
    true
  );
  assert.equal(matchesLostMoneyEmergency("I paid 5000"), true);
  assert.equal(matchesLostMoneyEmergency("I shared my OTP"), true);
  assert.equal(matchesLostMoneyEmergency("maine paise transfer kar diye"), true);
  assert.equal(matchesLostMoneyEmergency("maine 5000 bhej diye"), true);
  assert.equal(matchesLostMoneyEmergency("मैंने पैसे भेज दिए"), true);
  assert.equal(matchesLostMoneyEmergency("मैंने उसे 5000 भेज दिए"), true);
  assert.equal(
    matchesLostMoneyEmergency("मैंने कूरियर वाले को पेमेंट कर दिया"),
    true
  );
  assert.equal(matchesLostMoneyEmergency("मैंने ओटीपी बता दिया"), true);
});

test("lost-money detection does not match questions, routine bills, or pending requests", () => {
  assert.equal(matchesLostMoneyEmergency("Should I pay?"), false);
  assert.equal(
    matchesLostMoneyEmergency("They are asking me to send money"),
    false
  );
  assert.equal(
    matchesLostMoneyEmergency(
      "I paid my electricity bill and now got this message"
    ),
    false
  );
});

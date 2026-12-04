import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { runDrillEngine, looksLikeSensitiveNumber } = require("/tmp/ruko-test-dist/drill-engine.js");
const { isTextSafe } = require("/tmp/ruko-test-dist/safety.js");

test("refusing every turn passes with 3 stars", () => {
  const res = runDrillEngine({
    language: "en",
    scenario: "fake_kyc",
    history: [
      { role: "caller", text: "turn 1" },
      { role: "user", text: "No, I will visit my bank branch." },
      { role: "caller", text: "turn 2" },
      { role: "user", text: "I will never share any code." },
    ],
  });

  assert.equal(res.done, true);
  assert.ok(res.debrief);
  assert.equal(res.debrief.result, "passed");
  assert.equal(res.debrief.stars, 3);
  assert.equal(res.debrief.missed.length, 0);
  assert.ok(res.debrief.caught.length >= 2);
});

test("complying on secret_code records secret_code in missed and names it in summary", () => {
  const res = runDrillEngine({
    language: "hinglish",
    scenario: "fake_kyc",
    history: [
      { role: "caller", text: "turn 1" },
      { role: "user", text: "Nahi, main khud check karunga." },
      { role: "caller", text: "turn 2" },
      { role: "user", text: "Haan batata hoon" },
      { role: "caller", text: "turn 3" },
      { role: "user", text: "Nahi, app install nahi karunga." },
      { role: "caller", text: "turn 4" },
      { role: "user", text: "Main phone kaat raha hoon." },
    ],
  });

  assert.equal(res.done, true);
  assert.ok(res.debrief);
  assert.equal(res.debrief.result, "partly");
  assert.ok(res.debrief.missed.some((m) => m.id === "secret_code"));
  const missedLabel = res.debrief.missed.find((m) => m.id === "secret_code").label;
  assert.ok(res.debrief.summary.includes(missedLabel));
});

test("4+ spaced digits trigger stopNow without echoing digits", () => {
  assert.equal(looksLikeSensitiveNumber("4 8 2 9 1 3"), true);
  assert.equal(looksLikeSensitiveNumber("I will call 1930"), false);

  const res = runDrillEngine({
    language: "en",
    scenario: "fake_kyc",
    history: [
      { role: "caller", text: "turn 1" },
      { role: "user", text: "4 8 2 9 1 3" },
    ],
  });

  assert.equal(res.done, false);
  assert.ok(res.stopNow);
  assert.equal(res.stopNow.includes("4 8 2 9 1 3"), false);
  assert.equal(res.stopNow.includes("482913"), false);
});

test("all 4 scenarios run through all turns in hi, en, and hinglish safely", () => {
  const scenarios = ["fake_kyc", "courier", "digital_arrest", "electricity"];
  const languages = ["hi", "en", "hinglish"];

  for (const scenario of scenarios) {
    for (const language of languages) {
      const start = runDrillEngine({ language, start: true, scenario });
      assert.equal(start.done, false);
      assert.ok(start.callerLine);
      assert.equal(start.turn, 1);

      // Run 4 compliant turns to reach end of script and inspect debrief
      const history = [{ role: "caller", text: start.callerLine }];
      let current = start;
      for (let i = 0; i < 4; i++) {
        history.push({ role: "user", text: "haan ok" });
        current = runDrillEngine({ language, scenario, history });
        if (!current.done && current.callerLine) {
          history.push({ role: "caller", text: current.callerLine });
        }
      }

      assert.equal(current.done, true);
      assert.ok(current.debrief);
      assert.equal(current.debrief.result, "fell_for_it");
      assert.equal(current.debrief.stars, 0);
      assert.equal(isTextSafe(current.debrief.summary), true);
      assert.equal(isTextSafe(current.debrief.tip), true);
    }
  }
});

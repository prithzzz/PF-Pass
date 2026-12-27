import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCorrectionLetter } from "../../lib/ai/correction-generator";
import { generateExplanations } from "../../lib/ai/explanation-generator";
import {
  MOCK_FLAGS_ALL_GREEN,
  MOCK_FLAGS_MISSING_DATA,
  MOCK_FLAGS_MIXED,
} from "../../lib/ai/mock-flags";
import {
  buildExplanationSystemPrompt,
  buildExplanationUserPrompt,
  sanitizeFlagValues,
} from "../../lib/ai/prompt-templates";
import { isSupportedLanguage } from "../../lib/ai/types";
import { BULBUL_MAX_CHARS, truncateForBulbul } from "../../lib/sarvam/bulbul";

describe("Module C — AI Assistance & Communication", () => {
  it("validates supported Bulbul languages", () => {
    assert.equal(isSupportedLanguage("en-IN"), true);
    assert.equal(isSupportedLanguage("hi-IN"), true);
    assert.equal(isSupportedLanguage("ta-IN"), true);
    assert.equal(isSupportedLanguage("fr-FR"), false);
    assert.equal(isSupportedLanguage(null), false);
  });

  it("masks account and Aadhaar numbers before sending to Sarvam 105B", () => {
    const sanitized = sanitizeFlagValues({
      bankAccount: "123456789012",
      aadhaarNumber: "2345 6789 0123",
      name: "Rahul Kumar",
      missing: null,
    });

    assert.equal(sanitized.bankAccount, "XXXXXXXX9012");
    assert.equal(sanitized.aadhaarNumber, "XXXX-XXXX-0123");
    assert.equal(sanitized.name, "Rahul Kumar");
    assert.equal(sanitized.missing, null);
  });

  it("builds grounded system and user prompts without raw account numbers", () => {
    const systemPrompt = buildExplanationSystemPrompt("hi-IN");
    const userPrompt = buildExplanationUserPrompt(MOCK_FLAGS_MIXED, "hi-IN");

    assert.match(systemPrompt, /Never invent/i);
    assert.match(systemPrompt, /Hindi/i);
    assert.match(userPrompt, /XXXXXXXX9012/);
    assert.doesNotMatch(userPrompt, /123456789012/);
  });

  it("truncates text beyond the Bulbul 2500-character REST limit", () => {
    const shortResult = truncateForBulbul("Hello PF Pass");
    assert.equal(shortResult.truncated, false);
    assert.equal(shortResult.text, "Hello PF Pass");

    const longText = "a".repeat(BULBUL_MAX_CHARS + 200);
    const longResult = truncateForBulbul(longText);
    assert.equal(longResult.truncated, true);
    assert.equal(longResult.text.length, BULBUL_MAX_CHARS);
    assert.ok(longResult.text.endsWith("..."));
  });

  it("generates masked English and Hindi correction letters without inventing rules", () => {
    const enLetter = buildCorrectionLetter({
      flags: MOCK_FLAGS_MIXED,
      language: "en-IN",
    });
    assert.equal(enLetter.issueCount, 5);
    assert.match(enLetter.body, /XXXXXXXX9012/);
    assert.doesNotMatch(enLetter.body, /123456789012/);
    assert.match(enLetter.body, /\[YOUR UAN\]/);

    const hiLetter = buildCorrectionLetter({
      flags: MOCK_FLAGS_MIXED,
      language: "hi-IN",
    });
    assert.equal(hiLetter.issueCount, 5);
    assert.match(hiLetter.body, /EPF\/UAN/);
    assert.match(hiLetter.filename, /-hi-/);
  });

  it("returns 0 actionable issues for all-green flags", () => {
    const letter = buildCorrectionLetter({
      flags: MOCK_FLAGS_ALL_GREEN,
      language: "en-IN",
    });
    assert.equal(letter.issueCount, 0);
  });

  it("falls back safely when Sarvam API key is absent and preserves check/level", async () => {
    const prevKey = process.env.SARVAM_API_KEY;
    delete process.env.SARVAM_API_KEY;

    try {
      const result = await generateExplanations(MOCK_FLAGS_MISSING_DATA, "en-IN");
      assert.equal(result.source, "fallback");
      assert.equal(result.items.length, MOCK_FLAGS_MISSING_DATA.length);
      assert.equal(result.items[0].check, "name");
      assert.equal(result.items[0].level, "amber");
      assert.match(result.items[0].explanation, /not a confirmed mismatch/i);
      assert.match(result.disclaimer, /preliminary/i);
    } finally {
      if (prevKey !== undefined) {
        process.env.SARVAM_API_KEY = prevKey;
      }
    }
  });
});

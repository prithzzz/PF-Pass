import assert from "node:assert/strict";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createJiti } from "jiti";

const projectRoot = process.cwd();
const jiti = createJiti(path.join(projectRoot, "package.json"), {
  alias: {
    "@": path.join(projectRoot, "src"),
  },
});

const { POST: transcribePost } = jiti("./src/app/api/transcribe/route.ts");
const { POST: translatePost } = jiti("./src/app/api/translate/route.ts");
const { POST: voiceAssistPost } = jiti("./src/app/api/voice-assist/route.ts");

const originalApiKey = process.env.SARVAM_API_KEY;
const originalFetch = globalThis.fetch;

function makeAudioRequest(file) {
  const form = new FormData();
  if (file) {
    form.append("file", file);
  }
  return new Request("http://localhost:3000/api/transcribe", {
    method: "POST",
    body: form,
  });
}

function makeJsonRequest(url, body) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  process.env.SARVAM_API_KEY = "test-sarvam-key";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) {
    delete process.env.SARVAM_API_KEY;
  } else {
    process.env.SARVAM_API_KEY = originalApiKey;
  }
});

describe("POST /api/transcribe", () => {
  it("transcribes a valid audio file", async () => {
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return new Response(
        JSON.stringify({
          transcript: "Why is my bank check red?",
          language_code: "en-IN",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const file = new File([new Uint8Array([1, 2, 3])], "question.webm", {
      type: "audio/webm",
    });
    const response = await transcribePost(makeAudioRequest(file));
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(data, {
      transcript: "Why is my bank check red?",
      language: "en-IN",
    });
    assert.equal(fetchCalls, 1);
  });

  it("returns 400 when audio file is missing", async () => {
    const response = await transcribePost(makeAudioRequest());
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, "Please upload an audio file.");
  });

  it("returns 400 for an invalid MIME type", async () => {
    const file = new File(["not-audio"], "notes.txt", { type: "text/plain" });
    const response = await transcribePost(makeAudioRequest(file));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, "Upload a valid audio file under 8 MB.");
  });

  it("returns 400 when audio file exceeds 8 MB", async () => {
    const oversized = new File(
      [new Uint8Array(8 * 1024 * 1024 + 1)],
      "large.webm",
      { type: "audio/webm" },
    );
    const response = await transcribePost(makeAudioRequest(oversized));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, "Upload a valid audio file under 8 MB.");
  });

  it("propagates Sarvam API failure status", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: "Upstream unavailable" }), {
        status: 503,
      });

    const file = new File([new Uint8Array([1, 2])], "q.wav", {
      type: "audio/wav",
    });
    const response = await transcribePost(makeAudioRequest(file));
    const data = await response.json();

    assert.equal(response.status, 503);
    assert.equal(data.error, "Saaras could not transcribe this recording.");
  });

  it("returns 502 on network or timeout failure", async () => {
    globalThis.fetch = async () => {
      throw new Error("Network timeout");
    };

    const file = new File([new Uint8Array([1, 2])], "q.wav", {
      type: "audio/wav",
    });
    const response = await transcribePost(makeAudioRequest(file));
    const data = await response.json();

    assert.equal(response.status, 502);
    assert.equal(data.error, "Audio transcription failed.");
  });

  it("returns 502 when SARVAM_API_KEY is missing", async () => {
    delete process.env.SARVAM_API_KEY;
    const file = new File([new Uint8Array([1, 2])], "q.wav", {
      type: "audio/wav",
    });
    const response = await transcribePost(makeAudioRequest(file));
    const data = await response.json();

    assert.equal(response.status, 502);
    assert.equal(data.error, "Audio transcription failed.");
  });
});

describe("POST /api/translate", () => {
  it("translates text between supported languages", async () => {
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({ translated_text: "नमस्ते" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const response = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "Hello",
        sourceLanguage: "en-IN",
        targetLanguage: "hi-IN",
      }),
    );
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(data, { translatedText: "नमस्ते" });
    assert.equal(fetchCalls, 1);
  });

  it("returns 400 when text is missing or empty", async () => {
    const missingRes = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        sourceLanguage: "en-IN",
        targetLanguage: "hi-IN",
      }),
    );
    assert.equal(missingRes.status, 400);

    const emptyRes = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "   ",
        sourceLanguage: "en-IN",
        targetLanguage: "hi-IN",
      }),
    );
    assert.equal(emptyRes.status, 400);
  });

  it("returns 400 when text exceeds 1000 characters", async () => {
    const response = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "a".repeat(1001),
        sourceLanguage: "en-IN",
        targetLanguage: "hi-IN",
      }),
    );
    assert.equal(response.status, 400);
  });

  it("returns 400 for unsupported source or target language", async () => {
    const badSource = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "Hello",
        sourceLanguage: "fr-FR",
        targetLanguage: "hi-IN",
      }),
    );
    assert.equal(badSource.status, 400);

    const badTarget = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "Hello",
        sourceLanguage: "en-IN",
        targetLanguage: "es-ES",
      }),
    );
    assert.equal(badTarget.status, 400);
  });

  it("returns original text without calling Sarvam when source equals target", async () => {
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return new Response("{}");
    };

    const response = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "Same language text",
        sourceLanguage: "en-IN",
        targetLanguage: "en-IN",
      }),
    );
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(data, { translatedText: "Same language text" });
    assert.equal(fetchCalls, 0);
  });

  it("propagates Sarvam API failure and handles network errors", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: { message: "Rate limited" } }), {
        status: 429,
      });

    const apiFailRes = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "Hello",
        sourceLanguage: "en-IN",
        targetLanguage: "hi-IN",
      }),
    );
    assert.equal(apiFailRes.status, 429);

    globalThis.fetch = async () => {
      throw new Error("Network error");
    };
    const netFailRes = await translatePost(
      makeJsonRequest("http://localhost:3000/api/translate", {
        text: "Hello",
        sourceLanguage: "en-IN",
        targetLanguage: "hi-IN",
      }),
    );
    assert.equal(netFailRes.status, 502);
  });
});

describe("POST /api/voice-assist", () => {
  it("answers a valid question and strips raw sensitive values from the prompt", async () => {
    let capturedBody = "";
    globalThis.fetch = async (_url, init) => {
      capturedBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "Your bank details need review." } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const response = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        question: "Why is my bank check red?",
        flags: [
          {
            check: "bank",
            level: "red",
            values: {
              bank_account: "000012345678",
              uan_account: "000087654321",
            },
            explanation: "Account numbers do not match.",
            fix: "Update bank details.",
          },
        ],
      }),
    );
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(data, { answer: "Your bank details need review." });
    assert.equal(capturedBody.includes("000012345678"), false);
    assert.equal(capturedBody.includes("000087654321"), false);
  });

  it("returns 400 for missing or empty question", async () => {
    const missingQ = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        flags: [{ check: "name", level: "green" }],
      }),
    );
    assert.equal(missingQ.status, 400);

    const emptyQ = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        question: "   ",
        flags: [{ check: "name", level: "green" }],
      }),
    );
    assert.equal(emptyQ.status, 400);
  });

  it("returns 400 for missing or invalid flags", async () => {
    const missingFlags = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        question: "What does this mean?",
      }),
    );
    assert.equal(missingFlags.status, 400);

    const invalidFlags = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        question: "What does this mean?",
        flags: [{ check: "name", level: "purple" }],
      }),
    );
    assert.equal(invalidFlags.status, 400);
  });

  it("returns 502 on Sarvam API or network failure", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: "Server error" }), {
        status: 500,
      });
    const apiFailRes = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        question: "Why?",
        flags: [{ check: "name", level: "red" }],
      }),
    );
    assert.equal(apiFailRes.status, 502);

    globalThis.fetch = async () => {
      throw new Error("Network error");
    };
    const netFailRes = await voiceAssistPost(
      makeJsonRequest("http://localhost:3000/api/voice-assist", {
        question: "Why?",
        flags: [{ check: "name", level: "red" }],
      }),
    );
    assert.equal(netFailRes.status, 502);
  });
});

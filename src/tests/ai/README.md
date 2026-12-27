# Module C QA Checklist (Day 4)

## Automated Unit Tests
Run with `tsx` (resolves `tsconfig.json` `@/*` path aliases and extensionless TypeScript imports):

```bash
npx tsx --test src/tests/ai/module-c.test.ts
```

## Live API Smoke Tests (with `.env.local` configured)
1. **English explanation (`POST /api/explain`)** — send `MOCK_FLAGS_MIXED` with `language: "en-IN"`. Verify `source: "sarvam-105b"`, every check/level matches input, and no invented EPFO form numbers or approval guarantees appear.
2. **Hindi explanation (`POST /api/explain`)** — send `MOCK_FLAGS_MIXED` with `language: "hi-IN"`. Verify natural Hindi output and `spokenSummary` under 600 characters.
3. **Missing / amber safety** — send `MOCK_FLAGS_MISSING_DATA`. Verify amber items are explained as "needs manual review", not confirmed mismatches.
4. **All-green scenario** — send `MOCK_FLAGS_ALL_GREEN`. Verify positive summary and correction letter shows 0 actionable issues.
5. **Voice output (`POST /api/speak`)** — test `en-IN` and `hi-IN` audio playback in `AudioPlayer`; verify play/pause/replay and language switching clears previous audio cleanly.
6. **Error handling** — test invalid language code (`400`), empty text (`400`), and missing `SARVAM_API_KEY` (graceful fallback on `/api/explain`, clean `500` JSON on `/api/speak`).
7. **Privacy check** — confirm account/Aadhaar numbers are masked (`XXXXXXXX9012`, `XXXX-XXXX-0123`) in prompts, explanations, audio text, and downloaded `.txt` correction letters.

# Module C — AI Assistance & Communication (Member 3)

## Sarvam Products Used
- **Sarvam 105B** (`sarvam-105b` via `POST https://api.sarvam.ai/v2/chat/completions`) — grounded explanations and corrective steps.
- **Bulbul** (`bulbul:v3` via `POST https://api.sarvam.ai/text-to-speech`) — multilingual WAV voice playback across 11 Indian languages + Indian English.

*(Across the full PF Pass team app, Member 1 also uses **Document AI**.)*

## API Contracts
### `POST /api/explain`
Request:
```json
{ "flags": [], "language": "en-IN" }
```
Response:
```json
{
  "language": "en-IN",
  "summary": "...",
  "spokenSummary": "...",
  "items": [
    {
      "check": "name",
      "level": "red",
      "title": "Name mismatch",
      "explanation": "...",
      "fixSteps": ["..."]
    }
  ],
  "disclaimer": "...",
  "source": "sarvam-105b"
}
```

### `POST /api/speak`
Request:
```json
{ "text": "...", "language": "hi-IN", "speaker": "shubh", "pace": 1.0 }
```
Response:
```json
{
  "audioBase64": "...",
  "mimeType": "audio/wav",
  "language": "hi-IN",
  "truncated": false
}
```

## Integration into `src/app/results/page.tsx`
```tsx
import { ExplanationPanel } from "@/components/assistance/ExplanationPanel";

// Inside Results page after POST /api/check returns `flags`:
<ExplanationPanel flags={flags} />
```

## Day 5 Demo Script (Member 3 — 60 sec)
1. Show verification flags flowing into `ExplanationPanel`.
2. Highlight English explanation grounded strictly in verified evidence (masked bank account, no invented EPFO rules).
3. Switch language to **Hindi (`hi-IN`)** → show regenerated explanation.
4. Click **Listen to summary** → play **Sarvam Bulbul** voice output.
5. Open **Preview & Download Correction Letter** → show masked placeholder-safe draft and download `.txt`.

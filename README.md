<div align="center">

# PF Pass

### Catch the mismatch before it costs you the claim.

**An AI-powered EPF claim pre-checker that reads your documents, cross-examines them and explains what to fix, in text and in voice.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-pf--pass.vercel.app-000000?style=for-the-badge&logo=vercel)](https://pf-pass.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Sarvam AI](https://img.shields.io/badge/Powered_by-Sarvam_AI-FF6B35)

</div>

---

## The Problem

An EPF claim can be delayed or rejected over a small inconsistency: an extra initial in a name, a different date of birth, an outdated IFSC code. Many people discover these problems only after they try to claim their own savings, and the terminology can be hard to follow, especially for those more comfortable in a regional language.

## The Solution

PF Pass brings that discovery forward. Upload four documents and the application extracts the details, compares them against one another, highlights potential discrepancies with evidence, and guides you on what to do next.

It goes beyond document OCR: **extraction, verification, explanation and voice come together in one workflow.**

## See It in Action

### Home
![PF Pass home page](docs/screenshots/home.png)

### Upload and extract
![Document upload with language selection](docs/screenshots/upload.png)

### AI guidance in your language
![Results summary with explanation language selector](docs/screenshots/results.png)

### Ready-to-edit correction letter
![Masked correction request letter draft](docs/screenshots/letter.png)

## Key Features

| Feature | What it does |
|---|---|
| **Intelligent extraction** | Reads Aadhaar, PAN, bank passbook or cancelled cheque, and UAN profile using Sarvam Document AI, with English and 11 Indian languages as document language options |
| **Cross-document verification** | Compares names, dates of birth, father's names and bank details, and checks for a missing exit date |
| **Explainable results** | Green, amber and red statuses, each backed by the values and source documents |
| **Plain-language guidance** | Sarvam 105B explains each flag and recommends corrective steps |
| **Voice assistance** | Sarvam Bulbul reads explanations aloud, with English and 10 Indian languages to choose from |
| **Correction letters** | Drafts a request with account numbers masked, ready to copy or download |

## How It Works

```mermaid
flowchart LR
    A[Upload documents] --> B[Sarvam Document AI]
    B --> C[Verification engine]
    C --> D[Sarvam 105B]
    D --> E[Sarvam Bulbul]
    C --> F[Results and evidence]
    D --> F
    E --> F
```

### Rules decide, AI explains

Whether two details match is **never left to a language model**. A deterministic TypeScript engine makes that decision, so results are consistent and traceable. AI is used to read the documents and to explain the findings.

## Architecture

| Module | Responsibility |
|---|---|
| **Document Intelligence** | Upload validation, field extraction and normalisation into a shared schema |
| **Verification and Risk Engine** | Rule-based comparison, status classification and evidence |
| **AI Assistance and Communication** | Explanations, language selection, audio and correction letters |

| Endpoint | Purpose |
|---|---|
| `POST /api/extract` | Extract fields from a document |
| `POST /api/check` | Run the verification checks |
| `POST /api/explain` | Generate explanations and next steps |
| `POST /api/speak` | Generate spoken audio |

## Tech Stack

- **Application:** Next.js 16, React 19, TypeScript, Tailwind CSS 4
- **AI:** Sarvam Document AI, Sarvam 105B, Sarvam Bulbul
- **Quality:** Vitest, ESLint
- **Deployment:** Vercel

## Privacy by Design

- Aadhaar numbers are not extracted.
- Bank account numbers are masked in the interface.
- API keys remain on the server.
- There are no user accounts and no database.
- Documents are sent to Sarvam AI for processing.

## Additional Features

1. **Sarvam Saaras – Voice Input:** Allows users to ask questions using uploaded or recorded audio, converting speech into text.

2. **Sarvam Mayura – Multilingual Translation:** Translates explanations between 11 supported Indian languages.

3. **Voice Q&A:** Allows users to ask questions about verification results and receive contextual answers using Sarvam 105B.

4. **Synthetic Sample Presets:** Provides three synthetic scenarios:
   - All Matching
   - Discrepancies
   - Missing / Ambiguous

5. **AI Assistance Preview:** A standalone preview page for explanations, audio playback, correction letters, and Sarvam assistance components.

## Getting Started

**Prerequisites:** Node.js 20.9 or later, npm and a Sarvam AI API key.

```bash
git clone <repository-url>
cd pf-pass
npm install
```

Create a `.env.local` file in the project root:

```env
SARVAM_API_KEY=your_sarvam_api_key
```

Start the development server and open `http://localhost:3000`:

```bash
npm run dev
```

## Team

| Member | Contribution |
|---|---|
| **Sharvanee Naru** | Document Intelligence |
| **Sangadala Yeasaswani** | Verification and Risk Engine |
| **Prithika Soundararajan** | AI Assistance and Communication |

## Disclaimer

PF Pass is a preliminary document-checking assistant. It is not affiliated with EPFO, does not perform official verification and does not guarantee claim approval. Please confirm any correction requirements through official EPFO channels.

---

<div align="center">

**Built for the Sarvam AI Hackathon · Save More Money Track**

[**Try PF Pass →**](https://pf-pass.vercel.app)

</div>

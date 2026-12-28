# PF Pass – AI-Powered EPF Claim Pre-Checker

**Track:** Save More Money  
**Development Period:** December 25–29, 2026  
**Team Size:** 3 Members  
**Tech Stack:** Next.js, TypeScript, Sarvam AI

---

## 1. Project Overview

PF Pass is an AI-powered EPF (Employees' Provident Fund) claim pre-checking assistant that helps users identify potential document discrepancies before submitting their EPF claims.

Many EPF claimants face difficulties due to mismatched personal information, incorrect bank details, missing information or inconsistencies across their documents.

PF Pass simplifies this process by allowing users to upload their EPF-related documents, automatically extract relevant information, detect potential discrepancies and receive easy-to-understand corrective guidance in their preferred language.

The application uses Sarvam AI products for document intelligence, multilingual explanations and voice assistance.

### Core Workflow

1. Upload EPF-related documents.
2. Extract information using Sarvam Document AI.
3. Compare information across documents using a deterministic verification engine.
4. Identify and classify potential discrepancies.
5. Generate explanations and corrective instructions using Sarvam 105B.
6. Provide multilingual voice assistance using Sarvam Bulbul.
7. Help users understand the corrections required before proceeding with their EPF claim.

**Important:** PF Pass is a preliminary document-checking assistant. It does not guarantee EPFO claim approval or rejection and does not replace official EPFO verification.

---

## 2. Problem Statement

EPF claimants may encounter difficulties when information across their Aadhaar, PAN, bank documents and UAN profile is inconsistent.

Identifying these discrepancies manually can be confusing, especially for users who are unfamiliar with EPFO terminology or are more comfortable communicating in regional languages.

Existing processes can make it difficult for users to understand:

- Which information is inconsistent.
- Which documents contain the discrepancy.
- Why the discrepancy might matter.
- What corrective action they should consider.

PF Pass aims to make preliminary document verification simpler, more accessible and easier to understand.

---

## 3. Objectives

- Automate the extraction of relevant information from EPF-related documents.
- Identify potential mismatches across uploaded documents.
- Display verification results with supporting evidence.
- Explain detected issues in simple language.
- Provide multilingual audio explanations.
- Help users understand possible corrective steps.
- Provide an easy-to-use interface for document verification.

---

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js |
| UI Library | React |
| Programming Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js API Routes |
| Document Intelligence | Sarvam Document AI |
| AI Explanations | Sarvam 105B |
| Voice Generation | Sarvam Bulbul |
| Validation Engine | Custom TypeScript logic |
| Deployment | Vercel |
| Version Control | Git and GitHub |

### Sarvam AI Products

**1. Sarvam Document AI**

Used to process uploaded documents and extract relevant information such as names, dates of birth, bank account details and IFSC codes.

**2. Sarvam 105B**

Used to generate simple-language explanations and corrective instructions based on the results returned by the verification engine.

**3. Sarvam Bulbul**

Used to convert explanations into speech in the selected supported language.

**4. Sarvam Saaras**

Used for voice input in Module C – AI Assistance & Communication, converting uploaded or recorded audio into text so users can ask questions by voice instead of typing.

**5. Sarvam Mayura**

Used for multilingual translation in Module C – AI Assistance & Communication, translating explanations between 11 supported Indian languages to make EPF guidance easier to understand.

Official documentation: https://docs.sarvam.ai/

All API integrations must follow the official documentation. Do not assume API endpoints, request formats, model identifiers or response structures.

---

## 5. Documents Supported

| Document | Information Extracted |
|---|---|
| Aadhaar | Name, father's name, date of birth |
| PAN | Name, father's name, date of birth |
| Bank Passbook / Cancelled Cheque | Account holder name, account number, IFSC |
| UAN Profile | Name, father's name, date of birth, bank details, date of joining, date of exit |

Only the information required for preliminary verification should be processed.

Aadhaar numbers and bank account numbers must be masked wherever displayed.

---

## 6. Verification Rules

The verification engine uses deterministic TypeScript logic rather than relying on an LLM to decide whether information matches.

The initial verification scope consists of five checks.

| No. | Check | Condition |
|---|---|---|
| 1 | Name mismatch | Name differs across uploaded documents |
| 2 | Date of Birth mismatch | DOB differs across available documents |
| 3 | Father's Name mismatch | Father's name differs across available documents |
| 4 | Missing Exit Date | Exit date is missing from the UAN profile |
| 5 | Bank details mismatch | IFSC or account number differs from UAN details, or cheque has no printed name |

### Verification Status

- **RED:** Potential discrepancy requiring attention.
- **AMBER:** Information is missing, uncertain or requires manual verification.
- **GREEN:** No discrepancy detected in the available information.

A missing or unreadable field must not automatically be classified as a mismatch.

Name normalization should account for reasonable formatting differences such as spaces, capitalization and common abbreviations.

The system must preserve original extracted values for evidence.

All verification rules should be validated against reliable EPFO guidance before being presented as claim-related risks.

---

## 7. Application Architecture

PF Pass uses a modular Next.js architecture.

The application is divided into three independently developed modules.

### Module A – Document Intelligence

**Owner: Member 1**

Responsibilities:

- Document upload and validation.
- Sarvam Document AI integration.
- Information extraction.
- Field normalization.
- Extraction error handling.
- Extracted information review interface.

Main API:

`POST /api/extract`

Output: Structured document extraction data.

### Module B – Verification & Risk Intelligence

**Owner: Member 2**

Responsibilities:

- Implement deterministic verification rules.
- Compare information across documents.
- Identify potential discrepancies.
- Assign RED, AMBER and GREEN statuses.
- Generate supporting evidence for each discrepancy.
- Build the verification results dashboard.

Main API:

`POST /api/check`

Output: Structured verification results.

### Module C – AI Assistance & Communication

**Owner: Member 3**

Responsibilities:

- Sarvam 105B integration.
- Explanation generation.
- Corrective instruction generation.
- Sarvam Bulbul integration.
- Language selection.
- Audio playback.
- Correction letter generation (if time permits).
- **Saaras – Voice Input:** Allows users to ask questions using uploaded or recorded audio instead of typing, converting speech into text.
- **Mayura – Multilingual Translation:** Translates explanations between 11 supported Indian languages so EPF guidance is easier to understand.
- **Voice Q&A:** Lets users ask questions about their verification results and receive contextual answers through Sarvam 105B, with sensitive raw document values excluded from the information sent to the AI model.

Main APIs:

`POST /api/explain`

`POST /api/speak`

Output: User-friendly explanations and generated audio.

---

## 8. Folder Architecture and File Ownership

The following is the agreed project structure.

**Ownership convention:**
- `[M1]` Member 1 – Document Intelligence
- `[M2]` Member 2 – Verification & Risk Intelligence
- `[M3]` Member 3 – AI Assistance & Communication
- `[SHARED]` Shared integration files

```text
pf-pass/
│
├── public/
│   └── samples/                       # [SHARED]
│       ├── sample-aadhaar.png         # Synthetic documents only
│       ├── sample-pan.png
│       ├── sample-bank.png
│       └── sample-uan.png
│
├── src/
│   │
│   ├── app/
│   │   │
│   │   ├── layout.tsx                 # [SHARED]
│   │   ├── page.tsx                   # [SHARED]
│   │   │
│   │   ├── upload/
│   │   │   └── page.tsx               # [M1]
│   │   │
│   │   ├── results/
│   │   │   └── page.tsx               # [SHARED - integration]
│   │   │
│   │   ├── api/
│   │   │   │
│   │   │   ├── extract/
│   │   │   │   └── route.ts           # [M1]
│   │   │   │
│   │   │   ├── check/
│   │   │   │   └── route.ts           # [M2]
│   │   │   │
│   │   │   ├── explain/
│   │   │   │   └── route.ts           # [M3]
│   │   │   │
│   │   │   └── speak/
│   │   │       └── route.ts           # [M3]
│   │   │
│   │   └── globals.css                # [SHARED - coordinate changes]
│   │
│   ├── components/
│   │   │
│   │   ├── upload/                    # [M1]
│   │   │   ├── DocumentUpload.tsx
│   │   │   ├── DocumentCard.tsx
│   │   │   ├── DocumentPreview.tsx
│   │   │   ├── ExtractedDetails.tsx
│   │   │   └── ExtractionStatus.tsx
│   │   │
│   │   ├── verification/              # [M2]
│   │   │   ├── VerificationDashboard.tsx
│   │   │   ├── VerificationCard.tsx
│   │   │   ├── EvidenceComparison.tsx
│   │   │   ├── RiskSummary.tsx
│   │   │   └── StatusBadge.tsx
│   │   │
│   │   ├── assistance/                 # [M3]
│   │   │   ├── ExplanationPanel.tsx
│   │   │   ├── LanguageSelector.tsx
│   │   │   ├── AudioPlayer.tsx
│   │   │   └── CorrectionLetter.tsx
│   │   │
│   │   └── shared/                     # [SHARED]
│   │       ├── Navbar.tsx
│   │       ├── Footer.tsx
│   │       ├── Loading.tsx
│   │       └── ErrorMessage.tsx
│   │
│   ├── lib/
│   │   │
│   │   ├── extraction/                 # [M1]
│   │   │   ├── sarvam-document.ts
│   │   │   ├── normalize-data.ts
│   │   │   ├── validate-document.ts
│   │   │   └── extraction-utils.ts
│   │   │
│   │   ├── verification/               # [M2]
│   │   │   ├── name-check.ts
│   │   │   ├── dob-check.ts
│   │   │   ├── father-name-check.ts
│   │   │   ├── exit-date-check.ts
│   │   │   ├── bank-check.ts
│   │   │   └── verification-engine.ts
│   │   │
│   │   ├── ai/                         # [M3]
│   │   │   ├── sarvam-105b.ts
│   │   │   ├── explanation-generator.ts
│   │   │   ├── correction-generator.ts
│   │   │   └── prompt-templates.ts
│   │   │
│   │   ├── sarvam/                     # [M3]
│   │   │   └── bulbul.ts
│   │   │
│   │   └── utils/                      # [SHARED]
│   │       ├── masking.ts
│   │       └── response.ts
│   │
│   ├── types/
│   │   └── index.ts                    # [SHARED - agreed contract]
│   │
│   └── tests/
│       │
│       ├── extraction/                 # [M1]
│       ├── verification/               # [M2]
│       ├── ai/                         # [M3]
│       └── integration/                # [SHARED]
│
├── .env.example                        # [SHARED]
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.ts
├── README.md
└── eslint.config.mjs
```

### File Ownership Rules

1. Each member owns the files marked with their module number.
2. Shared files must not be modified without informing the other members.
3. Members should not directly edit another member's API routes.
4. All modules must follow the shared TypeScript interfaces.
5. If a new file is required, the owner should add it under their module's folder.
6. All three members participate in final integration and testing.

The structure can be extended when required, but ownership boundaries must remain clear.

---

## 9. Shared TypeScript Data Contract

All three modules must use the same data structures.

The shared contract is maintained in:

`src/types/index.ts`

```typescript
export type DocumentType =
  | "aadhaar"
  | "pan"
  | "bank"
  | "uan";

export interface ExtractedDocument {
  type: DocumentType;

  name: string | null;
  fatherName: string | null;
  dob: string | null;

  account: string | null;
  ifsc: string | null;

  doj: string | null;
  doe: string | null;

  extractionStatus:
    | "success"
    | "partial"
    | "failed";

  confidence?: number | null;
}

export interface VerificationFlag {
  check: string;

  level: "red" | "amber" | "green";

  values: Record<string, string | null>;

  evidence?: string[];

  explanation?: string;
  fix?: string;
}

export interface ExtractionResponse {
  docs: ExtractedDocument[];
}

export interface VerificationResponse {
  flags: VerificationFlag[];
}

export interface PFPassResponse {
  docs: ExtractedDocument[];
  flags: VerificationFlag[];
}
```

### Data Contract Rules

- Missing information must be represented as `null`.
- Dates should use `YYYY-MM-DD` wherever confidently extracted.
- Every extracted document must retain its document type.
- Original extracted values should be preserved for evidence.
- Extraction confidence and verification status are different concepts.
- The verification engine must not depend on AI-generated explanations.
- AI explanations must be based on actual verification results.

If additional fields are needed, all three members must agree before modifying the shared contract.

---

## 10. API Design

All APIs are implemented using Next.js App Router route handlers.

### 1. Document Extraction

**Endpoint:** `POST /api/extract`

**Owner:** Member 1

**Input:** Multipart form data containing uploaded documents and their document types.

**Processing:**

1. Validate uploaded files.
2. Identify the document category.
3. Send the document to Sarvam Document AI.
4. Process the extraction response.
5. Normalize extracted information.
6. Return structured JSON.

**Expected output:**

```json
{
  "docs": [
    {
      "type": "pan",
      "name": "Rahul Kumar",
      "fatherName": "Ramesh Kumar",
      "dob": "1998-05-12",
      "account": null,
      "ifsc": null,
      "doj": null,
      "doe": null,
      "extractionStatus": "success",
      "confidence": null
    }
  ]
}
```

The actual extraction response from Sarvam must be mapped into this contract.

### 2. Verification

**Endpoint:** `POST /api/check`

**Owner:** Member 2

**Input:** Extracted document JSON.

**Processing:**

1. Receive extracted documents.
2. Run the five deterministic verification checks.
3. Compare relevant values.
4. Identify missing or inconsistent information.
5. Assign appropriate statuses.
6. Return discrepancy details and evidence.

**Expected output:**

```json
{
  "flags": [
    {
      "check": "name",
      "level": "red",
      "values": {
        "aadhaar": "Rahul Kumar",
        "pan": "Rahul Kr."
      },
      "evidence": [
        "Aadhaar",
        "PAN"
      ],
      "explanation": null,
      "fix": null
    }
  ]
}
```

### 3. AI Explanation

**Endpoint:** `POST /api/explain`

**Owner:** Member 3

**Input:**

- Verification flags.
- Relevant extracted values.
- Selected language.

**Processing:**

1. Receive verified discrepancy information.
2. Prepare a structured prompt.
3. Send the request to Sarvam 105B.
4. Generate a simple explanation.
5. Return corrective guidance.

The LLM must not invent missing information or present unverified EPFO requirements as official rules.

### 4. Voice Generation

**Endpoint:** `POST /api/speak`

**Owner:** Member 3

**Input:**

- Explanation text.
- Selected supported language.

**Processing:**

1. Receive explanation text.
2. Send it to Sarvam Bulbul.
3. Receive generated audio.
4. Return audio in a format supported by the frontend.

### API Rules

- All Sarvam API calls must happen server-side.
- API keys must never be exposed to the browser.
- Validate all incoming requests.
- Handle API errors gracefully.
- Do not log sensitive document information.
- Follow actual Sarvam documentation for request and response formats.

---

## 11. End-to-End Application Workflow

The complete application follows this sequence:

```text
USER
  |
  v
UPLOAD DOCUMENTS
  |
  v
POST /api/extract
  |
  v
SARVAM DOCUMENT AI
  |
  v
EXTRACT AND NORMALIZE DATA
  |
  v
DISPLAY EXTRACTED INFORMATION
  |
  v
POST /api/check
  |
  v
VERIFICATION ENGINE
  |
  v
GENERATE MISMATCH REPORT
  |
  v
POST /api/explain
  |
  v
SARVAM 105B
  |
  v
GENERATE CORRECTIVE GUIDANCE
  |
  v
POST /api/speak
  |
  v
SARVAM BULBUL
  |
  v
AUDIO PLAYBACK
  |
  v
FINAL RESULTS DASHBOARD
```

The frontend coordinates all API requests.

Each module must also be independently testable using mock responses before integration.

---

## 12. Frontend Pages

### Landing Page

- PF Pass introduction.
- Description of the service.
- How it works.
- Start verification button.

### Document Upload Page

- Upload Aadhaar.
- Upload PAN.
- Upload bank passbook or cancelled cheque.
- Upload UAN profile.
- Show upload status.
- Preview uploaded documents.
- Start verification.

### Results Dashboard

- Overall verification summary.
- RED, AMBER and GREEN status indicators.
- Extracted information.
- Side-by-side comparison.
- Detected discrepancies.
- Supporting document evidence.

### AI Assistance Section

- Explanation of each discrepancy.
- Recommended corrective actions.
- Language selector.
- Audio playback.
- Correction letter preview/download, if implemented.

### Sample Demo

A Try Sample button should load synthetic sample documents and demonstrate the complete workflow without requiring users to upload their own files.

**Synthetic Sample Presets**

The Results Dashboard also provides three synthetic sample presets so users can explore the verification workflow using synthetic data without uploading actual documents:

- **All Matching**
- **Discrepancies**
- **Missing / Ambiguous**

### AI Assistance Preview

A standalone preview page for testing Module C features, including explanations, audio playback, correction letters, and Sarvam assistance components.

---

## 13. Development Strategy

The team follows parallel module-based development.

| Member | Module | Primary Ownership |
|---|---|---|
| Member 1 | Document Intelligence | Upload, extraction and normalization |
| Member 2 | Verification & Risk Intelligence | Comparison, rules and discrepancy dashboard |
| Member 3 | AI Assistance & Communication | 105B, Bulbul and explanations |

All three members contribute to:

- Backend development.
- Frontend development.
- Testing.
- Git commits.
- Integration.
- Documentation.
- Final demonstration.

### Parallel Development

Members can independently develop their modules using mock JSON responses.

For example:

- Member 2 uses mock extracted documents until Member 1's API is ready.
- Member 3 uses mock verification flags until Member 2's API is ready.
- Member 1 tests extraction independently without waiting for other modules.

The shared data contract ensures that independently developed modules can be integrated without changing their fundamental structure.

---

## 14. Five-Day Development Roadmap

### December 25 – Foundation

**Member 1**
- Set up document extraction module.
- Read Sarvam Document AI documentation.
- Test document processing.
- Establish extraction schema.

**Member 2**
- Define five verification rules.
- Implement initial verification engine.
- Create mock test data.

**Member 3**
- Test Sarvam 105B.
- Test Sarvam Bulbul.
- Define explanation response format.

**Shared**
- Set up GitHub repository.
- Agree on folder architecture.
- Finalize shared TypeScript interfaces.

### December 26 – Core Development

**Member 1**
- Implement `/api/extract`.
- Implement document normalization.
- Connect upload interface.

**Member 2**
- Implement `/api/check`.
- Complete mismatch detection logic.
- Build verification results UI.

**Member 3**
- Implement `/api/explain`.
- Integrate Sarvam 105B.
- Build explanation interface.

### December 27 – End-to-End Integration

**Member 1**
- Complete extraction and error handling.
- Verify structured responses.

**Member 2**
- Complete all verification rules.
- Display evidence and risk classifications.

**Member 3**
- Complete Bulbul integration.
- Implement audio playback.

**Shared**
- Connect all modules.
- Run the first complete end-to-end workflow.

### December 28 – Testing and Improvement

**Member 1**
- Test extraction accuracy.
- Handle unreadable documents.
- Fix extraction errors.

**Member 2**
- Test all mismatch conditions.
- Verify false-positive scenarios.
- Improve comparison logic.

**Member 3**
- Complete multilingual assistance.
- Implement correction letter generation if feasible.

**Shared**
- Integration testing.
- Deploy application.
- Test the sample demo.

### December 29 – Finalization

**Member 1**
- Final extraction testing.
- Document module implementation.

**Member 2**
- Final verification testing.
- Validate results and evidence.

**Member 3**
- Final AI and voice testing.
- Prepare demo script.

**Shared**
- UI polishing.
- README updates.
- Final deployment verification.
- Demo video.
- Social update.
- Final submission preparation.

---

## 15. Git and GitHub Workflow

The project uses feature branches.

```text
main
│
├── feature/document-intelligence
│
├── feature/verification-engine
│
└── feature/ai-assistance
```

### Branch Ownership

| Branch | Owner |
|---|---|
| feature/document-intelligence | Member 1 |
| feature/verification-engine | Member 2 |
| feature/ai-assistance | Member 3 |
| main | Shared |

### Git Rules

1. Each member works on their own feature branch.
2. Commit changes regularly.
3. Push code daily.
4. Avoid directly pushing unfinished code to main.
5. Create pull requests for integration.
6. Test before merging.
7. Inform other members before modifying shared files.
8. Keep the main branch deployable.

### Suggested Commit Convention

```text
feat: add document upload
feat: integrate Sarvam Document AI
feat: implement mismatch detection
feat: add Sarvam 105B explanations
feat: integrate Bulbul voice output
fix: handle extraction errors
test: add verification test cases
docs: update project README
```

---

## 16. Testing Strategy

Each module must be tested independently and as part of the complete workflow.

### Document Intelligence Testing

- Valid Aadhaar, PAN, bank and UAN documents.
- Missing fields.
- Blurry documents.
- Unsupported file types.
- Failed API requests.
- Incorrectly extracted information.

### Verification Testing

- Matching names.
- Mismatching names.
- Different date-of-birth values.
- Different father's names.
- Missing exit dates.
- Matching bank information.
- Mismatching account numbers.
- Mismatching IFSC codes.
- Unreadable or incomplete information.

### AI Assistance Testing

- Correct explanations.
- Simple-language responses.
- Hindi and English support.
- Unsupported or missing information.
- Voice generation failures.
- Corrective instructions that do not invent official rules.

### Integration Testing

- Complete document upload.
- Successful extraction.
- Correct verification.
- Explanation generation.
- Audio generation.
- Sample workflow.

---

## 17. Security and Privacy

PF Pass processes sensitive identity and financial information.

The following rules must be followed:

- Use synthetic documents for development and demonstrations.
- Do not store uploaded identity documents.
- Do not log document contents.
- Mask Aadhaar numbers and bank account numbers.
- Keep API keys in server-side environment variables.
- Validate file types and file sizes.
- Avoid sending unnecessary personal information to AI models.
- Do not expose sensitive information in error messages.
- Process documents temporarily and discard them after processing.
- Do not claim official EPFO verification or guaranteed claim approval.

No login system, persistent database or EPFO portal integration is included in the MVP.

---

## 18. Environment Variables

Create a `.env.local` file in the project root.

Example `.env.example`:

```env
SARVAM_API_KEY=your_sarvam_api_key
```

Add any additional configuration required by the documented Sarvam APIs.

Important:

- Never commit `.env.local`.
- Never expose API keys through `NEXT_PUBLIC_` variables.
- Never hardcode API keys in source files.
- Use Vercel environment variables for deployment.

---

## 19. Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- GitHub account
- Sarvam AI API credentials

### Clone the Repository

```bash
git clone <repository-url>
cd pf-pass
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create `.env.local` and add the required Sarvam API key.

### Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm run start
```

---

## 20. Deployment

The application will be deployed using Vercel.

Deployment requirements:

- Connect the GitHub repository to Vercel.
- Configure environment variables.
- Verify production build.
- Test all API routes.
- Test the complete upload-to-results workflow.
- Ensure API keys remain server-side.
- Verify the Try Sample feature.

The deployed link should be included in the final submission.

---

## 21. MVP Scope

### Must Have

- Document upload.
- Sarvam Document AI integration.
- Structured information extraction.
- Five deterministic verification checks.
- RED, AMBER and GREEN statuses.
- Evidence-based discrepancy report.
- Sarvam 105B explanations.
- Sarvam Bulbul voice output.
- Complete end-to-end workflow.
- Try Sample feature.

### Secondary Features

- Correction letter generation.
- Additional supported languages.
- More detailed corrective instructions.
- Additional document verification rules.

### Explicitly Out of Scope

- User authentication.
- Database integration.
- EPFO portal integration.
- Direct EPF claim submission.
- Automatic correction of official records.
- Guaranteed claim approval prediction.

The MVP should prioritize a reliable working workflow over unnecessary features.

---

## 22. Team Responsibilities

| Responsibility | Member 1 | Member 2 | Member 3 |
|---|---|---|---|
| Document upload | Primary | - | - |
| Document AI | Primary | - | - |
| Data extraction | Primary | - | - |
| Data normalization | Primary | - | - |
| Verification rules | - | Primary | - |
| Mismatch detection | - | Primary | - |
| Verification dashboard | - | Primary | - |
| Sarvam 105B | - | - | Primary |
| Explanation generation | - | - | Primary |
| Sarvam Bulbul | - | - | Primary |
| Audio interface | - | - | Primary |
| Module testing | Primary | Primary | Primary |
| Integration | Shared | Shared | Shared |
| Deployment | Shared | Shared | Shared |
| Final demo | Shared | Shared | Shared |

Each member is responsible for the technical completion and testing of their assigned module.

---

## 23. Expected Final Outcome

The final application should allow a user to:

1. Open PF Pass.
2. Upload Aadhaar, PAN, bank and UAN documents.
3. Have relevant information extracted automatically.
4. View extracted information.
5. Receive a structured report highlighting potential discrepancies.
6. Understand why each discrepancy was flagged.
7. Read corrective instructions in their preferred language.
8. Listen to the explanation using voice assistance.
9. Access correction letter assistance if implemented.

The final product should demonstrate the practical use of Sarvam AI in solving a real-world financial accessibility problem.

---

## 24. Project Success Criteria

PF Pass will be considered successfully implemented when:

- All four document categories can be processed.
- Extracted data follows the shared schema.
- The five verification checks work correctly on supported inputs.
- Missing and uncertain information is handled safely.
- Explanations are generated using Sarvam 105B.
- Voice output works using Sarvam Bulbul.
- The modules are successfully integrated.
- The Try Sample workflow works.
- The application is deployed and accessible.
- The final demonstration uses synthetic documents.

---

## 25. Acknowledgement

Built as part of the Sarvam AI Hackathon – Save More Money track.

**Project:** PF Pass  
**Category:** AI-powered Financial Document Intelligence  
**Core Technologies:** Next.js, TypeScript and Sarvam AI.

**Built with the goal of making EPF document verification simpler, more understandable and more accessible.**

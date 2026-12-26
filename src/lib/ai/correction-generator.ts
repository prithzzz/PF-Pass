import type { VerificationFlag } from "@/types";
import { sanitizeFlagValues } from "./prompt-templates";
import type { FlagExplanation, SupportedLanguage } from "./types";

export interface CorrectionLetterInput {
  flags: VerificationFlag[];
  items?: FlagExplanation[];
  language?: SupportedLanguage;
  applicantName?: string;
  uanMasked?: string;
  employerName?: string;
  date?: string;
}

export interface CorrectionLetterDraft {
  subject: string;
  body: string;
  filename: string;
  issueCount: number;
}

function formatDate(input?: string): string {
  if (input && input.trim()) {
    return input.trim();
  }
  return new Date().toISOString().slice(0, 10);
}

function formatIssueValues(values: Record<string, string | null>): string {
  const masked = sanitizeFlagValues(values);
  return Object.entries(masked)
    .map(([source, value]) => `  - ${source}: ${value ?? "[Not found]"}`)
    .join("\n");
}

function buildIssueSection(
  flag: VerificationFlag,
  item: FlagExplanation | undefined,
  index: number,
  isHindi: boolean,
): string {
  const label = item?.title ?? flag.check;
  const statusTag = flag.level === "red" ? "MISMATCH" : "NEEDS REVIEW";
  const valueLines = formatIssueValues(flag.values);

  if (isHindi) {
    return [
      `${index + 1}. ${label} (${statusTag})`,
      "प्राप्त विवरण:",
      valueLines,
      item?.explanation ? `विवरण: ${item.explanation}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `${index + 1}. ${label} (${statusTag})`,
    "Observed values:",
    valueLines,
    item?.explanation ? `Note: ${item.explanation}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Generates a downloadable plain-text correction request draft from verified
 * red/amber flags only. Uses placeholders instead of inventing official details.
 */
export function buildCorrectionLetter(
  input: CorrectionLetterInput,
): CorrectionLetterDraft {
  const isHindi = input.language === "hi-IN";
  const actionableFlags = input.flags.filter(
    (flag) => flag.level === "red" || flag.level === "amber",
  );
  const byCheck = new Map<string, FlagExplanation>();
  for (const item of input.items ?? []) {
    byCheck.set(item.check, item);
  }

  const applicantName = input.applicantName?.trim() || "[YOUR FULL NAME]";
  const uan = input.uanMasked?.trim() || "[YOUR UAN]";
  const employer = input.employerName?.trim() || "[EMPLOYER / ESTABLISHMENT NAME]";
  const date = formatDate(input.date);

  if (actionableFlags.length === 0) {
    const subject = isHindi
      ? "EPF रिकॉर्ड सत्यापन — कोई विसंगति नहीं मिली"
      : "EPF Record Check — No Discrepancies Found";
    const body = isHindi
      ? `दिनांक: ${date}\n\nउपलब्ध दस्तावेज़ों की प्रारंभिक जाँच में कोई विसंगति या लंबित विवरण नहीं मिला। सुधार पत्र की आवश्यकता नहीं है।`
      : `Date: ${date}\n\nNo discrepancies or pending items were found during the preliminary document check. A correction request letter does not appear necessary.`;

    return {
      subject,
      body,
      filename: `pf-pass-summary-${date}.txt`,
      issueCount: 0,
    };
  }

  const issueBlocks = actionableFlags
    .map((flag, index) =>
      buildIssueSection(flag, byCheck.get(flag.check), index, isHindi),
    )
    .join("\n\n");

  if (isHindi) {
    const subject =
      "विषय: EPF/UAN रिकॉर्ड में विवरण सत्यापन एवं सुधार हेतु अनुरोध";
    const body = [
      `दिनांक: ${date}`,
      "",
      "प्रति,",
      "मानव संसाधन विभाग / संबंधित अधिकारी,",
      employer,
      "",
      subject,
      "",
      "महोदय / महोदया,",
      "",
      `मैं ${applicantName} (UAN: ${uan}) हूँ। मेरे EPF दावे से पहले की गई प्रारंभिक दस्तावेज़ जाँच में निम्नलिखित विवरणों में अंतर / अपूर्ण जानकारी सामने आई है:`,
      "",
      issueBlocks,
      "",
      "आपसे अनुरोध है कि मेरे मूल दस्तावेज़ों के आधार पर उपरोक्त विवरणों की जाँच करें और लागू आधिकारिक प्रक्रिया के अनुसार आवश्यक सुधार में सहायता करें।",
      "",
      "संलग्न: [कृपया केवल आवश्यक सहायक दस्तावेज़ संलग्न करें]",
      "",
      "धन्यवाद,",
      applicantName,
      `UAN: ${uan}`,
      "संपर्क: [आपका फ़ोन / ईमेल]",
      "",
      "अस्वीकरण: यह PF Pass द्वारा तैयार केवल एक प्रारंभिक ड्राफ्ट है। कृपया जमा करने से पहले सभी विवरण स्वयं जाँच लें।",
    ].join("\n");

    return {
      subject,
      body,
      filename: `pf-pass-correction-letter-hi-${date}.txt`,
      issueCount: actionableFlags.length,
    };
  }

  const subject =
    "Subject: Request for Verification / Correction of EPF and UAN Records";
  const body = [
    `Date: ${date}`,
    "",
    "To,",
    "The HR Department / Authorized Signatory,",
    employer,
    "",
    subject,
    "",
    "Dear Sir / Madam,",
    "",
    `I, ${applicantName} (UAN: ${uan}), noticed the following potential discrepancy / missing detail(s) during a preliminary check of my EPF-related documents:`,
    "",
    issueBlocks,
    "",
    "I kindly request you to review these details against my original records and guide or assist with the required correction as per the applicable official procedure.",
    "",
    "Enclosures: [List supporting documents attached]",
    "",
    "Thank you,",
    applicantName,
    `UAN: ${uan}`,
    "Contact: [YOUR PHONE / EMAIL]",
    "",
    "Disclaimer: This is a preliminary draft generated by PF Pass. Please review and confirm all details before submitting.",
  ].join("\n");

  return {
    subject,
    body,
    filename: `pf-pass-correction-letter-${date}.txt`,
    issueCount: actionableFlags.length,
  };
}

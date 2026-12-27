import type { ExtractedDocument, VerificationResponse } from "@/types";
import { checkBank } from "./bank-check";
import { checkDob } from "./dob-check";
import { checkExitDate } from "./exit-date-check";
import { checkFatherName } from "./father-name-check";
import { checkName } from "./name-check";

/**
 * Runs all five deterministic Module B verification checks exactly once
 * and returns them in the agreed fixed order:
 * name, dob, fatherName, exitDate, bank.
 */
export function verifyDocuments(
  docs: ExtractedDocument[],
): VerificationResponse {
  return {
    flags: [
      checkName(docs),
      checkDob(docs),
      checkFatherName(docs),
      checkExitDate(docs),
      checkBank(docs),
    ],
  };
}

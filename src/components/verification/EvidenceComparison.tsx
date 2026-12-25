import { maskAadhaarNumber, maskAccountNumber } from "@/lib/utils/masking";

interface EvidenceComparisonProps {
  values: Record<string, string | null>;
}

const TOKEN_LABELS: Record<string, string> = {
  aadhaar: "Aadhaar",
  pan: "PAN",
  bank: "Bank",
  uan: "UAN",
  doj: "Date of Joining",
  doe: "Date of Exit",
  account: "Account Number",
  ifsc: "IFSC Code",
  name: "Account Holder Name",
};

const MASKED_PATTERN = /^X+[\dA-Za-z]{0,4}$/;

function formatFieldLabel(rawKey: string): string {
  const parts = rawKey.split("_");
  const formattedParts: string[] = [];

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      formattedParts.push(`#${part}`);
      continue;
    }

    const mapped = TOKEN_LABELS[part];
    if (mapped) {
      formattedParts.push(mapped);
    } else {
      formattedParts.push(part.charAt(0).toUpperCase() + part.slice(1));
    }
  }

  return formattedParts.join(" ");
}

function isAccountKey(key: string): boolean {
  return key.toLowerCase().includes("account");
}

function isAadhaarNumberKey(key: string): boolean {
  const lower = key.toLowerCase();
  return lower.includes("aadhaar") && lower.includes("number");
}

function formatDisplayValue(key: string, value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  // Defense-in-depth: mask account values if an unmasked value is ever passed to the UI
  if (isAccountKey(key) && !MASKED_PATTERN.test(trimmed)) {
    return maskAccountNumber(trimmed);
  }

  if (isAadhaarNumberKey(key) && !MASKED_PATTERN.test(trimmed)) {
    return maskAadhaarNumber(trimmed);
  }

  return value;
}

export function EvidenceComparison({ values }: EvidenceComparisonProps) {
  const entries = Object.entries(values);

  if (entries.length === 0) {
    return (
      <p className="text-sm text-zinc-500 italic dark:text-zinc-400">
        No document values were available for comparison.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-zinc-50 text-xs font-medium tracking-wide text-zinc-600 uppercase dark:bg-zinc-900 dark:text-zinc-400">
          <tr>
            <th scope="col" className="px-4 py-2.5">
              Document / Field
            </th>
            <th scope="col" className="px-4 py-2.5">
              Extracted Value
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 bg-white dark:divide-zinc-800 dark:bg-zinc-950">
          {entries.map(([key, rawValue]) => {
            const displayValue = formatDisplayValue(key, rawValue);
            return (
              <tr key={key}>
                <td className="px-4 py-2.5 font-medium text-zinc-800 dark:text-zinc-200">
                  {formatFieldLabel(key)}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                  {displayValue === null ? (
                    <span className="font-sans text-xs italic text-zinc-400 dark:text-zinc-500">
                      Missing / not available
                    </span>
                  ) : (
                    displayValue
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

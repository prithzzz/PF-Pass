/**
 * Masking helpers for sensitive identity and banking fields.
 * Never expose full Aadhaar or bank account numbers in the UI or logs.
 */

export function maskAccountNumber(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const digitsOnly = trimmed.replace(/\s+/g, "");
  if (digitsOnly.length <= 4) {
    return "X".repeat(digitsOnly.length);
  }

  const visibleTail = digitsOnly.slice(-4);
  return `${"X".repeat(digitsOnly.length - 4)}${visibleTail}`;
}

export function maskAadhaarNumber(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const digitsOnly = trimmed.replace(/\D/g, "");
  if (digitsOnly.length < 4) {
    return "XXXX";
  }

  const visibleTail = digitsOnly.slice(-4);
  return `XXXX-XXXX-${visibleTail}`;
}

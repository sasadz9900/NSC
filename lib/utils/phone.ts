/**
 * Hardened Algerian Mobile Phone Normalization & Validation Utility.
 *
 * Strict Validation Rules:
 * 1. Must be a non-empty string.
 * 2. Rejects any alphabetic letters (e.g. 'abc055...', '055O...').
 * 3. Rejects unsupported special characters or punctuation (e.g. '@', '#', '$', '%', '*', etc.).
 * 4. Only permits digits [0-9], whitespace [\s], hyphens [-], dots [.], parentheses [()], and at most one leading '+'.
 * 5. Rejects misplaced or multiple '+' signs (e.g. '++213...', '0550+123456').
 * 6. Supports:
 *    - Standard local formats: '0550 12 34 56', '0660.11.22.33', '0770-11-22-33'
 *    - Raw 9-digit formats: '550123456'
 *    - International +213: '+213 550 12 34 56', '+213 (0) 550 12 34 56'
 *    - International 00213: '00213 550 12 34 56'
 * Returns canonical E.164 string: `+213XXXXXXXXX` (9 significant digits starting with 5, 6, or 7).
 * Returns null if the phone is invalid or fails validation.
 */
export function normalizeAlgerianPhone(phone: string): string | null {
  if (!phone || typeof phone !== "string") return null;

  const trimmed = phone.trim();
  if (trimmed.length === 0) return null;

  // Rule 2 & 3: Reject any alphabetic characters or unsupported symbols
  if (!/^[\d\s\-\.\(\)\+]+$/.test(trimmed)) {
    return null;
  }

  // Rule 5: '+' is ONLY allowed at index 0 and at most once
  const plusCount = (trimmed.match(/\+/g) || []).length;
  if (plusCount > 1 || (plusCount === 1 && !trimmed.startsWith("+"))) {
    return null;
  }

  // Extract digits
  let digits = trimmed.replace(/\D/g, "");

  // Handle international prefixes
  if (digits.startsWith("00213")) {
    digits = digits.slice(5);
  } else if (digits.startsWith("213")) {
    digits = digits.slice(3);
  }

  // Handle local trunk prefix '0' (e.g. 0550... or after 213 e.g. +213 (0) 550...)
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  // Validate that remaining digits are exactly 9 digits starting with 5, 6, or 7
  if (/^[5-7][0-9]{8}$/.test(digits)) {
    return `+213${digits}`;
  }

  return null;
}

// Phone numbers are stored as E.164 ("+2482500343"). The backend normalises too, but the UI
// should send international format so nothing is guessed.
export const COUNTRY_CODES = [
  { code: "+248", label: "+248 (Seychelles)", nationalLength: 7 },
  { code: "+91", label: "+91 (India)", nationalLength: 10 },
];

const isInternational = (value) => {
  const typed = String(value || "").trim();
  return typed.startsWith("+") || typed.startsWith("00");
};

// Join a country code and the number typed by the user. If the user typed a full international
// number ("+2482500343" or "00248...") it is used as it is.
export const buildPhone = (code, number) => {
  const typed = String(number || "").trim();
  if (!typed) return "";
  if (isInternational(typed)) return typed.replace(/[\s-]/g, "");
  return `${code}${typed.replace(/[\s-]/g, "")}`;
};

// Returns an error message, or "" when the number is acceptable for the chosen country code.
export const validateNational = (code, number) => {
  const typed = String(number || "").trim();
  const digits = typed.replace(/\D/g, "");
  if (!digits) return "Phone number is required.";
  if (isInternational(typed)) {
    // Full international number typed: the server checks the exact country rules.
    return digits.length >= 8 && digits.length <= 17 ? "" : "Invalid phone number length.";
  }
  const known = COUNTRY_CODES.find((c) => c.code === code);
  if (known && digits.length !== known.nationalLength) {
    return `Enter ${known.nationalLength} digits for ${known.label}.`;
  }
  if (digits.length < 5 || digits.length > 13) return "Invalid phone number length.";
  return "";
};

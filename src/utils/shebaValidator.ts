/**
 * Utility for Iranian Sheba (IBAN) validation, digit counting, and formatting.
 * Iranian Sheba format: IR + 24 numeric digits = 26 characters total.
 */

/**
 * Normalize any input string:
 * - Converts Persian (۰-۹) and Arabic (٠-٩) digits to ASCII (0-9)
 * - Converts to uppercase
 * - Strips any spaces, dashes, or non-alphanumeric characters
 */
export function normalizeSheba(input: string | null | undefined): string {
  if (!input) return "";
  let val = String(input).trim();

  // Convert Persian and Arabic digits to ASCII
  val = val.replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  val = val.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));

  // Remove spaces, hyphens, and other punctuation
  val = val.replace(/[\s\-_/.]/g, "").toUpperCase();

  // If user only typed digits, prepend IR
  if (/^\d+$/.test(val)) {
    val = `IR${val}`;
  } else if (!val.startsWith("IR")) {
    // Keep only alphanumeric and enforce IR if leading
    val = val.replace(/[^A-Z0-9]/g, "");
    if (!val.startsWith("IR") && val.length > 0) {
      val = `IR${val.replace(/^[^0-9]+/, "")}`;
    }
  }

  // Max length is 26 characters (IR + 24 digits)
  return val.slice(0, 26);
}

/**
 * Extract just the digits portion of Sheba (up to 24 digits).
 */
export function getShebaDigits(sheba: string | null | undefined): string {
  const norm = normalizeSheba(sheba);
  return norm.startsWith("IR") ? norm.slice(2) : norm.replace(/\D/g, "");
}

/**
 * Validate Iranian Sheba:
 * 1. Must start with 'IR'
 * 2. Digits length must be exactly 24 digits
 * 3. Standard ISO 7064 Mod 97-10 checksum validation
 */
export interface ShebaValidationResult {
  isValid: boolean;
  digitCount: number;
  isCompleteLength: boolean;
  errorKey?: "shebaEmpty" | "shebaIncomplete" | "shebaInvalidFormat" | "shebaInvalidChecksum";
}

export function validateSheba(sheba: string | null | undefined): ShebaValidationResult {
  const normalized = normalizeSheba(sheba);
  const digits = getShebaDigits(normalized);
  const digitCount = digits.length;
  const isCompleteLength = digitCount === 24;

  if (!normalized || digitCount === 0) {
    return {
      isValid: false,
      digitCount: 0,
      isCompleteLength: false,
      errorKey: "shebaEmpty",
    };
  }

  if (digitCount < 24) {
    return {
      isValid: false,
      digitCount,
      isCompleteLength: false,
      errorKey: "shebaIncomplete",
    };
  }

  if (!/^IR\d{24}$/.test(normalized)) {
    return {
      isValid: false,
      digitCount,
      isCompleteLength,
      errorKey: "shebaInvalidFormat",
    };
  }

  // ISO 7064 Mod 97-10 check:
  // Move first 4 characters (IR + 2 check digits) to the end:
  // 'IR' -> '1827'
  // Resulting string: [22 digits of account] + '1827' + [2 check digits]
  const checkDigits = normalized.slice(2, 4);
  const bban = normalized.slice(4);
  const rearranged = bban + "1827" + checkDigits;

  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    remainder = (remainder * 10 + parseInt(rearranged[i], 10)) % 97;
  }

  const isValid = remainder === 1;

  return {
    isValid,
    digitCount: 24,
    isCompleteLength: true,
    errorKey: isValid ? undefined : "shebaInvalidChecksum",
  };
}

/**
 * Format Sheba into readable 4-character blocks:
 * e.g. "IR12 0120 0000 0000 1234 5678 90"
 */
export function formatSheba(sheba: string | null | undefined): string {
  const norm = normalizeSheba(sheba);
  if (!norm) return "";
  return norm.replace(/(.{4})/g, "$1 ").trim();
}

export interface DetectedBankInfo {
  code: string;
  key: string;
  nameFa: string;
  nameEn: string;
}

export const IRANIAN_BANKS_BY_SHEBA_CODE: Record<string, DetectedBankInfo> = {
  "010": { code: "010", key: "central_bank", nameFa: "بانک مرکزی جمهوری اسلامی ایران", nameEn: "Central Bank of Iran" },
  "011": { code: "011", key: "sanat_madan", nameFa: "بانک صنعت و معدن", nameEn: "Bank of Industry and Mine" },
  "012": { code: "012", key: "mellat", nameFa: "بانک ملت", nameEn: "Bank Mellat" },
  "013": { code: "013", key: "refah", nameFa: "بانک رفاه کارگران", nameEn: "Refah Bank" },
  "014": { code: "014", key: "maskan", nameFa: "بانک مسکن", nameEn: "Bank Maskan" },
  "015": { code: "015", key: "sepah", nameFa: "بانک سپه", nameEn: "Bank Sepah" },
  "016": { code: "016", key: "keshavarzi", nameFa: "بانک کشاورزی", nameEn: "Keshavarzi Bank" },
  "017": { code: "017", key: "melli", nameFa: "بانک ملی ایران", nameEn: "Bank Melli Iran" },
  "018": { code: "018", key: "tejarat", nameFa: "بانک تجارت", nameEn: "Tejarat Bank" },
  "019": { code: "019", key: "saderat", nameFa: "بانک صادرات ایران", nameEn: "Bank Saderat Iran" },
  "020": { code: "020", key: "tosee_saderat", nameFa: "بانک توسعه صادرات", nameEn: "Export Development Bank" },
  "021": { code: "021", key: "post_bank", nameFa: "پست بانک ایران", nameEn: "Post Bank of Iran" },
  "022": { code: "022", key: "tosee_taavon", nameFa: "بانک توسعه تعاون", nameEn: "Tose'e Ta'avon Bank" },
  "051": { code: "051", key: "tosee", nameFa: "موسسه اعتباری توسعه", nameEn: "Tose'e Credit" },
  "052": { code: "052", key: "ghavamin", nameFa: "بانک سپه (قوامین سابق)", nameEn: "Bank Sepah (Ghavamin)" },
  "053": { code: "053", key: "karafarin", nameFa: "بانک کارآفرین", nameEn: "Karafarin Bank" },
  "054": { code: "054", key: "parsian", nameFa: "بانک پارسیان", nameEn: "Parsian Bank" },
  "055": { code: "055", key: "eghtesad_novin", nameFa: "بانک اقتصاد نوین", nameEn: "EN Bank (Eghtesad Novin)" },
  "056": { code: "056", key: "saman", nameFa: "بانک سامان", nameEn: "Saman Bank" },
  "057": { code: "057", key: "pasargad", nameFa: "بانک پاسارگاد", nameEn: "Bank Pasargad" },
  "058": { code: "058", key: "sarmayeh", nameFa: "بانک سرمایه", nameEn: "Sarmayeh Bank" },
  "059": { code: "059", key: "sina", nameFa: "بانک سینا", nameEn: "Sina Bank" },
  "060": { code: "060", key: "mehr_iran", nameFa: "بانک قرض‌الحسنه مهر ایران", nameEn: "Mehr Iran Bank" },
  "061": { code: "061", key: "shahr", nameFa: "بانک شهر", nameEn: "Shahr Bank" },
  "062": { code: "062", key: "ayandeh", nameFa: "بانک آینده", nameEn: "Ayandeh Bank" },
  "063": { code: "063", key: "ansar", nameFa: "بانک سپه (انصار سابق)", nameEn: "Bank Sepah (Ansar)" },
  "064": { code: "064", key: "gardeshgari", nameFa: "بانک گردشگری", nameEn: "Tourism Bank" },
  "065": { code: "065", key: "hekmat", nameFa: "بانک سپه (حکمت سابق)", nameEn: "Bank Sepah (Hekmat)" },
  "066": { code: "066", key: "day", nameFa: "بانک دی", nameEn: "Day Bank" },
  "069": { code: "069", key: "iran_zamin", nameFa: "بانک ایران زمین", nameEn: "Iran Zamin Bank" },
  "070": { code: "070", key: "resalat", nameFa: "بانک قرض‌الحسنه رسالت", nameEn: "Resalat Bank" },
  "075": { code: "075", key: "melal", nameFa: "موسسه اعتباری ملل", nameEn: "Melal Credit" },
  "078": { code: "078", key: "khavar_mianeh", nameFa: "بانک خاورمیانه", nameEn: "Middle East Bank" },
  "090": { code: "090", key: "mehr_eghtesad", nameFa: "بانک سپه (مهر اقتصاد سابق)", nameEn: "Bank Sepah (Mehr Eghtesad)" },
};

/**
 * Detect Iranian bank name from IBAN/Sheba prefix digits (positions 4..6 after IR + check digits).
 */
export function detectBankFromSheba(sheba: string | null | undefined): DetectedBankInfo | null {
  const digits = getShebaDigits(sheba);
  if (digits.length < 5) return null;
  const bankCode = digits.slice(2, 5);
  return IRANIAN_BANKS_BY_SHEBA_CODE[bankCode] || null;
}

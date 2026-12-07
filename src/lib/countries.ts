export interface Country {
  name: string;
  nameFa: string;
  code: string;
  dialCode: string;
  flag: string;
  mask?: string; // Example: "000 000 0000"
  mobileMask?: string;
  examplePhone?: string;
  exampleMobile?: string;
}

export const COUNTRIES: Country[] = [
  { name: "Iran", nameFa: "ایران", code: "IR", dialCode: "+98", flag: "🇮🇷", mask: "00 0000 0000", mobileMask: "000 000 0000", examplePhone: "21 6548 9563", exampleMobile: "912 356 6548" },
  { name: "United States", nameFa: "ایالات متحده", code: "US", dialCode: "+1", flag: "🇺🇸", mask: "000 000 0000", examplePhone: "201 555 0123" },
  { name: "United Kingdom", nameFa: "انگلستان", code: "GB", dialCode: "+44", flag: "🇬🇧", mask: "0000 000000" },
  { name: "Germany", nameFa: "آلمان", code: "DE", dialCode: "+49", flag: "🇩🇪", mask: "000 0000000" },
  { name: "France", nameFa: "فرانسه", code: "FR", dialCode: "+33", flag: "🇫🇷", mask: "0 00 00 00 00" },
  { name: "Italy", nameFa: "ایتالیا", code: "IT", dialCode: "+39", flag: "🇮🇹", mask: "000 0000000" },
  { name: "Spain", nameFa: "اسپانیا", code: "ES", dialCode: "+34", flag: "🇪🇸", mask: "000 00 00 00" },
  { name: "Canada", nameFa: "کانادا", code: "CA", dialCode: "+1", flag: "🇨🇦", mask: "000 000 0000" },
  { name: "Australia", nameFa: "استرالیا", code: "AU", dialCode: "+61", flag: "🇦🇺", mask: "000 000 000" },
  { name: "United Arab Emirates", nameFa: "امارات", code: "AE", dialCode: "+971", flag: "🇦🇪", mask: "00 000 0000" },
  { name: "Turkey", nameFa: "ترکیه", code: "TR", dialCode: "+90", flag: "🇹🇷", mask: "000 000 00 00" },
  { name: "Iraq", nameFa: "عراق", code: "IQ", dialCode: "+964", flag: "🇮🇶", mask: "000 000 0000" },
  { name: "China", nameFa: "چین", code: "CN", dialCode: "+86", flag: "🇨🇳", mask: "000 0000 0000" },
  { name: "Japan", nameFa: "ژاپن", code: "JP", dialCode: "+81", flag: "🇯🇵", mask: "00 0000 0000" },
  { name: "India", nameFa: "هند", code: "IN", dialCode: "+91", flag: "🇮🇳", mask: "00000 00000" },
  { name: "Russia", nameFa: "روسیه", code: "RU", dialCode: "+7", flag: "🇷🇺", mask: "000 000-00-00" },
  { name: "Brazil", nameFa: "برزیل", code: "BR", dialCode: "+55", flag: "🇧🇷", mask: "00 00000-0000" },
  { name: "South Korea", nameFa: "کره جنوبی", code: "KR", dialCode: "+82", flag: "🇰🇷", mask: "00 0000 0000" },
  { name: "Mexico", nameFa: "مکزیک", code: "MX", dialCode: "+52", flag: "🇲🇽", mask: "000 000 0000" },
  { name: "Saudi Arabia", nameFa: "عربستان", code: "SA", dialCode: "+966", flag: "🇸🇦", mask: "00 000 0000" },
  { name: "Qatar", nameFa: "قطر", code: "QA", dialCode: "+974", flag: "🇶🇦", mask: "0000 0000" },
  { name: "Oman", nameFa: "عمان", code: "OM", dialCode: "+968", flag: "🇴🇲", mask: "0000 0000" },
  { name: "Kuwait", nameFa: "کویت", code: "KW", dialCode: "+965", flag: "🇰🇼", mask: "0000 0000" },
];

export function getCountryByCode(code: string) {
  return COUNTRIES.find(c => c.code === code) || COUNTRIES[0];
}

export function findCountryByPrefix(value: string): { country: Country; remainder: string } | null {
  const ascii = toEnglishDigits(value || "").trim();
  if (!ascii) return null;
  if (ascii.startsWith("0098")) {
    return { country: getCountryByCode("IR"), remainder: ascii.slice(4).trim() };
  }
  const byDialLenDesc = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length);
  for (const country of byDialLenDesc) {
    if (ascii.startsWith(country.dialCode)) {
      return {
        country,
        remainder: ascii.slice(country.dialCode.length).trim(),
      };
    }
  }
  return null;
}

export function normalizeCountryRawDigits(
  countryCode: string,
  input: string,
  isMobile: boolean = false
): string {
  let digits = toEnglishDigits(input || "").replace(/\D/g, "");
  if (countryCode === "IR") {
    if (digits.startsWith("0098") && digits.length >= 13) {
      digits = digits.slice(4);
    } else if (
      digits.startsWith("98") &&
      (digits.length >= 12 || (digits.length === 12 && digits[2] === "9"))
    ) {
      digits = digits.slice(2);
    }
    if (digits.startsWith("0") && (digits.length > 1 || (!isMobile && digits.length === 11))) {
      digits = digits.slice(1);
    }
  }
  return digits;
}

export function validatePhone(countryCode: string, phone: string): boolean {
  if (!phone) return true;
  let raw = toEnglishDigits(phone).replace(/\D/g, "");
  if (raw.length === 0) return false;
  if (countryCode === "IR" && raw.startsWith("0") && raw.length === 11) {
    raw = raw.slice(1);
  }

  const lengths: Record<string, number[]> = {
    "IR": [10], // Iran without leading zero is 10 digits
    "US": [10],
    "CA": [10],
    "GB": [10], // GB without leading zero is 10
    "DE": [10, 11],
    "FR": [9],
    "IT": [9, 10],
    "ES": [9],
    "AU": [9],
    "AE": [8, 9], // AE without 0
    "TR": [10],
    "IQ": [10],
    "CN": [11],
    "JP": [10],
    "IN": [10],
    "RU": [10],
    "BR": [10, 11],
    "KR": [9, 10],
    "MX": [10],
    "SA": [9],
    "QA": [8],
    "OM": [8],
    "KW": [8],
  };

  const validLengths = lengths[countryCode] || [8, 9, 10, 11, 12, 13, 14, 15];
  return validLengths.includes(raw.length);
}

export function validateMobile(countryCode: string, mobile: string): boolean {
  if (!mobile) return true;
  const raw = toEnglishDigits(mobile).replace(/\D/g, "");
  if (raw.length === 0) return false;

  if (countryCode === "IR") {
    // Iranian mobile after +98 must start with 9 and be 10 digits (9XXXXXXXXX)
    return raw.length === 10 && raw.startsWith("9");
  }

  return validatePhone(countryCode, mobile);
}

export function isValidInternationalPhone(value: string, isMobile: boolean = false): boolean {
  const trimmed = toEnglishDigits(value || "").trim();
  if (!trimmed) return false;

  const matched = findCountryByPrefix(trimmed);
  const countryCode = matched ? matched.country.code : "IR";
  const numberPart = matched ? matched.remainder : trimmed;
  let digits = numberPart.replace(/\D/g, "");

  if (countryCode === "IR") {
    if (!matched && digits.startsWith("0") && digits.length === 11) {
      digits = digits.slice(1);
    }
    if (matched && digits.startsWith("0") && digits.length === 11) {
      digits = digits.slice(1);
    }
  }

  if (!digits) return false;
  return isMobile ? validateMobile(countryCode, digits) : validatePhone(countryCode, digits);
}

export function normalizeIranMobile(value?: string | null): string {
  const raw = toEnglishDigits(value || "").replace(/\D/g, "");
  if (!raw) return "";
  let digits = raw;
  if (digits.startsWith("0098") && digits.length >= 13) {
    digits = digits.slice(4);
  } else if (digits.startsWith("98") && digits.length === 12 && digits[2] === "9") {
    digits = digits.slice(2);
  }
  if (digits.length === 10 && digits.startsWith("9")) {
    return `0${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("09")) {
    return digits;
  }
  return toEnglishDigits(value || "").trim();
}

export function isValidIranMobileInput(value?: string | null): boolean {
  const trimmed = toEnglishDigits(value || "").trim();
  if (!trimmed) return false;
  if (/^09\d{9}$/.test(normalizeIranMobile(trimmed))) {
    return true;
  }
  return isValidInternationalPhone(trimmed, true);
}

export function toEnglishDigits(str: string): string {
  const persianDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const arabicDigits  = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  
  let result = str;
  for (let i = 0; i < 10; i++) {
    result = result.replace(persianDigits[i], i.toString()).replace(arabicDigits[i], i.toString());
  }
  return result;
}

export function toPersianDigits(str: string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (w) => persianDigits[parseInt(w)]);
}

// Do not auto-remove zeros so that validation can catch them and show errors if needed
export function cleanRawPhone(countryCode: string, input: string): string {
  return toEnglishDigits(input).replace(/\D/g, "");
}

export function applyMask(raw: string, mask?: string, isFa: boolean = false): string {
  if (!mask || !raw) return raw;
  let formatted = "";
  let rawIndex = 0;
  for (let i = 0; i < mask.length; i++) {
    if (rawIndex >= raw.length) break;
    if (mask[i] === '0') {
      formatted += raw[rawIndex];
      rawIndex++;
    } else {
      formatted += mask[i];
    }
  }
  return isFa ? toPersianDigits(formatted) : formatted;
}

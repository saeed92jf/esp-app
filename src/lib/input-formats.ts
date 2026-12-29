/**
 * Field Format Guard — Central Input Sanitization & Validation Engine (Rule 58)
 * Canonical source: shared-core/lib/input-formats.ts
 */

export type InputFormat =
  | "email"
  | "mobile_ir"
  | "phone"
  | "fax"
  | "extension"
  | "national_code"
  | "national_id"
  | "economic_code"
  | "postal_code"
  | "registration_no"
  | "iban"
  | "card_number"
  | "bank_account"
  | "url"
  | "username"
  | "slug"
  | "code"
  | "otp"
  | "integer"
  | "positive_integer"
  | "decimal"
  | "currency"
  | "percent"
  | "year"
  | "persian_text"
  | "english_text";

export interface FormatMeta {
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  dir?: "ltr" | "rtl";
  maxLength?: number;
  autoComplete?: string;
}

export interface FormatValidationResult {
  valid: boolean;
  messageFa?: string;
  messageEn?: string;
}

import type * as React from "react";

/**
 * Convert Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII (0-9).
 */
export function normalizeAsciiDigits(value: string): string {
  if (!value) return "";
  return value
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1776 + 48))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1632 + 48));
}

/**
 * Check if a string is a valid Iranian 10-digit National Code (کد ملی) using mod-11 checksum.
 */
export function isValidIranNationalCode(raw: string): boolean {
  const code = normalizeAsciiDigits(raw).replace(/\D/g, "");
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  const check = parseInt(code[9], 10);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(code[i], 10) * (10 - i);
  }
  const rem = sum % 11;
  return rem < 2 ? check === rem : check === 11 - rem;
}

/**
 * Check if a string is a valid Iranian 11-digit Company National ID (شناسه ملی شرکت).
 */
export function isValidIranNationalId(raw: string): boolean {
  const id = normalizeAsciiDigits(raw).replace(/\D/g, "");
  if (!/^\d{11}$/.test(id)) return false;
  if (/^(\d)\1{10}$/.test(id)) return false;
  const check = parseInt(id[10], 10);
  const dec = parseInt(id[9], 10) + 2;
  const weights = [29, 27, 23, 19, 17, 29, 27, 23, 19, 17];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += (parseInt(id[i], 10) + dec) * weights[i];
  }
  let rem = sum % 11;
  if (rem === 10) rem = 0;
  return rem === check;
}

/**
 * Check if a string is a valid Iranian Sheba / IBAN (IR + 24 digits) using ISO-7064 mod-97.
 */
export function isValidIranIban(raw: string): boolean {
  const clean = normalizeAsciiDigits(raw).replace(/\s+/g, "").toUpperCase();
  if (!/^IR\d{24}$/.test(clean)) return false;
  // Move first 4 chars to the end, replace IR (I=18, R=27) -> 1827
  const rearranged = clean.slice(4) + "1827" + clean.slice(2, 4);
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    remainder = (remainder * 10 + parseInt(rearranged[i], 10)) % 97;
  }
  return remainder === 1;
}

/**
 * Check if a string is a valid 16-digit bank card number using the Luhn algorithm.
 */
export function isValidCardNumber(raw: string): boolean {
  const digits = normalizeAsciiDigits(raw).replace(/\D/g, "");
  if (!/^\d{16}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let d = parseInt(digits[i], 10);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/**
 * Default HTML metadata associated with each semantic format.
 */
export function getFormatMeta(format: InputFormat): FormatMeta {
  switch (format) {
    case "email":
      return { inputMode: "email", dir: "ltr", maxLength: 254, autoComplete: "email" };
    case "mobile_ir":
      return { inputMode: "tel", dir: "ltr", maxLength: 11, autoComplete: "tel-national" };
    case "phone":
    case "fax":
      return { inputMode: "tel", dir: "ltr", maxLength: 22, autoComplete: "tel" };
    case "extension":
      return { inputMode: "numeric", dir: "ltr", maxLength: 6 };
    case "national_code":
      return { inputMode: "numeric", dir: "ltr", maxLength: 10 };
    case "national_id":
      return { inputMode: "numeric", dir: "ltr", maxLength: 11 };
    case "economic_code":
      return { inputMode: "numeric", dir: "ltr", maxLength: 14 };
    case "postal_code":
      return { inputMode: "numeric", dir: "ltr", maxLength: 10, autoComplete: "postal-code" };
    case "registration_no":
      return { inputMode: "numeric", dir: "ltr", maxLength: 12 };
    case "iban":
      return { inputMode: "text", dir: "ltr", maxLength: 26 };
    case "card_number":
      return { inputMode: "numeric", dir: "ltr", maxLength: 19 };
    case "bank_account":
      return { inputMode: "numeric", dir: "ltr", maxLength: 30 };
    case "url":
      return { inputMode: "url", dir: "ltr", maxLength: 500, autoComplete: "url" };
    case "username":
      return { inputMode: "text", dir: "ltr", maxLength: 64, autoComplete: "username" };
    case "slug":
      return { inputMode: "text", dir: "ltr", maxLength: 120 };
    case "code":
      return { inputMode: "text", dir: "ltr", maxLength: 80 };
    case "otp":
      return { inputMode: "numeric", dir: "ltr", maxLength: 8, autoComplete: "one-time-code" };
    case "integer":
      return { inputMode: "numeric", dir: "ltr" };
    case "positive_integer":
      return { inputMode: "numeric", dir: "ltr" };
    case "decimal":
    case "currency":
      return { inputMode: "decimal", dir: "ltr" };
    case "percent":
      return { inputMode: "decimal", dir: "ltr", maxLength: 6 };
    case "year":
      return { inputMode: "numeric", dir: "ltr", maxLength: 4 };
    case "persian_text":
      return { inputMode: "text", dir: "rtl" };
    case "english_text":
      return { inputMode: "text", dir: "ltr" };
  }
}

/**
 * Strip forbidden characters as the user types or pastes.
 * Always preserves partial valid input so users can type naturally.
 */
export function sanitizeInputValue(raw: string, format: InputFormat): string {
  if (!raw) return "";
  switch (format) {
    case "email": {
      // Allow only RFC-safe ASCII email chars; no whitespace, no Persian/Arabic
      return normalizeAsciiDigits(raw).replace(/[^a-zA-Z0-9._%+\-@]/g, "").slice(0, 254);
    }
    case "mobile_ir": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 11);
    }
    case "phone":
    case "fax": {
      // Digits, leading +, -, spaces, parentheses
      const normalized = normalizeAsciiDigits(raw).replace(/[^0-9+\-\s()]/g, "");
      return normalized.slice(0, 22);
    }
    case "extension": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 6);
    }
    case "national_code": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 10);
    }
    case "national_id": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 11);
    }
    case "economic_code": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 14);
    }
    case "postal_code": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 10);
    }
    case "registration_no": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 12);
    }
    case "iban": {
      const cleaned = normalizeAsciiDigits(raw).toUpperCase().replace(/[^A-Z0-9]/g, "");
      // Allow typing I, then IR, then up to 24 digits
      if (!cleaned) return "";
      if (cleaned.startsWith("IR")) {
        return "IR" + cleaned.slice(2).replace(/\D/g, "").slice(0, 24);
      }
      if (cleaned === "I") return "I";
      // If user pastes 24 digits directly, prepend IR automatically
      if (/^\d+$/.test(cleaned)) {
        return "IR" + cleaned.slice(0, 24);
      }
      return cleaned.replace(/[^IR0-9]/g, "").slice(0, 26);
    }
    case "card_number": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 16);
    }
    case "bank_account": {
      return normalizeAsciiDigits(raw).replace(/[^0-9\-]/g, "").slice(0, 30);
    }
    case "url": {
      // Block whitespace and Persian/Arabic characters
      return normalizeAsciiDigits(raw)
        .replace(/[\s\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g, "")
        .slice(0, 500);
    }
    case "username": {
      return normalizeAsciiDigits(raw).replace(/[^a-zA-Z0-9._\-]/g, "").slice(0, 64);
    }
    case "slug": {
      return normalizeAsciiDigits(raw)
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9\-]/g, "")
        .slice(0, 120);
    }
    case "code": {
      return normalizeAsciiDigits(raw)
        .replace(/[^a-zA-Z0-9\-_/.]/g, "")
        .slice(0, 80);
    }
    case "otp": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 8);
    }
    case "integer": {
      const n = normalizeAsciiDigits(raw).replace(/[^0-9\-]/g, "");
      const hasMinus = n.startsWith("-");
      const digits = n.replace(/-/g, "");
      return (hasMinus ? "-" : "") + digits;
    }
    case "positive_integer": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "");
    }
    case "decimal": {
      const n = normalizeAsciiDigits(raw).replace(/[^0-9.\-]/g, "");
      const hasMinus = n.startsWith("-");
      const body = n.replace(/-/g, "");
      const parts = body.split(".");
      const merged = parts.length > 1 ? `${parts[0]}.${parts.slice(1).join("")}` : parts[0];
      return (hasMinus ? "-" : "") + merged;
    }
    case "currency": {
      const n = normalizeAsciiDigits(raw).replace(/[^0-9.,]/g, "");
      const withoutCommas = n.replace(/,/g, "");
      const parts = withoutCommas.split(".");
      return parts.length > 1 ? `${parts[0]}.${parts.slice(1).join("")}` : parts[0];
    }
    case "percent": {
      const n = normalizeAsciiDigits(raw).replace(/[^0-9.]/g, "");
      const parts = n.split(".");
      const merged = parts.length > 1 ? `${parts[0]}.${parts.slice(1).join("").slice(0, 2)}` : parts[0];
      const num = parseFloat(merged);
      if (!isNaN(num) && num > 100) return "100";
      return merged;
    }
    case "year": {
      return normalizeAsciiDigits(raw).replace(/\D/g, "").slice(0, 4);
    }
    case "persian_text": {
      // Allow Persian/Arabic letters, Persian/ASCII digits, spaces, ZWNJ, and common punctuation
      return raw.replace(/[a-zA-Z]/g, "");
    }
    case "english_text": {
      // Strip Persian/Arabic letters
      return normalizeAsciiDigits(raw).replace(
        /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g,
        ""
      );
    }
  }
}

/**
 * Validate a completed value against its semantic format.
 * Empty values return { valid: true } — required checks are handled separately.
 */
export function validateInputValue(raw: string, format: InputFormat): FormatValidationResult {
  const value = raw.trim();
  if (!value) return { valid: true };
  const ascii = normalizeAsciiDigits(value);

  switch (format) {
    case "email": {
      const ok = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "فرمت ایمیل معتبر نیست (مثال: name@company.com)",
            messageEn: "Invalid email format (e.g. name@company.com)",
          };
    }
    case "mobile_ir": {
      const ok = /^09\d{9}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود",
            messageEn: "Mobile number must be 11 digits starting with 09",
          };
    }
    case "phone":
    case "fax": {
      const digits = ascii.replace(/\D/g, "");
      const ok = digits.length >= 6 && digits.length <= 15;
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شماره تماس باید بین ۶ تا ۱۵ رقم باشد",
            messageEn: "Phone number must contain 6 to 15 digits",
          };
    }
    case "extension": {
      const ok = /^\d{1,6}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "داخلی باید فقط عدد (حداکثر ۶ رقم) باشد",
            messageEn: "Extension must be digits only (max 6)",
          };
    }
    case "national_code": {
      const ok = isValidIranNationalCode(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "کد ملی ۱۰ رقمی معتبر نیست",
            messageEn: "Invalid 10-digit National Code",
          };
    }
    case "national_id": {
      const ok = isValidIranNationalId(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شناسه ملی ۱۱ رقمی شرکت معتبر نیست",
            messageEn: "Invalid 11-digit Company National ID",
          };
    }
    case "economic_code": {
      const ok = /^\d{12}$|^\d{14}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "کد اقتصادی باید ۱۲ یا ۱۴ رقم باشد",
            messageEn: "Economic code must be 12 or 14 digits",
          };
    }
    case "postal_code": {
      const ok = /^\d{10}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "کد پستی باید دقیقاً ۱۰ رقم باشد",
            messageEn: "Postal code must be exactly 10 digits",
          };
    }
    case "registration_no": {
      const ok = /^\d{1,12}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شماره ثبت باید فقط عدد باشد",
            messageEn: "Registration number must be digits only",
          };
    }
    case "iban": {
      const ok = isValidIranIban(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شماره شبا معتبر نیست (IR و ۲۴ رقم)",
            messageEn: "Invalid IBAN/Sheba (IR + 24 digits)",
          };
    }
    case "card_number": {
      const ok = isValidCardNumber(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شماره کارت ۱۶ رقمی معتبر نیست",
            messageEn: "Invalid 16-digit card number",
          };
    }
    case "bank_account": {
      const digits = ascii.replace(/\D/g, "");
      const ok = digits.length >= 6 && digits.length <= 26;
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شماره حساب معتبر نیست",
            messageEn: "Invalid bank account number",
          };
    }
    case "url": {
      const withProto = /^https?:\/\//i.test(ascii) ? ascii : `https://${ascii}`;
      try {
        const u = new URL(withProto);
        const ok = Boolean(u.hostname && u.hostname.includes("."));
        return ok
          ? { valid: true }
          : {
              valid: false,
              messageFa: "آدرس وب‌سایت معتبر نیست (مثال: https://example.com)",
              messageEn: "Invalid website URL (e.g. https://example.com)",
            };
      } catch {
        return {
          valid: false,
          messageFa: "آدرس وب‌سایت معتبر نیست (مثال: https://example.com)",
          messageEn: "Invalid website URL (e.g. https://example.com)",
        };
      }
    }
    case "username": {
      const ok = /^[a-zA-Z0-9._\-]{2,64}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط باشد",
            messageEn: "Username may only contain letters, numbers, '.', '-', '_'",
          };
    }
    case "slug": {
      const ok = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "شناسه فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره باشد",
            messageEn: "Slug may only contain lowercase letters, numbers, and hyphens",
          };
    }
    case "code": {
      const ok = /^[a-zA-Z0-9\-_/.]+$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "کد فقط می‌تواند شامل حروف انگلیسی، عدد و - _ / . باشد",
            messageEn: "Code may only contain ASCII letters, digits, and - _ / .",
          };
    }
    case "otp": {
      const ok = /^\d{4,8}$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "کد تایید باید فقط عدد باشد",
            messageEn: "Verification code must be digits only",
          };
    }
    case "integer": {
      const ok = /^-?\d+$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "لطفاً فقط عدد صحیح وارد کنید",
            messageEn: "Please enter a valid integer",
          };
    }
    case "positive_integer": {
      const ok = /^\d+$/.test(ascii);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "لطفاً فقط عدد صحیح غیرمنفی وارد کنید",
            messageEn: "Please enter a non-negative integer",
          };
    }
    case "decimal":
    case "currency": {
      const ok = /^-?\d+(?:\.\d+)?$/.test(ascii.replace(/,/g, ""));
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "لطفاً یک عدد معتبر وارد کنید",
            messageEn: "Please enter a valid number",
          };
    }
    case "percent": {
      const num = parseFloat(ascii);
      const ok = !isNaN(num) && num >= 0 && num <= 100;
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "درصد باید بین ۰ تا ۱۰۰ باشد",
            messageEn: "Percentage must be between 0 and 100",
          };
    }
    case "year": {
      const y = parseInt(ascii, 10);
      const ok = /^\d{4}$/.test(ascii) && ((y >= 1300 && y <= 1500) || (y >= 1900 && y <= 2100));
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "سال باید ۴ رقم معتبر باشد",
            messageEn: "Year must be a valid 4-digit year",
          };
    }
    case "persian_text": {
      const ok = !/[a-zA-Z]/.test(value);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "لطفاً این فیلد را به فارسی وارد کنید",
            messageEn: "Please enter Persian text",
          };
    }
    case "english_text": {
      const ok = !/[\u0600-\u06FF]/.test(value);
      return ok
        ? { valid: true }
        : {
            valid: false,
            messageFa: "لطفاً این فیلد را به انگلیسی وارد کنید",
            messageEn: "Please enter English text",
          };
    }
  }
}

/**
 * Infer a baseline InputFormat from standard HTML input `type` when no explicit `format` is passed.
 */
export function inferFormatFromInputType(type?: string): InputFormat | undefined {
  switch (type) {
    case "email":
      return "email";
    case "url":
      return "url";
    case "tel":
      return "phone";
    default:
      return undefined;
  }
}

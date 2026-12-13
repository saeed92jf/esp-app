"use client";

import * as React from "react"
import { useState } from "react"
import { CheckCircle as CheckCircle2, WarningCircle as AlertCircle } from "@phosphor-icons/react";import { useLocale, useTranslations } from "next-intl"

import { Combobox } from "@/components/ui/combobox"
import { cn } from "@/lib/utils"
import { 
  COUNTRIES, 
  getCountryByCode, 
  findCountryByPrefix,
  normalizeCountryRawDigits,
  validatePhone, 
  validateMobile, 
  applyMask, 
  toEnglishDigits,
  toPersianDigits
} from "@/lib/countries"

export interface PhoneInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  errorText?: string;
  isMobile?: boolean;
  disabled?: boolean;
  className?: string;
}

export function PhoneInput({
  value,
  onChange,
  placeholder,
  errorText = "Invalid number",
  isMobile = false,
  disabled = false,
  className,
}: PhoneInputProps) {
  const t = useTranslations("Common");
  const locale = useLocale();
  const isFa = locale === "fa";
  const [touched, setTouched] = useState(false);
  const hasValue = Boolean(value && value.trim().length > 0);
  
  const [countryCode, setCountryCode] = useState("IR");
  const countryCodeRef = React.useRef(countryCode);
  countryCodeRef.current = countryCode;
  const [phoneRaw, setPhoneRaw] = useState(value);

  const resolvedErrorText = React.useMemo(() => {
    if (errorText !== "Invalid number") return errorText;
    if (countryCode === "IR" && isMobile) {
      return isFa
        ? "شماره موبایل ایران باید با ۹ شروع شود و ۱۰ رقم باشد (مثال: ۹۱۲۳۵۶۶۵۴۸)."
        : "Iran mobile number after +98 must start with 9 and be 10 digits.";
    }
    return t("invalidNumber");
  }, [errorText, countryCode, isMobile, isFa, t]);

  React.useEffect(() => {
    if (!value || !value.trim()) {
      setPhoneRaw("");
      return;
    }

    const matched = findCountryByPrefix(value);
    if (matched) {
      setCountryCode(matched.country.code);
      const maskToUse =
        isMobile && matched.country.mobileMask
          ? matched.country.mobileMask
          : matched.country.mask;
      let rawDigits = normalizeCountryRawDigits(
        matched.country.code,
        matched.remainder,
        isMobile
      );
      if (maskToUse) {
        const maxDigits = maskToUse.replace(/\D/g, "").length;
        if (rawDigits.length > maxDigits) {
          rawDigits = rawDigits.slice(0, maxDigits);
        }
      }
      setPhoneRaw(applyMask(rawDigits, maskToUse, isFa));
      return;
    }

    const fallbackCode = countryCodeRef.current;
    const fallbackCountry = getCountryByCode(fallbackCode);
    const maskToUse =
      isMobile && fallbackCountry.mobileMask
        ? fallbackCountry.mobileMask
        : fallbackCountry.mask;
    let rawDigits = normalizeCountryRawDigits(fallbackCode, value, isMobile);
    if (maskToUse) {
      const maxDigits = maskToUse.replace(/\D/g, "").length;
      if (rawDigits.length > maxDigits) {
        rawDigits = rawDigits.slice(0, maxDigits);
      }
    }
    setPhoneRaw(applyMask(rawDigits, maskToUse, isFa));
  }, [value, isMobile, isFa]);

  const currentCountry = getCountryByCode(countryCode);
  const asciiDigits = toEnglishDigits(phoneRaw || "").replace(/\D/g, "");
  const isValid =
    hasValue &&
    asciiDigits.length > 0 &&
    (isMobile
      ? validateMobile(countryCode, asciiDigits)
      : validatePhone(countryCode, asciiDigits));
  const isIranImmediatePrefixError =
    countryCode === "IR" &&
    isMobile &&
    asciiDigits.length > 0 &&
    !asciiDigits.startsWith("9") &&
    asciiDigits !== "0";
  const isIranLeadingZeroHint =
    !touched &&
    countryCode === "IR" &&
    isMobile &&
    asciiDigits === "0";
  const isInvalid =
    (touched || isIranImmediatePrefixError) && hasValue && !isValid;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let rawDigits = normalizeCountryRawDigits(
      countryCode,
      e.target.value,
      isMobile
    );
    if (countryCode === "IR" && isMobile) {
      while (rawDigits.length > 1 && rawDigits.startsWith("0")) {
        rawDigits = rawDigits.slice(1);
      }
    }

    const maskToUse =
      isMobile && currentCountry.mobileMask
        ? currentCountry.mobileMask
        : currentCountry.mask;
    if (maskToUse) {
      const maxDigits = maskToUse.replace(/\D/g, "").length;
      if (rawDigits.length > maxDigits && rawDigits.startsWith("0")) {
        rawDigits = rawDigits.slice(1);
      }
      if (rawDigits.length > maxDigits) {
        rawDigits = rawDigits.slice(0, maxDigits);
      }
    }

    const formatted = applyMask(rawDigits, maskToUse, isFa);

    setPhoneRaw(formatted);

    if (formatted) {
      onChange(`${currentCountry.dialCode} ${toEnglishDigits(formatted)}`);
    } else {
      onChange("");
    }
  };

  const handleCountryChange = (newCode: string) => {
    setCountryCode(newCode);
    const c = getCountryByCode(newCode);
    let rawDigits = normalizeCountryRawDigits(newCode, phoneRaw, isMobile);
    if (newCode === "IR" && isMobile) {
      while (rawDigits.length > 1 && rawDigits.startsWith("0")) {
        rawDigits = rawDigits.slice(1);
      }
    }
    let finalFormatted = "";
    const maskToUse = isMobile && c.mobileMask ? c.mobileMask : c.mask;
    if (maskToUse) {
      const maxDigits = maskToUse.replace(/\D/g, "").length;
      const truncated = rawDigits.slice(0, maxDigits);
      finalFormatted = applyMask(truncated, maskToUse, isFa);
    } else {
      finalFormatted = isFa ? toPersianDigits(rawDigits) : rawDigits;
    }

    setPhoneRaw(finalFormatted);
    if (finalFormatted) {
      onChange(`${c.dialCode} ${toEnglishDigits(finalFormatted)}`);
    } else {
      onChange("");
    }
  };

  const options = COUNTRIES.map(c => {
    const displayName = isFa ? c.nameFa : c.name;
    const dialCodeDisplay = isFa ? toPersianDigits(c.dialCode) : c.dialCode;
    return {
      value: c.code,
      label: `${displayName} (${dialCodeDisplay})`,
      triggerLabel: dialCodeDisplay,
      searchTerms: [c.name, c.nameFa, c.dialCode, c.code],
      icon: (
        <img 
          src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`} 
          alt={displayName} 
          className="w-4 h-3 object-cover rounded-[2px]" 
        />
      )
    };
  });

  let resolvedPlaceholder = placeholder || (isMobile ? (currentCountry.exampleMobile || currentCountry.mobileMask || "000 000 0000") : (currentCountry.examplePhone || currentCountry.mask || "000 000 0000"));
  if (isFa) {
    resolvedPlaceholder = toPersianDigits(resolvedPlaceholder);
  }

  return (
    <div className="space-y-0.5 w-full min-w-0 font-sans">
      <div
        dir="ltr"
        className={cn(
          "relative flex items-center h-7 w-full min-w-0 rounded-lg border bg-white dark:bg-black transition-colors",
          isInvalid
            ? "border-destructive ring-1 ring-destructive/30"
            : isValid
            ? "border-emerald-500 ring-1 ring-emerald-500/20"
            : "border-input focus-within:border-focus-ring focus-within:ring-1 focus-within:ring-focus-ring",
          disabled && "opacity-60 pointer-events-none",
          className
        )}
      >
        <div className="h-full border-r border-border/50 flex items-center shrink-0">
          <Combobox
            options={options}
            value={countryCode}
            onChange={handleCountryChange}
            disabled={disabled}
            className="h-full border-0 shadow-none bg-transparent w-[100px] px-1 text-[11px] focus-visible:ring-0 focus-visible:border-transparent"
            showSearch={true}
          />
        </div>
        
        <input
          type="tel"
          value={phoneRaw}
          onChange={handlePhoneChange}
          onBlur={() => setTouched(true)}
          disabled={disabled}
          placeholder={resolvedPlaceholder}
          className="h-full text-xs flex-1 min-w-0 bg-transparent border-0 outline-none font-medium px-2 placeholder:text-muted-foreground/50 text-foreground text-left fa-num"
          dir="ltr"
        />
        {isValid && (
          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 mx-2" />
        )}
      </div>
      {isInvalid && (
        <div className="text-[11px] text-destructive flex items-center gap-1 font-medium px-1 pt-0.5">
          <AlertCircle className="size-3 shrink-0" />
          <span>{resolvedErrorText}</span>
        </div>
      )}
      {!isInvalid && isIranLeadingZeroHint && (
        <div className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium px-1 pt-0.5">
          <AlertCircle className="size-3 shrink-0" />
          <span>
            {isFa
              ? "بعد از کد +۹۸ بدون صفر و با ۹ شروع کنید (مثال: ۹۱۲۳۵۶۶۵۴۸)."
              : "After +98, start with 9 without leading zero (e.g. 9123566548)."}
          </span>
        </div>
      )}
    </div>
  );
}

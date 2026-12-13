"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle as CheckCircle2, Circle, Lock, UserPlus, Envelope as Mail, ArrowRight, ArrowLeft, WarningCircle as AlertCircle, CalendarBlank as CalendarIcon, SignIn as LogIn, SpinnerGap as Loader2 } from "@phosphor-icons/react";

import { Link } from "@/i18n/navigation";
import { api } from "@/services";
import {
  ESP_LOCATIONS,
  normalizeWorkLocation,
  toComboboxOptions,
} from "@/modules/admin/data/esp-master-lists";
import {
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
} from "@/config/organization";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logo } from "@/components/brand/logo";
import { AuthCardStage, AuthSuccessState } from "@core/auth-core";
import { PhoneInput } from "@/components/ui/phone-input";
import { isValidInternationalPhone } from "@/lib/countries";
import { cn } from "@/lib/utils";
import { companyEmailRe, normalizeDigits } from "@/lib/validations/auth";

const EMAIL_ALLOWED_RE = /[^a-zA-Z0-9._%+@+-]/g;
const EMAIL_ASCII_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PERSIAN_NAME_STRIP_RE = /[^\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06C0\u06CC\u200C ]/g;
const PERSIAN_NAME_VALID_RE = /^[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06C0\u06CC\u200C ]+$/;
const ENGLISH_NAME_STRIP_RE = /[^a-zA-Z .'-]/g;
const ENGLISH_NAME_VALID_RE = /^[a-zA-Z .'-]+$/;

function normalizeEmailInput(raw: string): string {
  return normalizeDigits(raw)
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .trim()
    .toLowerCase();
}

function isPartialAllowedCorporateDomain(emailStr: string): boolean {
  const atIdx = emailStr.indexOf("@");
  if (atIdx === -1) return true;
  const domainPart = emailStr.slice(atIdx + 1);
  if (!domainPart) return true;
  return (
    "euroslotpars.com".startsWith(domainPart) ||
    "npceram.com".startsWith(domainPart)
  );
}

type EmailCheckStatus = "idle" | "checking" | "available" | "duplicate" | "warning";

export default function RegisterPage() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const isFa = locale === "fa";
  const BackArrow = isFa ? ArrowRight : ArrowLeft;
  const NextArrow = isFa ? ArrowLeft : ArrowRight;

  // Step 1: Credentials (Corporate Email, Password, Confirm Password)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: AdminQuickUserModal Quick Mode fields
  const [fullNameFa, setFullNameFa] = useState("");
  const [fullNameEn, setFullNameEn] = useState("");
  const [mobile, setMobile] = useState("");
  const [joinDate, setJoinDate] = useState<Date | undefined>(() => new Date());
  const [personnelCode, setPersonnelCode] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [department, setDepartment] = useState("مهندسی و طراحی");
  const [jobTitle, setJobTitle] = useState(() => {
    const roles = getOrganizationRoleOptions("مهندسی و طراحی", true);
    return roles[0]?.value || "";
  });
  const [workLocation, setWorkLocation] = useState("factory");

  const [isCheckingContinue, setIsCheckingContinue] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    identifier: string;
    message?: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [identHint, setIdentHint] = useState<string | null>(null);
  const [emailCheck, setEmailCheck] = useState<{
    status: EmailCheckStatus;
    email: string;
    message?: string | null;
  }>({ status: "idle", email: "" });
  const emailCheckSeqRef = useRef(0);
  const [faNameHint, setFaNameHint] = useState<string | null>(null);
  const [enNameHint, setEnNameHint] = useState<string | null>(null);

  // Password validation rules aligned with FastAPI backend DTO
  const reqs = useMemo(
    () => [
      {
        id: "length",
        label: isFa ? "حداقل ۸ کاراکتر" : "At least 8 characters",
        test: (p: string) => p.length >= 8,
      },
      {
        id: "upper",
        label: isFa ? "حرف بزرگ انگلیسی (A-Z)" : "Uppercase letter (A-Z)",
        test: (p: string) => /[A-Z]/.test(p),
      },
      {
        id: "lower",
        label: isFa ? "حرف کوچک انگلیسی (a-z)" : "Lowercase letter (a-z)",
        test: (p: string) => /[a-z]/.test(p),
      },
      {
        id: "number",
        label: isFa ? "شامل عدد (0-9)" : "Includes number (0-9)",
        test: (p: string) => /[0-9]/.test(p),
      },
    ],
    [isFa]
  );

  const passedCount = reqs.filter((req) => req.test(password)).length;
  const isPasswordValid =
    reqs.find((r) => r.id === "length")?.test(password) &&
    reqs.find((r) => r.id === "upper")?.test(password) &&
    reqs.find((r) => r.id === "number")?.test(password);
  const isConfirmValid = Boolean(confirmPassword) && password === confirmPassword;

  const getStrengthMeta = () => {
    if (passedCount <= 1) {
      return {
        label: isFa ? "ضعیف" : "Weak",
        color: "bg-destructive",
        textColor: "text-destructive",
      };
    }
    if (passedCount === 2) {
      return {
        label: isFa ? "متوسط" : "Fair",
        color: "bg-amber-500",
        textColor: "text-amber-500",
      };
    }
    if (passedCount === 3) {
      return {
        label: isFa ? "خوب" : "Good",
        color: "bg-emerald-500",
        textColor: "text-emerald-500",
      };
    }
    return {
      label: isFa ? "قوی و امن" : "Strong & Secure",
      color: "bg-emerald-600",
      textColor: "text-emerald-600 dark:text-emerald-400",
    };
  };

  const strengthMeta = getStrengthMeta();
  const identifierInputRef = useRef<HTMLInputElement | null>(null);

  const corporateDomainWarning = isFa
    ? "فقط ایمیل‌های @euroslotpars.com و @npceram.com مجاز هستند."
    : "Only @euroslotpars.com or @npceram.com corporate emails are accepted.";

  const verifyEmailAvailability = useCallback(
    async (
      cleanEmail: string
    ): Promise<{ available: boolean; duplicate: boolean; message?: string | null }> => {
      const seq = ++emailCheckSeqRef.current;
      setEmailCheck({ status: "checking", email: cleanEmail });
      try {
        const res = await api.auth.checkRegistrationEmail(cleanEmail);
        if (seq !== emailCheckSeqRef.current) {
          return { available: false, duplicate: false };
        }
        if (!res.valid_syntax || !res.is_corporate) {
          const msg =
            res.reason === "non_corporate"
              ? corporateDomainWarning
              : (isFa ? res.message_fa : res.message_en) || corporateDomainWarning;
          setEmailCheck({ status: "warning", email: cleanEmail, message: msg });
          return { available: false, duplicate: false, message: msg };
        }
        if (res.exists || !res.available) {
          const msg =
            (isFa ? res.message_fa : res.message_en) ||
            (isFa
              ? "با این ایمیل قبلاً در سامانه ثبت‌نام شده است."
              : "This email is already registered in the system.");
          setEmailCheck({ status: "duplicate", email: cleanEmail, message: msg });
          return { available: false, duplicate: true, message: msg };
        }
        setEmailCheck({ status: "available", email: cleanEmail, message: null });
        return { available: true, duplicate: false };
      } catch {
        if (seq === emailCheckSeqRef.current) {
          setEmailCheck({ status: "idle", email: cleanEmail });
        }
        return { available: true, duplicate: false };
      }
    },
    [corporateDomainWarning, isFa]
  );

  useEffect(() => {
    const clean = normalizeEmailInput(identifier);
    if (!clean) {
      emailCheckSeqRef.current += 1;
      setEmailCheck({ status: "idle", email: "" });
      return;
    }

    if (!companyEmailRe.test(clean)) {
      emailCheckSeqRef.current += 1;
      const atIdx = clean.indexOf("@");
      const domainPart = atIdx !== -1 ? clean.slice(atIdx + 1) : "";
      if (atIdx !== -1 && domainPart.length >= 2 && !isPartialAllowedCorporateDomain(clean)) {
        setEmailCheck({
          status: "warning",
          email: clean,
          message: corporateDomainWarning,
        });
      } else {
        setEmailCheck((prev) =>
          prev.status === "idle" && prev.email === clean
            ? prev
            : { status: "idle", email: clean }
        );
      }
      return;
    }

    setEmailCheck({ status: "checking", email: clean });
    const timer = window.setTimeout(() => {
      void verifyEmailAvailability(clean);
    }, 280);

    return () => window.clearTimeout(timer);
  }, [identifier, corporateDomainWarning, verifyEmailAvailability]);

  const handleIdentifierBlur = () => {
    const clean = normalizeEmailInput(identifier);
    if (!clean) {
      setEmailCheck({ status: "idle", email: "" });
      return;
    }
    if (!clean.includes("@") || !EMAIL_ASCII_RE.test(clean)) {
      setEmailCheck({
        status: "warning",
        email: clean,
        message: isFa
          ? "لطفاً نشانی ایمیل شرکتی معتبر با حروف انگلیسی وارد کنید."
          : "Please enter a valid corporate email address in English.",
      });
      return;
    }
    if (!companyEmailRe.test(clean)) {
      setEmailCheck({
        status: "warning",
        email: clean,
        message: corporateDomainWarning,
      });
      return;
    }
    if (
      emailCheck.email !== clean ||
      (emailCheck.status !== "available" && emailCheck.status !== "duplicate")
    ) {
      void verifyEmailAvailability(clean);
    }
  };

  const validateStep1 = (): string | null => {
    const cleanIdent = normalizeEmailInput(identifier);
    if (!cleanIdent) {
      return isFa ? "وارد کردن ایمیل شرکتی الزامی است." : "Corporate email is required.";
    }
    if (!cleanIdent.includes("@") || !EMAIL_ASCII_RE.test(cleanIdent)) {
      return isFa
        ? "لطفاً نشانی ایمیل شرکتی معتبر با حروف انگلیسی وارد کنید."
        : "Please enter a valid corporate email address in English.";
    }
    if (!companyEmailRe.test(cleanIdent)) {
      return corporateDomainWarning;
    }
    if (!isPasswordValid) {
      return isFa
        ? "رمز عبور باید حداقل ۸ کاراکتر، شامل یک حرف بزرگ انگلیسی و یک عدد باشد."
        : "Password must be at least 8 characters and include an uppercase letter and a digit.";
    }
    if (!isConfirmValid) {
      return isFa ? "رمز عبور با تکرار آن یکسان نیست." : "Passwords do not match.";
    }
    return null;
  };

  const handleGoToStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCheckingContinue) return;

    const cleanIdent = normalizeEmailInput(identifier);
    const err = validateStep1();
    if (err) {
      if (cleanIdent && !companyEmailRe.test(cleanIdent)) {
        setEmailCheck({ status: "warning", email: cleanIdent, message: err });
      }
      setFormError(err);
      return;
    }

    if (emailCheck.email === cleanIdent && emailCheck.status === "duplicate") {
      setFormError(null);
      identifierInputRef.current?.focus();
      return;
    }

    setFormError(null);
    setIsCheckingContinue(true);
    try {
      const checkRes = await verifyEmailAvailability(cleanIdent);
      if (!checkRes.available) {
        if (checkRes.duplicate || !companyEmailRe.test(cleanIdent)) {
          identifierInputRef.current?.focus();
        } else {
          setFormError(
            checkRes.message ||
              (isFa
                ? "با این ایمیل قبلاً در سامانه ثبت‌نام شده است."
                : "This email is already registered in the system.")
          );
        }
        return;
      }
      setStep(2);
    } finally {
      setIsCheckingContinue(false);
    }
  };

  const validateStep2 = (): string | null => {
    const trimmedFa = fullNameFa.trim();
    if (!trimmedFa) {
      return isFa ? "نام و نام خانوادگی به فارسی الزامی است." : "Persian full name is required.";
    }
    if (
      !PERSIAN_NAME_VALID_RE.test(trimmedFa) ||
      !/[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06C0\u06CC]/.test(trimmedFa)
    ) {
      return isFa
        ? "نام و نام خانوادگی فارسی فقط باید شامل حروف فارسی باشد."
        : "Persian full name must contain only Persian letters.";
    }

    const trimmedEn = fullNameEn.trim();
    if (!trimmedEn) {
      return isFa ? "نام و نام خانوادگی به انگلیسی الزامی است." : "English full name is required.";
    }
    if (!ENGLISH_NAME_VALID_RE.test(trimmedEn) || !/[a-zA-Z]/.test(trimmedEn)) {
      return isFa
        ? "نام و نام خانوادگی انگلیسی فقط باید شامل حروف انگلیسی باشد."
        : "English full name must contain only English letters.";
    }

    const cleanMobile = normalizeDigits(mobile).trim();
    if (!cleanMobile) {
      return isFa ? "شماره موبایل الزامی است." : "Mobile number is required.";
    }
    if (!isValidInternationalPhone(cleanMobile, true)) {
      if (cleanMobile.startsWith("+98") || cleanMobile.startsWith("09") || cleanMobile.startsWith("9")) {
        return isFa
          ? "شماره موبایل ایران بعد از +۹۸ باید با ۹ شروع شود و ۱۰ رقم باشد."
          : "Iran mobile numbers after +98 must start with 9 and be 10 digits.";
      }
      return isFa
        ? "شماره موبایل وارد شده برای کشور انتخابی معتبر نیست."
        : "Invalid mobile number for the selected country.";
    }
    if (!joinDate) {
      return isFa ? "تاریخ شروع به کار الزامی است." : "Join date is required.";
    }

    return null;
  };

  const handleGoToStep3 = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStep2();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setStep(3);
  };

  const handleSubmitFinal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const step1Err = validateStep1();
    if (step1Err) {
      setFormError(step1Err);
      setStep(1);
      return;
    }

    const step2Err = validateStep2();
    if (step2Err) {
      setFormError(step2Err);
      setStep(2);
      return;
    }

    const cleanMobile = normalizeDigits(mobile).trim();
    if (!joinDate) {
      setFormError(isFa ? "تاریخ شروع به کار الزامی است." : "Join date is required.");
      setStep(2);
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const cleanIdent = normalizeEmailInput(identifier);
      const partsFa = fullNameFa.trim().split(/\s+/);
      const partsEn = fullNameEn.trim().split(/\s+/);
      const joinDateIso = joinDate.toISOString().split("T")[0];

      const res = await api.auth.register({
        identifier: cleanIdent,
        email: cleanIdent,
        username: cleanIdent.split("@")[0],
        password,
        confirmPassword,
        fullNameFa: fullNameFa.trim(),
        fullNameEn: fullNameEn.trim(),
        fullName: fullNameEn.trim(),
        firstNameFa: partsFa[0] || "",
        lastNameFa: partsFa.slice(1).join(" ") || partsFa[0] || "",
        firstName: partsEn[0] || "",
        lastName: partsEn.slice(1).join(" ") || partsEn[0] || "",
        mobile: cleanMobile,
        joinDate: joinDateIso,
        personnelCode: normalizeDigits(personnelCode).trim() || undefined,
        nationalId: normalizeDigits(nationalId).trim() || undefined,
        department,
        jobTitle: jobTitle || (isFa ? "کارشناس" : "Specialist"),
        workLocation: normalizeWorkLocation(workLocation),
      });

      setSubmittedInfo({
        identifier: cleanIdent,
        message: res?.message,
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message?: unknown }).message || "")
          : "";
      setFormError(msg || t("errors.invalidForm"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCardStage>
      <Card
        dir={isFa ? "rtl" : "ltr"}
        className={cn(
          "w-full shadow-2xl border-border/50 bg-card/90 dark:bg-card/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shrink-0 transition-all relative overflow-hidden my-auto font-sans",
          step === 2 && !isSuccess
            ? "max-w-[640px]"
            : "max-w-[480px]"
        )}
      >
        {/* Subtle Ambient Radial Glow */}
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full blur-3xl opacity-35 bg-gradient-to-b from-primary/35 to-primary/5" />

        {/* Header */}
        {isSuccess ? (
          <div className="flex justify-center pb-3">
            <div className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20 shadow-xs">
              <Logo className="text-xs sm:text-sm" showText={false} />
            </div>
          </div>
        ) : (
          <CardHeader className="space-y-3 text-center p-0 pb-6">
            <div className="flex justify-center mb-1">
              <div className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20 shadow-xs">
                <Logo className="text-xs sm:text-sm" showText={false} />
              </div>
            </div>
            <div className="space-y-1.5">
              <CardTitle
                className={cn(
                  "text-2xl sm:text-[26px] font-bold text-foreground",
                  isFa ? "tracking-normal" : "tracking-tight"
                )}
              >
                {isFa ? "ساخت اکانت کاربری" : "Create Account"}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                {step === 1
                  ? isFa
                    ? "ایمیل شرکتی و رمز عبور حساب خود را تعیین کنید."
                    : "Enter your corporate email and set your account password."
                  : step === 2
                  ? isFa
                    ? "اطلاعات پایه و هویتی خود را وارد کنید."
                    : "Enter your basic personal and identity details."
                  : isFa
                  ? "اطلاعات سازمانی و محل خدمت خود را مشخص کنید."
                  : "Specify your organizational department, role, and location."}
              </CardDescription>
              {/* 3 minimal step dots directly below title/subtitle */}
              <div
                className="flex items-center justify-center gap-2 pt-1.5"
                aria-label={isFa ? `مرحله ${step} از ۳` : `Step ${step} of 3`}
              >
                {[1, 2, 3].map((s) => {
                  const isActive = step === s;
                  const isCompleted = step > s;
                  return (
                    <span
                      key={s}
                      className={cn(
                        "relative inline-flex items-center justify-center rounded-full transition-all duration-200",
                        isActive
                          ? "size-2 bg-primary"
                          : isCompleted
                          ? "size-1.5 bg-primary/60"
                          : "size-1.5 bg-muted-foreground/25 dark:bg-muted-foreground/30"
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-full bg-primary/30 animate-pulse motion-reduce:animate-none"
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </CardHeader>
        )}

        <CardContent className="p-0">
          <AnimatePresence mode="wait">
            {isSuccess ? (
              <AuthSuccessState
                key="register-success"
                isFa={isFa}
                title={isFa ? "درخواست ساخت اکانت ثبت شد" : "Account Request Submitted"}
                subtitle={
                  isFa
                    ? "پرونده شما با موفقیت به صف بررسی و تأیید مدیر سیستم ارسال گردید."
                    : "Your account request has been sent to the Administrator Review Queue."
                }
                email={submittedInfo?.identifier}
                emailLabel={isFa ? "ایمیل شرکتی ثبت‌شده:" : "Corporate Email:"}
                statusLabel={isFa ? "وضعیت فعلی:" : "Current Status:"}
                statusText={isFa ? "در صف بررسی مدیر سیستم" : "Pending Admin Approval"}
                notice={
                  isFa
                    ? "پس از بررسی و تأیید نهایی مدیر، حساب شما فعال گردیده و تأییدیه و اطلاعات ورود به ایمیل شرکتی شما ارسال خواهد شد."
                    : "After manager review and approval, your account will be activated and confirmation and login details will be sent to your corporate email."
                }
                actions={
                  <div className="space-y-2.5 pt-1">
                    <Button
                      asChild
                      className="w-full h-11 rounded-xl text-sm sm:text-base font-semibold bg-primary text-white hover:opacity-95 shadow-md shadow-primary/20"
                    >
                      <Link href="/login" className="flex items-center justify-center gap-2">
                        <LogIn className="size-4.5" />
                        <span>{t("backToLogin")}</span>
                      </Link>
                    </Button>
                    <Button asChild variant="ghost" className="w-full h-9 rounded-xl text-xs">
                      <Link href="/">
                        <BackArrow className="size-3.5 me-1.5" />
                        <span>{t("backToHome")}</span>
                      </Link>
                    </Button>
                  </div>
                }
              />
            ) : step === 1 ? (
              <motion.form
                key="register-step-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                noValidate
                onSubmit={handleGoToStep2}
                className="space-y-5"
              >
                <div className="space-y-4">
                  {/* Corporate Email */}
                  <div className="space-y-1.5">
                    <Label htmlFor="identifier" className="text-xs sm:text-sm font-medium">
                      {isFa ? "ایمیل شرکتی" : "Corporate Email"}{" "}
                      <span className="text-rose-500 font-bold">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        ref={identifierInputRef}
                        id="identifier"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        dir="ltr"
                        required
                        placeholder="name@euroslotpars.com"
                        value={identifier}
                        onBlur={handleIdentifierBlur}
                        onChange={(e) => {
                          if (formError) setFormError(null);
                          const normalized = normalizeDigits(e.target.value);
                          const filtered = normalized.replace(EMAIL_ALLOWED_RE, "");
                          if (filtered !== normalized) {
                            setIdentHint(
                              isFa
                                ? "فقط حروف انگلیسی، اعداد و کاراکترهای مجاز ایمیل شرکتی پذیرفته می‌شود."
                                : "Only English letters, numbers, and valid email characters are allowed."
                            );
                          } else {
                            setIdentHint(null);
                          }
                          setIdentifier(filtered);
                        }}
                        className={cn(
                          "h-11 sm:h-12 text-sm sm:text-base pl-10 pr-10 text-left font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors auth-input-ltr",
                          emailCheck.status === "duplicate" &&
                            "border-destructive/80 bg-destructive/5 focus:bg-destructive/5 focus-visible:border-destructive focus-visible:ring-destructive/25",
                          emailCheck.status === "warning" &&
                            "border-amber-500/80 bg-amber-500/5 focus:bg-amber-500/5 focus-visible:border-amber-500 focus-visible:ring-amber-500/25",
                          emailCheck.status === "available" &&
                            "border-emerald-500/60 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                        )}
                      />
                      <Mail
                        className={cn(
                          "size-4.5 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none transition-colors",
                          emailCheck.status === "duplicate"
                            ? "text-destructive"
                            : emailCheck.status === "warning"
                            ? "text-amber-500"
                            : emailCheck.status === "available"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground/70"
                        )}
                      />
                      {emailCheck.status !== "idle" && (
                        <div className="absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none">
                          {emailCheck.status === "checking" && (
                            <Loader2 className="size-4.5 animate-spin text-muted-foreground" />
                          )}
                          {emailCheck.status === "available" && (
                            <CheckCircle2 className="size-4.5 text-emerald-500" />
                          )}
                          {emailCheck.status === "duplicate" && (
                            <AlertCircle className="size-4.5 text-destructive" />
                          )}
                          {emailCheck.status === "warning" && (
                            <AlertCircle className="size-4.5 text-amber-500" />
                          )}
                        </div>
                      )}
                    </div>
                    {emailCheck.status === "duplicate" && emailCheck.message ? (
                      <div className="text-xs font-medium text-destructive bg-destructive/10 px-3 py-2 rounded-xl border border-destructive/20 flex items-center gap-2">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>{emailCheck.message}</span>
                      </div>
                    ) : emailCheck.status === "warning" && emailCheck.message ? (
                      <div className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-2 rounded-xl border border-amber-500/25 flex items-center gap-2">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>{emailCheck.message}</span>
                      </div>
                    ) : identHint ? (
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                        <AlertCircle className="size-3.5 shrink-0" />
                        <span>{identHint}</span>
                      </p>
                    ) : null}
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-xs sm:text-sm font-medium">
                      {t("password")} <span className="text-rose-500 font-bold">*</span>
                    </Label>
                    <div className="relative">
                      <PasswordInput
                        id="password"
                        placeholder={isFa ? "حداقل ۸ کاراکتر" : "Min 8 characters"}
                        autoComplete="new-password"
                        dir="ltr"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-11 sm:h-12 text-sm sm:text-base pl-10 pr-10 text-left font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors auth-input-ltr"
                      />
                      <Lock className="size-4.5 text-muted-foreground/70 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword" className="text-xs sm:text-sm font-medium">
                      {t("confirmPassword")} <span className="text-rose-500 font-bold">*</span>
                    </Label>
                    <div className="relative">
                      <PasswordInput
                        id="confirmPassword"
                        placeholder={isFa ? "تکرار رمز عبور" : "Confirm password"}
                        autoComplete="new-password"
                        dir="ltr"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={cn(
                          "h-11 sm:h-12 text-sm sm:text-base pl-10 pr-10 text-left font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors auth-input-ltr",
                          isConfirmValid &&
                            "border-emerald-500 bg-emerald-500/5 focus:bg-emerald-500/5 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/25 dark:border-emerald-500/80 dark:bg-emerald-500/10",
                          Boolean(confirmPassword) &&
                            password !== confirmPassword &&
                            "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                        )}
                      />
                      <Lock
                        className={cn(
                          "size-4.5 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none transition-colors",
                          isConfirmValid
                            ? "text-emerald-600 dark:text-emerald-400"
                            : Boolean(confirmPassword) && password !== confirmPassword
                            ? "text-destructive"
                            : "text-muted-foreground/70"
                        )}
                      />
                    </div>
                  </div>

                  {(isConfirmValid || (confirmPassword && password !== confirmPassword)) && (
                    <p
                      className={cn(
                        "text-xs font-medium flex items-center gap-1.5 -mt-1.5",
                        isConfirmValid
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-destructive"
                      )}
                    >
                      {isConfirmValid ? (
                        <>
                          <CheckCircle2 className="size-3.5 shrink-0" />
                          <span>{isFa ? "رمز عبور مطابقت دارد." : "Passwords match."}</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="size-3.5 shrink-0" />
                          <span>{t("passwordsDoNotMatch")}</span>
                        </>
                      )}
                    </p>
                  )}

                  {/* Compact Password Strength Meter */}
                  <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground font-medium">
                        {t("passwordStrength")}
                      </span>
                      <span className={cn("font-bold", strengthMeta.textColor)}>
                        {strengthMeta.label}
                      </span>
                    </div>
                    <div className="flex gap-1.5 h-1 w-full">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "flex-1 rounded-full transition-all duration-300",
                            idx < passedCount ? strengthMeta.color : "bg-border/60"
                          )}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px]">
                      {reqs.map((req) => {
                        const passed = req.test(password);
                        return (
                          <div
                            key={req.id}
                            className={cn(
                              "flex items-center gap-1.5 transition-colors",
                              passed
                                ? "text-emerald-600 dark:text-emerald-400 font-medium"
                                : "text-muted-foreground"
                            )}
                          >
                            {passed ? (
                              <CheckCircle2 className="size-3 shrink-0 text-emerald-500" />
                            ) : (
                              <Circle className="size-3 shrink-0 opacity-40" />
                            )}
                            <span>{req.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {formError &&
                  !(
                    (emailCheck.status === "duplicate" || emailCheck.status === "warning") &&
                    emailCheck.message === formError
                  ) && (
                  <div className="text-xs sm:text-sm font-medium text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20 flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <Button
                    type="submit"
                    disabled={isCheckingContinue}
                    className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold rounded-xl bg-primary text-white hover:opacity-95 shadow-md shadow-primary/20 transition-all cursor-pointer flex items-center justify-center gap-2 border-0"
                  >
                    {isCheckingContinue ? (
                      <>
                        <Loader2 className="size-4.5 animate-spin" />
                        <span>{isFa ? "در حال بررسی ایمیل..." : "Verifying email..."}</span>
                      </>
                    ) : (
                      <>
                        <span>{isFa ? "ادامه: اطلاعات پایه" : "Continue: Basic Identity"}</span>
                        <NextArrow className="size-4.5" />
                      </>
                    )}
                  </Button>
                </div>
              </motion.form>
            ) : step === 2 ? (
              <motion.form
                key="register-step-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                noValidate
                onSubmit={handleGoToStep3}
                className="space-y-5"
              >
                <div className="space-y-4">
                  {/* Row 1: Identity Names (Persian + English) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                        <span>{isFa ? "نام و نام خانوادگی (فارسی)" : "Full Name (Persian)"}</span>
                        <span className="text-rose-500 font-bold">*</span>
                      </Label>
                      <Input
                        value={fullNameFa}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const filtered = raw.replace(PERSIAN_NAME_STRIP_RE, "");
                          if (filtered !== raw) {
                            setFaNameHint(
                              isFa
                                ? "در این فیلد فقط حروف فارسی مجاز است."
                                : "Only Persian letters are allowed in this field."
                            );
                          } else {
                            setFaNameHint(null);
                          }
                          setFullNameFa(filtered);
                        }}
                        dir="rtl"
                        placeholder={isFa ? "مثلاً: علیرضا حسینی" : "علیرضا حسینی"}
                        required
                        disabled={isSubmitting}
                        className="h-11 sm:h-12 text-sm sm:text-base px-3.5 font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors text-right"
                      />
                      {faNameHint && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                          <AlertCircle className="size-3.5 shrink-0" />
                          <span>{faNameHint}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                        <span>{isFa ? "نام و نام خانوادگی (انگلیسی)" : "Full Name (English)"}</span>
                        <span className="text-rose-500 font-bold">*</span>
                      </Label>
                      <Input
                        value={fullNameEn}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const filtered = raw.replace(ENGLISH_NAME_STRIP_RE, "");
                          if (filtered !== raw) {
                            setEnNameHint(
                              isFa
                                ? "در این فیلد فقط حروف انگلیسی مجاز است."
                                : "Only English letters are allowed in this field."
                            );
                          } else {
                            setEnNameHint(null);
                          }
                          setFullNameEn(filtered);
                        }}
                        placeholder="e.g. Alireza Hosseini"
                        dir="ltr"
                        required
                        disabled={isSubmitting}
                        className="h-11 sm:h-12 text-sm sm:text-base px-3.5 font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors text-left"
                      />
                      {enNameHint && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                          <AlertCircle className="size-3.5 shrink-0" />
                          <span>{enNameHint}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Contact & National ID */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                        <span>{isFa ? "شماره موبایل" : "Mobile Number"}</span>
                        <span className="text-rose-500 font-bold">*</span>
                      </Label>
                      <PhoneInput
                        value={mobile}
                        onChange={setMobile}
                        isMobile={true}
                        disabled={isSubmitting}
                        className="h-11 sm:h-12 rounded-xl border-border/60 bg-background/60 focus-within:bg-background [&_input]:text-sm sm:[&_input]:text-base [&_input]:font-normal"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                        <span>{isFa ? "کد ملی (اختیاری)" : "National ID (Optional)"}</span>
                      </Label>
                      <Input
                        value={nationalId}
                        onChange={(e) => setNationalId(e.target.value)}
                        placeholder="0012345678"
                        dir="ltr"
                        maxLength={10}
                        disabled={isSubmitting}
                        className="h-11 sm:h-12 text-sm sm:text-base px-3.5 rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors text-left font-sans tabular-nums fa-num"
                      />
                    </div>
                  </div>

                  {/* Row 3: Join Date & Personnel Code */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1.5">
                        <CalendarIcon className="size-3.5 text-primary" />
                        <span>{isFa ? "تاریخ شروع به کار" : "Join Date"}</span>
                        <span className="text-rose-500 font-bold">*</span>
                      </Label>
                      <DatePicker
                        value={joinDate}
                        onChange={(d) => setJoinDate(d)}
                        size="lg"
                        disabled={isSubmitting}
                        placeholder={isFa ? "انتخاب تاریخ" : "Select date"}
                        triggerClassName="h-11 sm:h-12 text-sm sm:text-base px-3.5 font-normal rounded-xl border-border/60 bg-background/60 hover:bg-background shadow-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                        <span>{isFa ? "کد پرسنلی (اختیاری)" : "Personnel Code (Optional)"}</span>
                      </Label>
                      <Input
                        value={personnelCode}
                        onChange={(e) => setPersonnelCode(e.target.value)}
                        placeholder="ESP-739"
                        dir="ltr"
                        disabled={isSubmitting}
                        className="h-11 sm:h-12 text-sm sm:text-base px-3.5 rounded-xl border-border/60 bg-background/60 focus:bg-background transition-colors text-left font-sans tabular-nums fa-num"
                      />
                    </div>
                  </div>
                </div>

                {formError &&
                  !(
                    (emailCheck.status === "duplicate" || emailCheck.status === "warning") &&
                    emailCheck.message === formError
                  ) && (
                  <div className="text-xs sm:text-sm font-medium text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20 flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setFormError(null);
                      setStep(1);
                    }}
                    disabled={isSubmitting}
                    className="h-11 sm:h-12 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer flex items-center gap-1.5"
                  >
                    <BackArrow className="size-4" />
                    <span>{isFa ? "مرحله قبل" : "Back"}</span>
                  </Button>

                  <Button
                    type="submit"
                    className="flex-1 h-11 sm:h-12 text-sm sm:text-base font-semibold rounded-xl bg-primary text-white hover:opacity-95 shadow-md shadow-primary/20 transition-all cursor-pointer flex items-center justify-center gap-2 border-0"
                  >
                    <span>{isFa ? "ادامه: اطلاعات سازمانی" : "Continue: Organization"}</span>
                    <NextArrow className="size-4.5" />
                  </Button>
                </div>
              </motion.form>
            ) : (
              <motion.form
                key="register-step-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                noValidate
                onSubmit={handleSubmitFinal}
                className="space-y-5"
              >
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                      <span>{isFa ? "دپارتمان سازمانی" : "Department"}</span>
                      <span className="text-rose-500 font-bold">*</span>
                    </Label>
                    <Combobox
                      options={getOrganizationDepartmentOptions(isFa)}
                      value={department}
                      onChange={(val) => {
                        setDepartment(val);
                        const roles = getOrganizationRoleOptions(val, isFa);
                        if (roles.length > 0 && !roles.some((r) => r.value === jobTitle)) {
                          setJobTitle(roles[0].value);
                        }
                      }}
                      allowClear={false}
                      size="lg"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-11 sm:h-12 text-sm sm:text-base px-3.5 font-normal rounded-xl border-border/60 bg-background/60 hover:bg-background shadow-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                      <span>{isFa ? "عنوان شغلی / سمت" : "Job Title"}</span>
                      <span className="text-rose-500 font-bold">*</span>
                    </Label>
                    <Combobox
                      options={getOrganizationRoleOptions(department, isFa)}
                      value={jobTitle}
                      onChange={(val) => setJobTitle(val)}
                      allowClear={false}
                      size="lg"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-11 sm:h-12 text-sm sm:text-base px-3.5 font-normal rounded-xl border-border/60 bg-background/60 hover:bg-background shadow-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium text-foreground inline-flex items-center gap-1">
                      <span>{isFa ? "محل خدمت (لوکیشن)" : "Work Location"}</span>
                      <span className="text-rose-500 font-bold">*</span>
                    </Label>
                    <Combobox
                      options={toComboboxOptions(ESP_LOCATIONS, isFa)}
                      value={normalizeWorkLocation(workLocation)}
                      onChange={(val) => setWorkLocation(val)}
                      allowClear={false}
                      size="lg"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-11 sm:h-12 text-sm sm:text-base px-3.5 font-normal rounded-xl border-border/60 bg-background/60 hover:bg-background shadow-none"
                    />
                  </div>
                </div>

                {formError &&
                  !(
                    (emailCheck.status === "duplicate" || emailCheck.status === "warning") &&
                    emailCheck.message === formError
                  ) && (
                  <div className="text-xs sm:text-sm font-medium text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20 flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setFormError(null);
                      setStep(2);
                    }}
                    disabled={isSubmitting}
                    className="h-11 sm:h-12 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer flex items-center gap-1.5"
                  >
                    <BackArrow className="size-4" />
                    <span>{isFa ? "مرحله قبل" : "Back"}</span>
                  </Button>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 h-11 sm:h-12 text-sm sm:text-base font-semibold rounded-xl bg-primary text-white hover:opacity-95 shadow-md shadow-primary/20 transition-all cursor-pointer flex items-center justify-center gap-2 border-0"
                  >
                    <UserPlus className="size-4.5" />
                    <span>
                      {isSubmitting
                        ? isFa
                          ? "در حال ثبت درخواست..."
                          : "Submitting request..."
                        : isFa
                        ? "ثبت و ارسال برای تأیید مدیر"
                        : "Submit Account Request"}
                    </span>
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {!isSuccess && (
            <div className="pt-2.5 mt-4 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between text-xs sm:text-sm gap-3">
              <Link
                href="/"
                className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 font-medium"
              >
                <BackArrow className="size-3.5" /> {t("backToHome")}
              </Link>
              <div>
                <span className="text-muted-foreground">{t("haveAccount")}</span>{" "}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                  {t("login")}
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </AuthCardStage>
  );
}

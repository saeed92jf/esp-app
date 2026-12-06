"use client";

import { useState, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  Circle,
  Lock,
  UserPlus,
  Mail,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Calendar as CalendarIcon,
  ShieldCheck,
  Clock,
  LogIn,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { api } from "@/services";
import {
  ESP_LOCATIONS,
  ESP_CONTRACT_TYPES,
  ESP_EMPLOYMENT_STATUSES,
  normalizeWorkLocation,
  normalizeContractType,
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
import { AuthCardStage, AuthRobotMascot } from "@core/auth-core";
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

export default function RegisterPage() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const isFa = locale === "fa";
  const BackArrow = isFa ? ArrowRight : ArrowLeft;
  const NextArrow = isFa ? ArrowLeft : ArrowRight;

  // Step 1: Credentials (Email or Username, Password, Confirm Password)
  const [step, setStep] = useState<1 | 2>(1);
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
  const [contractType, setContractType] = useState("تمام وقت");
  const [employmentStatus, setEmploymentStatus] = useState("فعال");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    identifier: string;
    message?: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [identHint, setIdentHint] = useState<string | null>(null);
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

  const validateStep1 = (): string | null => {
    const cleanIdent = normalizeDigits(identifier).trim().toLowerCase();
    if (!cleanIdent) {
      return isFa ? "وارد کردن ایمیل شرکتی الزامی است." : "Corporate email is required.";
    }
    if (!cleanIdent.includes("@") || !EMAIL_ASCII_RE.test(cleanIdent)) {
      return isFa
        ? "لطفاً نشانی ایمیل شرکتی معتبر با حروف انگلیسی وارد کنید."
        : "Please enter a valid corporate email address in English.";
    }
    if (!companyEmailRe.test(cleanIdent)) {
      return isFa
        ? "ساخت اکانت فقط با ایمیل شرکتی (@euroslotpars.com یا @npceram.com) امکان‌پذیر است؛ پس از تأیید مدیر، رمز عبور به این ایمیل ارسال می‌شود."
        : "Registration is restricted to corporate emails (@euroslotpars.com or @npceram.com); your credentials will be sent here after approval.";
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

  const handleGoToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStep1();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setStep(2);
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

    const trimmedFa = fullNameFa.trim();
    if (!trimmedFa) {
      setFormError(isFa ? "نام و نام خانوادگی به فارسی الزامی است." : "Persian full name is required.");
      return;
    }
    if (
      !PERSIAN_NAME_VALID_RE.test(trimmedFa) ||
      !/[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06C0\u06CC]/.test(trimmedFa)
    ) {
      setFormError(
        isFa
          ? "نام و نام خانوادگی فارسی فقط باید شامل حروف فارسی باشد."
          : "Persian full name must contain only Persian letters."
      );
      return;
    }

    const trimmedEn = fullNameEn.trim();
    if (!trimmedEn) {
      setFormError(isFa ? "نام و نام خانوادگی به انگلیسی الزامی است." : "English full name is required.");
      return;
    }
    if (!ENGLISH_NAME_VALID_RE.test(trimmedEn) || !/[a-zA-Z]/.test(trimmedEn)) {
      setFormError(
        isFa
          ? "نام و نام خانوادگی انگلیسی فقط باید شامل حروف انگلیسی باشد."
          : "English full name must contain only English letters."
      );
      return;
    }

    const cleanMobile = normalizeDigits(mobile).trim();
    if (!cleanMobile) {
      setFormError(isFa ? "شماره موبایل الزامی است." : "Mobile number is required.");
      return;
    }
    if (!isValidInternationalPhone(cleanMobile, true)) {
      setFormError(
        isFa
          ? "شماره موبایل وارد شده برای کشور انتخابی معتبر نیست."
          : "Invalid mobile number for the selected country."
      );
      return;
    }
    if (!joinDate) {
      setFormError(isFa ? "تاریخ شروع به کار الزامی است." : "Join date is required.");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const cleanIdent = normalizeDigits(identifier).trim().toLowerCase();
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
        contractType: normalizeContractType(contractType),
        employmentStatus,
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
    <AuthCardStage
      maxWidthClass={step === 2 && !isSuccess ? "max-w-[980px]" : "max-w-[880px]"}
      illustration={
        <AuthRobotMascot
          variant="register"
          isFa={isFa}
          message={
            isSuccess
              ? isFa
                ? "ایول! درخواستت ثبت شد!"
                : "Woohoo! Request submitted!"
              : step === 2
              ? isFa
                ? "فقط یه قدم دیگه مونده!"
                : "Almost there! One last step!"
              : isFa
              ? "بزن بریم اکانتت رو بسازیم!"
              : "Let's build your account!"
          }
        />
      }
    >
      <Card
        className={cn(
          "w-full shadow-2xl border-border/50 bg-card/90 dark:bg-card/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shrink-0 transition-all relative overflow-hidden order-2 lg:order-1",
          step === 2 && !isSuccess ? "max-w-[600px]" : "max-w-[475px]"
        )}
      >
        {/* Subtle Ambient Radial Glow */}
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full blur-3xl opacity-30 bg-gradient-to-b from-primary/30 to-indigo-500/10" />

        {/* Header */}
        <CardHeader className="space-y-3 text-center p-0 pb-5">
          <div className="flex justify-center mb-1">
            <div className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20 shadow-xs">
              <Logo className="text-xs sm:text-sm" showText={false} />
            </div>
          </div>
          <div className="space-y-1.5">
            <CardTitle className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-foreground">
              {isSuccess
                ? isFa
                  ? "درخواست ساخت اکانت ثبت شد"
                  : "Account Request Submitted"
                : isFa
                ? "ساخت اکانت کاربری"
                : "Create Account"}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
              {isSuccess
                ? isFa
                  ? "اطلاعات شما برای بررسی و تأیید نهایی به بخش درخواست‌های مدیر ارسال گردید."
                  : "Your account request has been sent to the Administrator Review Queue."
                : step === 1
                ? isFa
                  ? "مرحله اول: ایمیل شرکتی و رمز عبور حساب خود را تعیین کنید."
                  : "Step 1: Enter your corporate email and set your account password."
                : isFa
                ? "مرحله دوم: اطلاعات پایه هویتی و سازمانی (حالت سریع)"
                : "Step 2: Complete your basic identity and organizational details."}
            </CardDescription>
          </div>

          {/* 2-Step Progress Indicator */}
          {!isSuccess && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <div
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all",
                  step === 1
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                )}
              >
                {step > 1 ? <CheckCircle2 className="size-3.5" /> : <span className="tabular-nums">1</span>}
                <span>{isFa ? "حساب و رمز عبور" : "Credentials"}</span>
              </div>
              <div className="w-6 h-px bg-border" />
              <div
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all",
                  step === 2
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-muted/50 text-muted-foreground border-border/60"
                )}
              >
                <span className="tabular-nums">2</span>
                <span>{isFa ? "اطلاعات پرسنلی" : "Quick Details"}</span>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          <AnimatePresence mode="wait">
            {isSuccess ? (
              <motion.div
                key="register-success"
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="space-y-5 text-center py-4"
              >
                <div className="size-16 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-xs mx-auto">
                  <ShieldCheck className="size-8 stroke-[2.2]" />
                </div>

                <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 text-xs sm:text-sm space-y-2.5 text-start">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/40">
                    <span className="text-muted-foreground">
                      {isFa ? "ایمیل شرکتی ثبت‌شده:" : "Corporate Email:"}
                    </span>
                    <span className="font-mono font-bold text-primary" dir="ltr">
                      {submittedInfo?.identifier}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {isFa ? "وضعیت فعلی:" : "Current Status:"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                      <Clock className="size-3.5" />
                      <span>{isFa ? "در صف بررسی مدیر سیستم" : "Pending Admin Approval"}</span>
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                    {isFa
                      ? "درخواست ساخت اکانت با موفقیت ثبت شد. پس از بررسی و تأیید نهایی مدیر، حساب شما فعال گردیده و تأییدیه و اطلاعات ورود به ایمیل شرکتی شما ارسال خواهد شد."
                      : "Your account request has been submitted successfully. After manager review and approval, your account will be activated and confirmation and login details will be sent to your corporate email."}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <Button
                    asChild
                    className="w-full h-11 rounded-xl text-sm font-semibold shadow-md shadow-primary/20"
                  >
                    <Link href="/login" className="flex items-center justify-center gap-2">
                      <LogIn className="size-4" />
                      <span>{t("backToLogin")}</span>
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" className="w-full h-10 rounded-xl text-xs">
                    <Link href="/">
                      <BackArrow className="size-3.5 me-1.5" />
                      <span>{t("backToHome")}</span>
                    </Link>
                  </Button>
                </div>
              </motion.div>
            ) : step === 1 ? (
              <motion.form
                key="register-step-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                noValidate
                onSubmit={handleGoToStep2}
                className="space-y-4"
              >
                {/* Corporate Email */}
                <div className="space-y-1.5">
                  <Label htmlFor="identifier" className="text-xs sm:text-sm font-medium">
                    {isFa ? "ایمیل شرکتی" : "Corporate Email"}{" "}
                    <span className="text-rose-500 font-bold">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="identifier"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      dir="ltr"
                      required
                      placeholder="name@euroslotpars.com"
                      value={identifier}
                      onChange={(e) => {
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
                      className="h-11 text-sm ps-10 pe-3 font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background text-left"
                    />
                    <Mail className="size-4.5 text-muted-foreground/70 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {isFa
                      ? "فقط ایمیل شرکتی (@euroslotpars.com یا @npceram.com) مجاز است؛ پس از تأیید، رمز عبور به این ایمیل ارسال می‌شود."
                      : "Only corporate emails (@euroslotpars.com or @npceram.com) are accepted; your password will be emailed here after approval."}
                  </p>
                  {identHint && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <span>{identHint}</span>
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs sm:text-sm font-medium">
                    {t("password")} <span className="text-rose-500 font-bold">*</span>
                  </Label>
                  <div className="relative">
                    <PasswordInput
                      id="password"
                      placeholder={isFa ? "رمز عبور (حداقل ۸ کاراکتر)" : "Password (min 8 chars)"}
                      autoComplete="new-password"
                      dir="ltr"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 text-sm ps-10 pe-10 font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background text-left"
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
                      placeholder={isFa ? "تکرار رمز عبور" : "Confirm Password"}
                      autoComplete="new-password"
                      dir="ltr"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={cn(
                        "h-11 text-sm ps-10 pe-10 font-sans rounded-xl border-border/60 bg-background/60 focus:bg-background text-left transition-colors",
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
                  {isConfirmValid && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      <span>{isFa ? "رمز عبور مطابقت دارد." : "Passwords match."}</span>
                    </p>
                  )}
                  {confirmPassword && password !== confirmPassword && (
                    <p className="text-[11px] text-destructive font-medium flex items-center gap-1">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <span>{t("passwordsDoNotMatch")}</span>
                    </p>
                  )}
                </div>

                {/* Password Strength Meter */}
                <div className="rounded-2xl border border-border/60 bg-muted/30 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">
                      {t("passwordStrength")}
                    </span>
                    <span className={cn("font-bold text-xs", strengthMeta.textColor)}>
                      {strengthMeta.label}
                    </span>
                  </div>
                  <div className="flex gap-1.5 h-1.5 w-full">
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
                  <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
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
                            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                          ) : (
                            <Circle className="size-3.5 shrink-0 opacity-40" />
                          )}
                          <span>{req.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <div className="text-xs font-medium text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20 flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 text-sm font-semibold rounded-xl shadow-md shadow-primary/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{isFa ? "مرحله بعد: تکمیل اطلاعات پایه" : "Next: Basic Details"}</span>
                  <NextArrow className="size-4" />
                </Button>

                {/* Bottom Links */}
                <div className="pt-2 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between text-xs gap-2">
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
              </motion.form>
            ) : (
              <motion.form
                key="register-step-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleSubmitFinal}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* 1. Full Name FA (Mandatory - Persian Only) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "نام و نام خانوادگی (فارسی)" : "Full Name (Persian)"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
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
                      placeholder={isFa ? "مثلاً: علیرضا حسینی" : "e.g. علیرضا حسینی"}
                      required
                      disabled={isSubmitting}
                      className="h-9 text-xs rounded-xl bg-background border-border/60 text-right"
                    />
                    {faNameHint && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3 shrink-0" />
                        <span>{faNameHint}</span>
                      </p>
                    )}
                  </div>

                  {/* 2. Full Name EN (Mandatory - English Only) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "نام و نام خانوادگی (انگلیسی)" : "Full Name (English)"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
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
                      className="h-9 text-xs rounded-xl bg-background border-border/60 text-left"
                    />
                    {enNameHint && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3 shrink-0" />
                        <span>{enNameHint}</span>
                      </p>
                    )}
                  </div>

                  {/* 3. Mobile Number (Mandatory - Country Code + Validation) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "شماره موبایل" : "Mobile Number"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
                    </Label>
                    <PhoneInput
                      value={mobile}
                      onChange={setMobile}
                      isMobile={true}
                      disabled={isSubmitting}
                      className="h-9 rounded-xl bg-background border-border/60"
                    />
                  </div>

                  {/* 4. Join Date (Mandatory - DatePicker) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="size-3 text-primary" />
                        <span>{isFa ? "تاریخ شروع به کار (Join Date)" : "Join Date"}</span>
                      </span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
                    </Label>
                    <DatePicker
                      value={joinDate}
                      onChange={(d) => setJoinDate(d)}
                      size="sm"
                      disabled={isSubmitting}
                      placeholder={isFa ? "انتخاب تاریخ" : "Select date"}
                      triggerClassName="h-9 text-xs rounded-xl bg-background border-border/60"
                    />
                  </div>

                  {/* 5. Personnel Code */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                      {isFa ? "کد پرسنلی (در صورت داشتن)" : "Personnel Code (Optional)"}
                    </Label>
                    <Input
                      value={personnelCode}
                      onChange={(e) => setPersonnelCode(e.target.value)}
                      placeholder="ESP-739"
                      dir="ltr"
                      disabled={isSubmitting}
                      className="h-9 text-xs rounded-xl bg-background border-border/60 text-left font-sans tabular-nums fa-num"
                    />
                  </div>

                  {/* 6. National ID */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                      {isFa ? "کد ملی" : "National ID"}
                    </Label>
                    <Input
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                      placeholder="0012345678"
                      dir="ltr"
                      maxLength={10}
                      disabled={isSubmitting}
                      className="h-9 text-xs rounded-xl bg-background border-border/60 text-left font-sans tabular-nums fa-num"
                    />
                  </div>

                  {/* 7. Department */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "دپارتمان سازمانی" : "Department"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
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
                      size="sm"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
                    />
                  </div>

                  {/* 8. Job Title */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "عنوان شغلی / سمت" : "Job Title"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
                    </Label>
                    <Combobox
                      options={getOrganizationRoleOptions(department, isFa)}
                      value={jobTitle}
                      onChange={(val) => setJobTitle(val)}
                      allowClear={false}
                      size="sm"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
                    />
                  </div>

                  {/* 9. Work Location */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "محل خدمت (لوکیشن)" : "Work Location"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
                    </Label>
                    <Combobox
                      options={toComboboxOptions(ESP_LOCATIONS, isFa)}
                      value={normalizeWorkLocation(workLocation)}
                      onChange={(val) => setWorkLocation(val)}
                      allowClear={false}
                      size="sm"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
                    />
                  </div>

                  {/* 10. Contract Type */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "نوع قرارداد" : "Contract Type"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
                    </Label>
                    <Combobox
                      options={toComboboxOptions(ESP_CONTRACT_TYPES, isFa)}
                      value={normalizeContractType(contractType)}
                      onChange={(val) => setContractType(val)}
                      allowClear={false}
                      size="sm"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
                    />
                  </div>

                  {/* 11. Employment Status */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{isFa ? "وضعیت همکاری" : "Employment Status"}</span>
                      <span className="text-rose-500 text-[11px] font-bold">*</span>
                    </Label>
                    <Combobox
                      options={toComboboxOptions(ESP_EMPLOYMENT_STATUSES, isFa)}
                      value={employmentStatus}
                      onChange={(val) => setEmploymentStatus(val)}
                      allowClear={false}
                      size="sm"
                      disabled={isSubmitting}
                      triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
                    />
                  </div>
                </div>

                {formError && (
                  <div className="text-xs font-medium text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20 flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setFormError(null);
                      setStep(1);
                    }}
                    disabled={isSubmitting}
                    className="h-11 px-4 rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                  >
                    <BackArrow className="size-3.5" />
                    <span>{isFa ? "مرحله قبل" : "Back"}</span>
                  </Button>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 h-11 text-sm font-semibold rounded-xl shadow-md shadow-primary/20 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <UserPlus className="size-4" />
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
        </CardContent>
      </Card>
    </AuthCardStage>
  );
}

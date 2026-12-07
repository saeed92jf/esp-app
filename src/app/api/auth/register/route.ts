// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServerNotification } from "@/lib/server/notifications-store";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { hashPasswordPbkdf2 } from "@/lib/server/password-utils";
import {
  getServerAdminUsers,
  getServerAdminRequests,
  createServerAdminRequest,
} from "@/lib/server/admin-store";
import { companyEmailRe, normalizeDigits } from "@/lib/validations/auth";

function normalizeEmailValue(raw: unknown): string {
  const normalized = normalizeDigits(String(raw || ""))
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .trim()
    .toLowerCase();
  return normalized.startsWith("mailto:") ? normalized.slice(7).trim() : normalized;
}

function extractRecordEmails(record: any): Set<string> {
  const found = new Set<string>();
  if (!record || typeof record !== "object") return found;
  const emailKeys = ["email", "workEmail", "secondaryEmail", "userEmail", "corporateEmail"];
  for (const key of emailKeys) {
    const val = normalizeEmailValue(record[key]);
    if (val && val.includes("@")) found.add(val);
  }
  const uname = normalizeEmailValue(record.username);
  if (uname && uname.includes("@")) found.add(uname);
  for (const nestedKey of ["user", "personal", "contact"]) {
    const nested = record[nestedKey];
    if (nested && typeof nested === "object") {
      for (const key of emailKeys) {
        const val = normalizeEmailValue(nested[key]);
        if (val && val.includes("@")) found.add(val);
      }
    }
  }
  return found;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawEmail = normalizeEmailValue(body?.email || body?.identifier || "");

    if (!rawEmail) {
      return NextResponse.json(
        {
          error_code: "CORPORATE_EMAIL_REQUIRED",
          message: "وارد کردن ایمیل شرکتی الزامی است.",
        },
        { status: 422 }
      );
    }

    if (!rawEmail.includes("@") || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "فرمت ایمیل وارد شده نامعتبر است؛ لطفاً ایمیل شرکتی معتبر وارد کنید.",
        },
        { status: 422 }
      );
    }

    if (!companyEmailRe.test(rawEmail)) {
      return NextResponse.json(
        {
          error_code: "CORPORATE_EMAIL_REQUIRED",
          message: "فقط ایمیل‌های شرکتی @euroslotpars.com و @npceram.com مجاز هستند.",
        },
        { status: 422 }
      );
    }

    const password = String(body?.password || "");
    const confirmPassword = String(body?.confirmPassword || body?.confirm_password || password);
    if (
      !password ||
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "رمز عبور باید حداقل ۸ کاراکتر و شامل حرف بزرگ انگلیسی و عدد باشد.",
        },
        { status: 422 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json(
        { error_code: "VALIDATION_ERROR", message: "رمز عبور با تکرار آن مطابقت ندارد." },
        { status: 422 }
      );
    }

    // 1. Forward to FastAPI backend first; preserve backend 4xx validation/conflict responses directly
    try {
      const remoteRes = await fetch(`${BACKEND_API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });

      const remoteData = await remoteRes.json().catch(() => ({}));
      if (remoteRes.ok || (remoteRes.status >= 400 && remoteRes.status < 500)) {
        return NextResponse.json(remoteData, { status: remoteRes.status });
      }
    } catch (fetchErr) {
      console.warn("FastAPI register call failed or timed out:", fetchErr);
    }

    // 2. Resilient fallback when backend service is unreachable
    const email = rawEmail;
    const username = String(body?.username || rawEmail.split("@")[0])
      .trim()
      .toLowerCase();
    const isNpceram = email.endsWith("@npceram.com");

    const { data: users } = getServerAdminUsers();
    const existingUser = users.find((u) => {
      const emails = extractRecordEmails(u);
      if (u.id === "u-saeed") emails.add("s.jalili@euroslotpars.com");
      return emails.has(email);
    });
    if (existingUser) {
      return NextResponse.json(
        {
          error_code: "CONFLICT",
          message:
            "با این ایمیل قبلاً در سامانه ثبت‌نام شده است. هر ایمیل فقط یک‌بار می‌تواند ثبت شود؛ لطفاً وارد حساب خود شوید.",
        },
        { status: 409 }
      );
    }

    const { data: existingReqs } = getServerAdminRequests();
    const alreadyPending = existingReqs.find((r) => {
      const reqType = String((r as any)?.requestType || "").trim().toLowerCase();
      const reqStatus = String(r.status || "").trim().toLowerCase();
      if (reqType === "module_access" || reqStatus === "rejected" || reqStatus === "cancelled") {
        return false;
      }
      return extractRecordEmails(r).has(email);
    });
    if (alreadyPending) {
      return NextResponse.json(
        {
          error_code: "CONFLICT",
          message:
            "با این ایمیل قبلاً ثبت‌نام شده و درخواست آن در صف بررسی مدیر سیستم قرار دارد.",
        },
        { status: 409 }
      );
    }

    const fullNameFa = String(body?.fullNameFa || "").trim();
    const fullNameEn = String(body?.fullNameEn || body?.fullName || "").trim();
    const displayName = fullNameFa || fullNameEn || username;
    const passwordHash = hashPasswordPbkdf2(password);

    const reqRecord = createServerAdminRequest({
      email,
      name: displayName,
      fullName: fullNameEn || displayName,
      fullNameFa: fullNameFa || displayName,
      firstNameFa: body?.firstNameFa,
      lastNameFa: body?.lastNameFa,
      firstName: body?.firstName,
      lastName: body?.lastName,
      phone: String(body?.mobile || body?.phone || "").trim(),
      nationalId: String(body?.nationalId || "").trim(),
      employeeId: String(body?.personnelCode || body?.employeeId || "").trim(),
      joinDate: String(body?.joinDate || new Date().toISOString().split("T")[0]).trim(),
      department: body?.department || "مهندسی و طراحی",
      jobTitle: body?.jobTitle || "کارشناس",
      workLocation: body?.workLocation || "factory",
      contractType: body?.contractType || "تمام وقت",
      company: isNpceram ? "نوین پژوهان سرام" : "یورواسلات پارس",
      companyId: isNpceram ? "npceram" : "euroslot",
      role: "user",
      modulesAccess: [],
      requestType: "registration",
      requestTag: "ثبت‌نام کاربر جدید",
      status: "pending",
      isProfileCompleted: true,
      ...(username ? ({ username } as any) : {}),
      ...(passwordHash ? ({ password_hash: passwordHash } as any) : {}),
    });

    createServerNotification({
      title: `درخواست عضویت جدید: ${displayName}`,
      description: `متقاضی ${displayName} (${username} / ${email}) درخواست ساخت اکانت ثبت کرده و منتظر بررسی و تأیید مدیر است.`,
      type: "approval_req",
      priority: "high",
      targetRole: "admin",
      actionUrl: "/admin/requests",
      actionText: "بررسی در درخواست‌های مدیر",
      metadata: { requestId: reqRecord.id, email, requestType: "registration" },
    });

    return NextResponse.json(
      {
        success: true,
        message: "درخواست ساخت اکانت با موفقیت ثبت شد و برای بررسی و تأیید به بخش درخواست‌های مدیر ارسال گردید.",
        request_id: reqRecord.id,
        id: reqRecord.id,
        email,
        username,
        status: "pending",
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json(
      { error_code: "INTERNAL_ERROR", message: err?.message || "خطای غیرمنتظره در ثبت درخواست" },
      { status: 500 }
    );
  }
}

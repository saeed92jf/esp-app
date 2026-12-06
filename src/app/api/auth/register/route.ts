// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import { hashPasswordPbkdf2 } from "@/lib/server/password-utils";
import {
  getServerAdminUsers,
  getServerAdminRequests,
  createServerAdminRequest,
} from "@/lib/server/admin-store";
import { companyEmailRe, normalizeDigits } from "@/lib/validations/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawEmail = normalizeDigits(
      String(body?.email || body?.identifier || "")
    )
      .trim()
      .toLowerCase();

    if (!rawEmail) {
      return NextResponse.json(
        {
          error_code: "CORPORATE_EMAIL_REQUIRED",
          message:
            "ساخت اکانت فقط با ایمیل شرکتی (@euroslotpars.com یا @npceram.com) امکان‌پذیر است.",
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
          message:
            "ساخت اکانت فقط با ایمیل شرکتی (@euroslotpars.com یا @npceram.com) امکان‌پذیر است؛ پس از تأیید مدیر، رمز عبور و اطلاعات ورود به همین نشانی ایمیل می‌شود.",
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
    const existingUser = users.find(
      (u) =>
        u.email?.toLowerCase() === email ||
        ((u as any).username && String((u as any).username).toLowerCase() === username)
    );
    if (existingUser) {
      return NextResponse.json(
        {
          error_code: "CONFLICT",
          message: "حساب کاربری با این نام کاربری یا ایمیل از قبل در سامانه وجود دارد.",
        },
        { status: 409 }
      );
    }

    const { data: existingReqs } = getServerAdminRequests();
    const alreadyPending = existingReqs.find(
      (r) =>
        (r.status === "pending" || r.status === "hr_approved") &&
        (r.email?.toLowerCase() === email ||
          ((r as any).username && String((r as any).username).toLowerCase() === username))
    );
    if (alreadyPending) {
      return NextResponse.json(
        {
          error_code: "CONFLICT",
          message: "درخواست ثبت‌نام شما هم‌اکنون در صف بررسی مدیر سیستم است.",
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

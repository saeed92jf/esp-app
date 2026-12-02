// src/app/api/auth/register/route.ts
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/server/backend-config";
import {
  getServerAdminUsers,
  getServerAdminRequests,
  createServerAdminRequest,
} from "@/lib/server/admin-store";

function normalizeAsciiDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawIdent = normalizeAsciiDigits(
      String(body?.identifier || body?.email || body?.username || "")
    )
      .trim()
      .toLowerCase();

    if (!rawIdent) {
      return NextResponse.json(
        { error_code: "VALIDATION_ERROR", message: "ایمیل یا نام کاربری متقاضی الزامی است." },
        { status: 422 }
      );
    }

    const isEmail = rawIdent.includes("@");
    if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawIdent)) {
      return NextResponse.json(
        { error_code: "VALIDATION_ERROR", message: "فرمت ایمیل وارد شده نامعتبر است." },
        { status: 422 }
      );
    }
    if (!isEmail && !/^[a-zA-Z0-9._-]{3,50}$/.test(rawIdent)) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "نام کاربری باید حداقل ۳ کاراکتر و شامل حروف انگلیسی، عدد، نقطه یا خط تیره باشد.",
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
    const username = isEmail
      ? String(body?.username || rawIdent.split("@")[0]).trim().toLowerCase()
      : rawIdent;
    const email = isEmail ? rawIdent : `${username}@euroslotpars.com`;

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
    const passwordHash =
      "$esp$" + crypto.createHash("sha256").update(password, "utf8").digest("hex");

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
      company: "یورواسلات پارس",
      companyId: "esp",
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

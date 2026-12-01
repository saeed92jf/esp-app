/**
 * Accurate Personnel Tenure Calculation (Jalali & Gregorian support)
 */

const JALALI_DAYS_IN_MONTH = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/**
 * Converts a Jalali (Persian) date (jy/jm/jd) to UTC timestamp (ms at 00:00:00 UTC).
 */
export function jalaliToUtcMs(jy: number, jm: number, jd: number): number | null {
  if (!Number.isFinite(jy) || !Number.isFinite(jm) || !Number.isFinite(jd)) return null;
  if (jy < 1200 || jy > 1600 || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;

  let gy: number;
  if (jy > 979) {
    gy = 1600;
    jy -= 979;
  } else {
    gy = 621;
  }

  let days =
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  gy += 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;
  const salA = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  let gm = 0;
  for (; gm < 13 && gd > salA[gm]; gm++) {
    gd -= salA[gm];
  }

  return Date.UTC(gy, gm - 1, gd);
}

/**
 * Parses either a Jalali date string ("1386/10/01") or Gregorian/ISO string ("2024-03-15")
 * into UTC midnight milliseconds. Returns null if invalid/placeholder.
 */
export function parseFlexibleDateToUtcMs(raw?: string | null): number | null {
  if (!raw) return null;
  const clean = normalizeDigits(String(raw)).trim();
  if (!clean || clean === "—" || clean === "-" || clean === "--") return null;

  const ymdMatch = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymdMatch) {
    const y = parseInt(ymdMatch[1], 10);
    const m = parseInt(ymdMatch[2], 10);
    const d = parseInt(ymdMatch[3], 10);
    if (y >= 1200 && y <= 1600) {
      const maxDay = m >= 1 && m <= 12 ? (m === 12 ? 30 : JALALI_DAYS_IN_MONTH[m - 1]) : 31;
      const safeD = Math.min(d, maxDay);
      return jalaliToUtcMs(y, m, safeD);
    }
    if (y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return Date.UTC(y, m - 1, d);
    }
  }

  const parsed = Date.parse(clean);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
  }
  return null;
}

export interface TenureUserLike {
  joinedAt?: string | null;
  employmentDate?: string | null;
  hireDate?: string | null;
  separationDate?: string | null;
  accountStatus?: string | null;
  employmentStatus?: string | null;
  status?: string | null;
  daysInCompany?: number | null;
}

const MS_PER_DAY = 86_400_000;

/**
 * Computes true tenure days in company from hire/employment date up to
 * separation date (for inactive/terminated staff) or today (for active staff).
 */
export function computeTenureDays(user: TenureUserLike | null | undefined, nowMs?: number): number {
  if (!user) return 0;
  const startRaw = user.employmentDate || user.hireDate || user.joinedAt;
  const startMs = parseFlexibleDateToUtcMs(startRaw);

  const now = nowMs ?? Date.now();
  const todayUtc = new Date(now);
  const todayMidnightMs = Date.UTC(
    todayUtc.getUTCFullYear(),
    todayUtc.getUTCMonth(),
    todayUtc.getUTCDate()
  );

  const isInactive =
    user.accountStatus === "inactive" ||
    user.employmentStatus === "قطع همکاری" ||
    user.status === "inactive";

  if (startMs !== null) {
    if (isInactive) {
      const sepMs = parseFlexibleDateToUtcMs(user.separationDate);
      if (sepMs !== null) {
        return Math.max(0, Math.round((sepMs - startMs) / MS_PER_DAY));
      }
      // Inactive user without recorded separation date: keep explicit non-zero value if present, else compute to today only if reasonable
      if (typeof user.daysInCompany === "number" && user.daysInCompany > 0) {
        return user.daysInCompany;
      }
      return Math.max(0, Math.round((todayMidnightMs - startMs) / MS_PER_DAY));
    }

    return Math.max(0, Math.round((todayMidnightMs - startMs) / MS_PER_DAY));
  }

  return Math.max(0, Number(user.daysInCompany) || 0);
}

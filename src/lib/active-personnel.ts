/**
 * Active Staff Guard — Canonical Active-Only Personnel Filter (Rule 59)
 * Canonical source: shared-core/lib/active-personnel.ts
 *
 * Ensures every personnel Combobox/selector across ESP & NPC only offers
 * currently employed, active staff members.
 */

export interface PersonnelStatusLike {
  status?: string | null;
  accountStatus?: string | null;
  account_status?: string | null;
  employmentStatus?: string | null;
  employment_status?: string | null;
  isActive?: boolean | null;
  is_active?: boolean | null;
  isDeleted?: boolean | null;
  is_deleted?: boolean | null;
}

const INACTIVE_ACCOUNT_STATUSES = new Set([
  "inactive",
  "suspended",
  "rejected",
  "disabled",
  "archived",
  "terminated",
  "pending_profile",
  "pending_approval",
]);

const INACTIVE_PRESENCE_STATUSES = new Set([
  "inactive",
  "disabled",
  "suspended",
  "rejected",
  "archived",
  "terminated",
]);

const INACTIVE_EMPLOYMENT_TOKENS = [
  "قطع همکاری",
  "غیرفعال",
  "غیر فعال",
  "ترک کار",
  "بازنشسته",
  "اخراج",
  "inactive",
  "terminated",
  "resigned",
  "left",
  "suspended",
  "archived",
  "disabled",
  "former",
];

function norm(val?: string | null): string {
  return String(val ?? "").trim().toLowerCase();
}

/**
 * Returns true if the given user/personnel record represents an active,
 * currently employed member of the company.
 *
 * Note: presence status `"offline"` is still considered ACTIVE.
 */
export function isActivePersonnel(person?: PersonnelStatusLike | null): boolean {
  if (!person) return false;

  if (person.isDeleted === true || person.is_deleted === true) return false;
  if (person.isActive === false || person.is_active === false) return false;

  const accountStatus = norm(person.accountStatus ?? person.account_status);
  if (accountStatus && INACTIVE_ACCOUNT_STATUSES.has(accountStatus)) {
    return false;
  }

  const status = norm(person.status);
  if (status && INACTIVE_PRESENCE_STATUSES.has(status)) {
    return false;
  }

  const employmentStatus = norm(person.employmentStatus ?? person.employment_status);
  if (employmentStatus) {
    for (const token of INACTIVE_EMPLOYMENT_TOKENS) {
      if (employmentStatus.includes(token)) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Filter a list of users/personnel to only active, currently employed members.
 */
export function filterActivePersonnel<T extends PersonnelStatusLike>(
  list: readonly T[] | null | undefined
): T[] {
  if (!Array.isArray(list)) return [];
  return list.filter((item) => isActivePersonnel(item));
}

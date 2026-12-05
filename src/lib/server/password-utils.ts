import crypto from "crypto";

const PBKDF2_ITERATIONS = 310_000;
const TEMP_PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
const SENSITIVE_USER_KEYS = new Set([
  "password",
  "password_hash",
  "reset_token",
  "reset_token_created_at",
  "tempPassword",
]);

/**
 * Hash a plaintext password using salted PBKDF2-HMAC-SHA256 compatible with backend Python.
 */
export function hashPasswordPbkdf2(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(
    password,
    salt,
    PBKDF2_ITERATIONS,
    32,
    "sha256"
  );
  return `$pbkdf2-sha256$${PBKDF2_ITERATIONS}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

/**
 * Generate a cryptographically random temporary password satisfying complexity requirements.
 */
export function generateSecureTempPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const targetLen = Math.max(10, length);

  const chars: string[] = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];

  for (let i = chars.length; i < targetLen; i++) {
    chars.push(
      TEMP_PASSWORD_ALPHABET[crypto.randomInt(TEMP_PASSWORD_ALPHABET.length)]
    );
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}

/**
 * Strip sensitive credential fields before storing or returning user objects.
 */
export function stripSensitiveUserFields<T extends object>(
  record: T
): Omit<
  T,
  "password" | "password_hash" | "reset_token" | "reset_token_created_at" | "tempPassword"
> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    if (!SENSITIVE_USER_KEYS.has(k)) {
      out[k] = v;
    }
  }
  return out as Omit<
    T,
    "password" | "password_hash" | "reset_token" | "reset_token_created_at" | "tempPassword"
  >;
}

// src/services/core/http.ts
// ─────────────────────────────────────────────────────────────────────────────
// وقتی به real server متصل می‌شی، فقط baseUrl در index.ts عوض می‌شه.
// این فایل خودش auth header، retry و error normalization را مدیریت می‌کند.

import { ApiError, toApiError, type ErrorCode } from './errors';
import { AUTH_TOKEN_KEY } from './types';
import { getAuthToken, refreshAuthTokens, removeAuthToken } from '@/lib/auth/token-storage';

const TIMEOUT_MS  = 12_000;
const MAX_RETRIES = 2;
const RETRY_DELAY = 500; // ms — double each retry

// ─── کمک‌کننده‌های درونی ──────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function getToken(): string | null {
  return getAuthToken();
}

function isRetryable(status: number): boolean {
  return status === 429 || status >= 500;
}

// ─── HTTP Client ──────────────────────────────────────────────────────────────

export class HttpClient {
  constructor(private readonly baseUrl: string) {}

  // ── متد پایه ──────────────────────────────────────────────────────────────

  async request<T>(
    method: string,
    path: string,
    options: {
      body?: unknown;
      params?: Record<string, string | number | boolean | undefined>;
      signal?: AbortSignal;
      auth?: boolean;        // پیش‌فرض: true
      revalidate?: number;   // ثانیه — برای Next.js Data Cache
    } = {},
  ): Promise<T> {
    const { body, params, signal, auth = true, revalidate } = options;

    // ساخت URL با query params
    const base = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:4000');
    const url = new URL(`${this.baseUrl}${path}`, base);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined) url.searchParams.set(k, String(v));
      });
    }

    // ساخت headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (auth) {
      const token = getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;

      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('esp_auth_user') || localStorage.getItem('esp-auth-user');
          if (raw) {
            const u = JSON.parse(raw);
            const uid = u?.id || u?.userId;
            const uemail = u?.email;
            if (uid && String(uid).trim().toLowerCase() !== 'guest') {
              headers['x-user-id'] = String(uid).trim().toLowerCase();
            }
            if (uemail && String(uemail).trim().toLowerCase() !== 'guest') {
              headers['x-user-email'] = String(uemail).trim().toLowerCase();
            }
          }
        } catch {}
      }
    }

    // retry loop — only retry idempotent reads so Save/Create/Delete never hang 38s or duplicate
    const isIdempotent = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
    const maxAttempts = isIdempotent ? MAX_RETRIES : 0;
    let lastError: ApiError | undefined;
    let hasRefreshed = false;
    for (let attempt = 0; attempt <= maxAttempts; attempt++) {
      const ac = new AbortController();
      const onExternalAbort = () => ac.abort(signal?.reason);
      const timeoutId = setTimeout(() => ac.abort(new DOMException('Timeout', 'TimeoutError')), TIMEOUT_MS);
      if (signal) {
        if (signal.aborted) ac.abort(signal.reason);
        else signal.addEventListener('abort', onExternalAbort, { once: true });
      }

      try {
        const res = await fetch(url.toString(), {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: ac.signal,
          // Next.js Data Cache (فقط در GET فعال است)
          ...(method === 'GET' && revalidate !== undefined
            ? { next: { revalidate } }
            : {}),
        });

        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onExternalAbort);

        // خطای HTTP
        if (!res.ok) {
          const payload = await res.json().catch(() => ({})) as Record<string, unknown>;
          let code = (payload.code as ErrorCode) ?? (payload.error_code as ErrorCode) ?? 'UNKNOWN';
          
          let detailStr = typeof payload.detail === 'string' ? payload.detail : undefined;
          let message = (payload.message as string) ?? detailStr;

          if (!message) {
            if (res.status === 502 || res.status === 504) {
              code = 'NETWORK_ERROR';
              message = 'ارتباط با سرور برقرار نشد. سرور مرکزی در دسترس نیست یا پاسخی ارسال نمی‌کند.';
            } else if (res.status === 503) {
              code = 'SERVER_ERROR';
              message = 'سرور موقتاً خارج از سرویس است. لطفاً کمی بعد تلاش کنید.';
            } else if (res.status === 401) {
              code = 'UNAUTHORIZED';
              message = 'احراز هویت انجام نشده یا اعتبار نشست شما منقضی شده است.';
              if (auth) {
                if (!hasRefreshed && !path.includes('/auth/refresh') && !path.includes('/auth/login')) {
                  hasRefreshed = true;
                  const newToken = await refreshAuthTokens(`${this.baseUrl}/auth/refresh`);
                  if (newToken) {
                    headers['Authorization'] = `Bearer ${newToken}`;
                    attempt--; // retry original request without burning retry budget
                    continue;
                  }
                }
                removeAuthToken();
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('esp_auth_unauthorized'));
                }
              }
            } else {
              message = `خطای سرور (کد ${res.status})`;
            }
          }

          let details = payload.details as Record<string, string[]> | undefined;

          // FastAPI Validation Error
          if (res.status === 422 && Array.isArray(payload.detail)) {
            code = 'VALIDATION_ERROR';
            message = 'اطلاعات وارد شده نامعتبر است.';
            details = {};
            payload.detail.forEach((e: any) => {
              const field = e.loc?.[e.loc.length - 1] || 'unknown';
              if (!details![field]) details![field] = [];
              details![field].push(e.msg);
            });
          }

          const err = new ApiError(code, message, res.status, details);

          if (isRetryable(res.status) && attempt < maxAttempts) {
            lastError = err;
            await sleep(RETRY_DELAY * Math.pow(2, attempt));
            continue;
          }
          throw err;
        }

        // پاسخ موفق — بدون body (204)
        if (res.status === 204) return undefined as T;

        const json = await res.json() as { data?: T };
        // اگر سرور envelope دارد ({ data: ... }) → data را برگردان
        // اگر ندارد → کل json را برگردان
        return ('data' in json ? json.data : json) as T;

      } catch (err) {
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onExternalAbort);

        const apiErr = toApiError(err);
        if (apiErr.code === 'TIMEOUT' || apiErr.code === 'NETWORK_ERROR') {
          if (attempt < maxAttempts) {
            lastError = apiErr;
            await sleep(RETRY_DELAY * Math.pow(2, attempt));
            continue;
          }
        }
        throw apiErr;
      }
    }

    throw lastError ?? new ApiError('UNKNOWN', 'درخواست ناموفق بود.');
  }

  // ── shorthandها ───────────────────────────────────────────────────────────

  get<T>(path: string, opts?: Parameters<HttpClient['request']>[2]) {
    return this.request<T>('GET', path, opts);
  }
  post<T>(path: string, body?: unknown, opts?: Parameters<HttpClient['request']>[2]) {
    return this.request<T>('POST', path, { ...opts, body });
  }
  patch<T>(path: string, body?: unknown, opts?: Parameters<HttpClient['request']>[2]) {
    return this.request<T>('PATCH', path, { ...opts, body });
  }
  put<T>(path: string, body?: unknown, opts?: Parameters<HttpClient['request']>[2]) {
    return this.request<T>('PUT', path, { ...opts, body });
  }
  delete<T>(path: string, opts?: Parameters<HttpClient['request']>[2]) {
    return this.request<T>('DELETE', path, opts);
  }
}

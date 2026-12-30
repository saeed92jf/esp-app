// src/modules/customers/services/customers.service.ts
import { getAuthToken, refreshAuthTokens } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  Customer,
  CustomerOption,
  CustomerCreateInput,
  CustomersListResponse,
} from "../types/customers.types";

function getAuthHeaders(isJson = false): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getAuthToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (isJson) headers["Content-Type"] = "application/json";
  return headers;
}

async function fetchWithAuthRetry(
  url: string,
  init: RequestInit = {},
  isJson = false
): Promise<Response> {
  const mergedInit: RequestInit = {
    ...init,
    headers: {
      ...getAuthHeaders(isJson),
      ...(init.headers as Record<string, string> | undefined),
    },
  };
  let res = await fetchWithTimeout(url, mergedInit, 20000);
  if (res.status === 401 && typeof window !== "undefined") {
    const newToken = await refreshAuthTokens();
    if (newToken) {
      res = await fetchWithTimeout(url, {
        ...init,
        headers: {
          ...getAuthHeaders(isJson),
          ...(init.headers as Record<string, string> | undefined),
          Authorization: `Bearer ${newToken}`,
        },
      }, 20000);
    }
  }
  return res;
}

export interface CustomersQueryParams {
  search?: string;
  industry?: string;
  city?: string;
  has_logo?: boolean;
  limit?: number;
  offset?: number;
}

class CustomersService {
  private baseUrl = "/api/customers";
  private cache = new Map<string, { data: CustomersListResponse; timestamp: number }>();

  private getCacheKey(params?: Record<string, any>): string {
    return JSON.stringify(params || {});
  }

  getCachedCustomers(params?: CustomersQueryParams): CustomersListResponse | null {
    const key = this.getCacheKey(params);
    const entry = this.cache.get(key);
    if (!entry) return null;
    return entry.data;
  }

  hasCachedCustomers(params?: CustomersQueryParams): boolean {
    return Boolean(this.getCachedCustomers(params));
  }

  clearCache(): void {
    this.cache.clear();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("esp_customers_updated"));
    }
  }

  async getCustomers(params?: CustomersQueryParams, forceRefresh = false): Promise<CustomersListResponse> {
    const key = this.getCacheKey(params);
    const entry = this.cache.get(key);
    const now = Date.now();

    if (!forceRefresh && entry && (now - entry.timestamp < 10000)) {
      return entry.data;
    }

    const url = new URL(this.baseUrl, typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
    if (params?.search) url.searchParams.set("search", params.search);
    if (params?.industry) url.searchParams.set("industry", params.industry);
    if (params?.city) url.searchParams.set("city", params.city);
    if (params?.has_logo !== undefined) url.searchParams.set("has_logo", String(params.has_logo));
    if (params?.limit !== undefined) url.searchParams.set("limit", String(params.limit));
    if (params?.offset !== undefined) url.searchParams.set("offset", String(params.offset));

    const res = await fetchWithAuthRetry(url.toString(), {
      method: "GET",
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch customers: ${res.statusText}`);
    }

    const data: CustomersListResponse = await res.json();
    this.cache.set(key, { data, timestamp: Date.now() });
    return data;
  }

  async getCustomerOptions(search?: string, limit = 400): Promise<CustomerOption[]> {
    const url = new URL(`${this.baseUrl}/options`, typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
    if (search) url.searchParams.set("search", search);
    url.searchParams.set("limit", String(limit));

    const res = await fetchWithAuthRetry(url.toString(), {
      method: "GET",
    });

    if (!res.ok) {
      return [];
    }

    return await res.json();
  }

  async getCustomer(id: string): Promise<Customer> {
    const res = await fetchWithAuthRetry(`${this.baseUrl}/${id}`, {
      method: "GET",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch customer: ${res.statusText}`);
    }

    return await res.json();
  }

  async createCustomer(payload: CustomerCreateInput): Promise<Customer> {
    const res = await fetchWithAuthRetry(
      this.baseUrl,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      true
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to create customer: ${res.statusText}`);
    }

    this.clearCache();
    return await res.json();
  }

  async updateCustomer(id: string, payload: Partial<CustomerCreateInput>): Promise<Customer> {
    const res = await fetchWithAuthRetry(
      `${this.baseUrl}/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      true
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to update customer: ${res.statusText}`);
    }

    this.clearCache();
    return await res.json();
  }

  async deleteCustomer(id: string): Promise<void> {
    const res = await fetchWithAuthRetry(`${this.baseUrl}/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to delete customer: ${res.statusText}`);
    }

    this.clearCache();
  }

  async uploadLogo(file: File): Promise<{ url: string; fileName: string }> {
    const formData = new FormData();
    formData.append("file", file);

    const token = getAuthToken();
    const res = await fetchWithTimeout(`${this.baseUrl}/upload-logo`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }, 45000);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to upload logo: ${res.statusText}`);
    }

    return await res.json();
  }
}

export const customersService = new CustomersService();


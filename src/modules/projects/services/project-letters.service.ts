// src/modules/projects/services/project-letters.service.ts
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import {
  ProjectLetter,
  CreateLetterPayload,
  ManagerReviewPayload,
} from "../types/project-letters.types";

class ProjectLettersService {
  private baseUrl = "/api/projects";
  private cache = new Map<string, { data: ProjectLetter[]; timestamp: number }>();

  private getCacheKey(params?: {
    status?: string;
    projectId?: string;
    search?: string;
  }): string {
    return JSON.stringify({
      status: params?.status && params.status !== "all" ? params.status : undefined,
      projectId: params?.projectId && params.projectId !== "all" ? params.projectId : undefined,
      search: params?.search || undefined,
    });
  }

  getCachedLetters(params?: {
    status?: string;
    projectId?: string;
    search?: string;
  }): ProjectLetter[] | null {
    const entry = this.cache.get(this.getCacheKey(params));
    return entry ? entry.data : null;
  }

  clearCache(): void {
    this.cache.clear();
  }

  async getLetters(
    params?: {
      status?: string;
      projectId?: string;
      search?: string;
    },
    forceRefresh = false
  ): Promise<ProjectLetter[]> {
    const key = this.getCacheKey(params);
    const entry = this.cache.get(key);
    if (!forceRefresh && entry && Date.now() - entry.timestamp < 15000) {
      return entry.data;
    }

    const url = new URL(
      `${this.baseUrl}/letters`,
      typeof window !== "undefined" ? window.location.origin : "http://localhost:4000"
    );
    if (params?.status && params.status !== "all") url.searchParams.set("status", params.status);
    if (params?.projectId && params.projectId !== "all") url.searchParams.set("projectId", params.projectId);
    if (params?.search) url.searchParams.set("search", params.search);

    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error("Failed to fetch project letters");
    const data = await res.json();
    const result = Array.isArray(data) ? data : [];
    this.cache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  async getProjectLetters(projectId: string): Promise<ProjectLetter[]> {
    const res = await fetch(`${this.baseUrl}/${projectId}/letters`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error("Failed to fetch project letters");
    return res.json();
  }

  async createLetter(projectId: string, payload: CreateLetterPayload): Promise<ProjectLetter> {
    const res = await fetchWithTimeout(`${this.baseUrl}/${projectId}/letters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, 20000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.detail || "Failed to create project letter");
    }
    this.clearCache();
    return res.json();
  }

  async reviewLetter(letterId: string, payload: ManagerReviewPayload): Promise<ProjectLetter> {
    const res = await fetchWithTimeout(`${this.baseUrl}/letters/${letterId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, 20000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.detail || "Failed to submit manager review");
    }
    this.clearCache();
    return res.json();
  }

  async markLetterSent(
    letterId: string,
    payload: { trackingNumber?: string; notes?: string; sentBy?: string }
  ): Promise<ProjectLetter> {
    const res = await fetchWithTimeout(`${this.baseUrl}/letters/${letterId}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, 25000);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.detail || "Failed to mark letter sent");
    }
    this.clearCache();
    return res.json();
  }

  async deleteLetter(letterId: string): Promise<void> {
    const res = await fetchWithTimeout(`${this.baseUrl}/letters/${letterId}`, {
      method: "DELETE",
    }, 20000);
    if (!res.ok) throw new Error("Failed to delete project letter");
    this.clearCache();
  }
}

export const projectLettersService = new ProjectLettersService();


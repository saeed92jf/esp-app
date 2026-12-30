// src/modules/project-gallery/services/gallery.service.ts
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import type {
  GalleryCategory,
  GalleryCategoryCreateInput,
  GalleryCategoryUpdateInput,
  GalleryMediaType,
  GalleryPhoto,
  GalleryPhotoListResponse,
  GalleryPhotoUpdateInput,
  GalleryScope,
  GallerySortBy,
  GalleryTag,
  GalleryUploadBatchInput,
} from "../types/gallery.types";

const BASE_URL = "/api/projects/gallery";

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getAuthToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export function withMediaAuth(url: string): string {
  const token = getAuthToken();
  if (!token) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

async function parseError(res: Response): Promise<never> {
  let msg = `Request failed (${res.status})`;
  try {
    const data = await res.json();
    msg = data?.detail || data?.error || data?.message || msg;
  } catch {
    // ignore non-json
  }
  throw new Error(msg);
}

class ProjectGalleryService {
  async listCategories(
    includeInactive = false,
    scope: GalleryScope = "project",
    signal?: AbortSignal
  ): Promise<GalleryCategory[]> {
    const res = await fetch(`${BASE_URL}/categories?scope=${scope}&include_inactive=${includeInactive}`, {
      headers: authHeaders({ Accept: "application/json" }),
      signal,
    });
    if (!res.ok) await parseError(res);
    return res.json();
  }

  async createCategory(input: GalleryCategoryCreateInput): Promise<GalleryCategory> {
    const res = await fetchWithTimeout(
      `${BASE_URL}/categories`,
      {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(input),
      },
      20000
    );
    if (!res.ok) await parseError(res);
    return res.json();
  }

  async updateCategory(categoryId: string, input: GalleryCategoryUpdateInput): Promise<GalleryCategory> {
    const res = await fetchWithTimeout(
      `${BASE_URL}/categories/${encodeURIComponent(categoryId)}`,
      {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(input),
      },
      20000
    );
    if (!res.ok) await parseError(res);
    return res.json();
  }

  async deleteCategory(categoryId: string): Promise<void> {
    const res = await fetchWithTimeout(
      `${BASE_URL}/categories/${encodeURIComponent(categoryId)}`,
      {
        method: "DELETE",
        headers: authHeaders(),
      },
      20000
    );
    if (!res.ok) await parseError(res);
  }

  async listTags(projectId?: string, scope: GalleryScope = "project"): Promise<GalleryTag[]> {
    const sp = new URLSearchParams({ scope });
    if (projectId) sp.set("project_id", projectId);
    const res = await fetch(`${BASE_URL}/tags?${sp.toString()}`, {
      headers: authHeaders({ Accept: "application/json" }),
    });
    if (!res.ok) await parseError(res);
    return res.json();
  }

  async listPhotos(
    params: {
      scope?: GalleryScope;
      project_id?: string;
      category_id?: string;
      media_type?: GalleryMediaType;
      tag?: string;
      search?: string;
      sort_by?: GallerySortBy;
      page?: number;
      page_size?: number;
    },
    signal?: AbortSignal
  ): Promise<GalleryPhotoListResponse> {
    const sp = new URLSearchParams();
    sp.set("scope", params.scope || "project");
    if (params.project_id) sp.set("project_id", params.project_id);
    if (params.category_id) sp.set("category_id", params.category_id);
    if (params.media_type) sp.set("media_type", params.media_type);
    if (params.tag) sp.set("tag", params.tag);
    if (params.search) sp.set("search", params.search);
    if (params.sort_by) sp.set("sort_by", params.sort_by);
    if (params.page) sp.set("page", String(params.page));
    if (params.page_size) sp.set("page_size", String(params.page_size));

    const res = await fetch(`${BASE_URL}/photos?${sp.toString()}`, {
      headers: authHeaders({ Accept: "application/json" }),
      signal,
    });
    if (!res.ok) await parseError(res);
    return res.json();
  }

  uploadPhotos(
    input: GalleryUploadBatchInput,
    onProgress?: (percent: number) => void
  ): Promise<GalleryPhoto[]> {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("scope", input.scope);
      if (input.project_id) form.append("project_id", input.project_id);
      form.append("category_id", input.category_id);
      if (input.title) form.append("title", input.title);
      if (input.description) form.append("description", input.description);
      if (input.tags) form.append("tags", input.tags);
      if (input.capture_date) form.append("capture_date", input.capture_date);
      if (input.product_slug) form.append("product_slug", input.product_slug);
      if (input.show_in_carousel) form.append("show_in_carousel", "true");
      if (input.show_on_card) form.append("show_on_card", "true");
      input.files.forEach((file) => form.append("files", file));

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${BASE_URL}/photos/upload`);
      xhr.timeout = 120000;
      const token = getAuthToken();
      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      }

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && onProgress) {
          onProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            reject(new Error("Invalid server response"));
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            reject(new Error(err?.detail || err?.error || `Upload failed (${xhr.status})`));
          } catch {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        }
      };

      xhr.onerror = () => reject(new Error("Network error while uploading"));
      xhr.ontimeout = () => reject(new Error("Upload timed out. Please try again."));
      xhr.send(form);
    });
  }

  async updatePhoto(photoId: string, input: GalleryPhotoUpdateInput): Promise<GalleryPhoto> {
    const res = await fetchWithTimeout(
      `${BASE_URL}/photos/${encodeURIComponent(photoId)}`,
      {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(input),
      },
      20000
    );
    if (!res.ok) await parseError(res);
    return res.json();
  }

  async replacePhoto(photoId: string, file: File): Promise<GalleryPhoto> {
    const form = new FormData();
    form.append("file", file);
    const res = await fetchWithTimeout(
      `${BASE_URL}/photos/${encodeURIComponent(photoId)}/replace`,
      {
        method: "POST",
        headers: authHeaders(),
        body: form,
      },
      45000
    );
    if (!res.ok) await parseError(res);
    return res.json();
  }

  async deletePhoto(photoId: string): Promise<void> {
    const res = await fetchWithTimeout(
      `${BASE_URL}/photos/${encodeURIComponent(photoId)}`,
      {
        method: "DELETE",
        headers: authHeaders(),
      },
      20000
    );
    if (!res.ok) await parseError(res);
  }

  async downloadOriginalPhoto(photo: GalleryPhoto): Promise<void> {
    const sep = photo.original_url.includes("?") ? "&" : "?";
    const downloadUrl = withMediaAuth(`${photo.original_url}${sep}download=1`);
    const res = await fetch(downloadUrl, { headers: authHeaders() });
    if (!res.ok) await parseError(res);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = photo.original_filename || `${photo.title || photo.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
  }
}

export const projectGalleryService = new ProjectGalleryService();

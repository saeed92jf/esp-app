// src/modules/project-gallery/hooks/use-project-gallery.ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { emitSyncEvent, subscribeSyncEvent } from "@/lib/realtime-sync";
import { projectGalleryService } from "../services/gallery.service";
import type {
  GalleryCategory,
  GalleryLayoutMode,
  GalleryMediaType,
  GalleryPhoto,
  GalleryPhotoListResponse,
  GalleryPhotoUpdateInput,
  GalleryScope,
  GallerySortBy,
  GalleryTag,
} from "../types/gallery.types";

const photosCache = new Map<string, GalleryPhotoListResponse>();
const categoriesCache = new Map<GalleryScope, GalleryCategory[]>();

interface UseProjectGalleryOptions {
  scope?: GalleryScope;
  initialProjectId?: string;
  initialSearch?: string;
  pageSize?: number;
}

export function useProjectGallery({
  scope = "project",
  initialProjectId = "",
  initialSearch = "",
  pageSize = 30,
}: UseProjectGalleryOptions = {}) {
  const [projectId, setProjectId] = useState<string>(initialProjectId);
  const [categoryId, setCategoryId] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [mediaType, setMediaType] = useState<"" | GalleryMediaType>("");
  const [search, setSearch] = useState<string>(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialSearch.trim());
  const prevScopeRef = useRef<GalleryScope>(scope);
  const [sortBy, setSortBy] = useState<GallerySortBy>("newest");
  const [layoutMode, setLayoutMode] = useState<GalleryLayoutMode>("masonry");

  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFiltering, setIsFiltering] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<GalleryCategory[]>(() => categoriesCache.get(scope) || []);
  const [tags] = useState<GalleryTag[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const hasPhotosRef = useRef<boolean>(false);

  useEffect(() => {
    hasPhotosRef.current = photos.length > 0;
  }, [photos.length]);

  useEffect(() => {
    setProjectId(initialProjectId);
  }, [initialProjectId]);

  useEffect(() => {
    if (prevScopeRef.current === scope) return;
    prevScopeRef.current = scope;
    setCategoryId("");
    setSelectedTag("");
    setMediaType("");
    setSearch("");
    setDebouncedSearch("");
    if (scope !== "project") {
      setProjectId("");
    }
  }, [scope]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const refreshTaxonomies = useCallback(async () => {
    try {
      const cachedCats = categoriesCache.get(scope);
      if (cachedCats) {
        setCategories(cachedCats);
      }
      const cats = await projectGalleryService.listCategories(false, scope);
      categoriesCache.set(scope, cats);
      setCategories(cats);
    } catch {
      // ignore taxonomy errors when unauthenticated
    }
  }, [scope]);

  const fetchPhotos = useCallback(
    async (targetPage = 1, append = false, bypassCache = false) => {
      const queryParams = {
        scope,
        project_id: scope === "project" ? projectId || undefined : undefined,
        category_id: categoryId || undefined,
        media_type: mediaType || undefined,
        tag: selectedTag || undefined,
        search: debouncedSearch || undefined,
        sort_by: sortBy,
        page: targetPage,
        page_size: pageSize,
      };
      const cacheKey = JSON.stringify(queryParams);

      if (!append) {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        const cached = !bypassCache ? photosCache.get(cacheKey) : undefined;
        if (cached) {
          setPhotos(cached.items);
          setTotal(cached.total);
          setPage(cached.page);
          setHasMore(cached.has_more);
          setIsLoading(false);
          setIsFiltering(true);
        } else if (hasPhotosRef.current) {
          setIsFiltering(true);
        } else {
          setIsLoading(true);
        }

        setError(null);
        try {
          const res = await projectGalleryService.listPhotos(queryParams, controller.signal);
          if (controller.signal.aborted) return;
          const matchesType = (p: GalleryPhoto) =>
            !mediaType || (p.media_type ?? "image") === mediaType;
          const filteredItems = mediaType ? res.items.filter(matchesType) : res.items;
          const effectiveTotal =
            mediaType && filteredItems.length !== res.items.length
              ? filteredItems.length
              : res.total;
          const normalizedRes: GalleryPhotoListResponse = {
            ...res,
            items: filteredItems,
            total: effectiveTotal,
            has_more: mediaType && filteredItems.length !== res.items.length ? false : res.has_more,
          };
          photosCache.set(cacheKey, normalizedRes);
          setPhotos(normalizedRes.items);
          setTotal(normalizedRes.total);
          setPage(normalizedRes.page);
          setHasMore(normalizedRes.has_more);
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === "AbortError") return;
          const message = err instanceof Error ? err.message : "Failed to load project photos";
          setError(message);
        } finally {
          if (!controller.signal.aborted) {
            setIsLoading(false);
            setIsFiltering(false);
          }
        }
        return;
      }

      setIsLoadingMore(true);
      setError(null);
      try {
        const res = await projectGalleryService.listPhotos(queryParams);
        setPhotos((prev) => [...prev, ...res.items]);
        setTotal(res.total);
        setPage(res.page);
        setHasMore(res.has_more);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to load project photos";
        setError(message);
      } finally {
        setIsLoadingMore(false);
      }
    },
    [scope, projectId, categoryId, mediaType, selectedTag, debouncedSearch, sortBy, pageSize]
  );

  useEffect(() => {
    refreshTaxonomies();
  }, [refreshTaxonomies]);

  useEffect(() => {
    fetchPhotos(1, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchPhotos]);

  const loadMore = useCallback(() => {
    if (!hasMore || isLoadingMore) return;
    fetchPhotos(page + 1, true);
  }, [hasMore, isLoadingMore, page, fetchPhotos]);

  const reloadAll = useCallback(async () => {
    photosCache.clear();
    categoriesCache.clear();
    await Promise.all([fetchPhotos(1, false, true), refreshTaxonomies()]);
  }, [fetchPhotos, refreshTaxonomies]);

  const updatePhoto = useCallback(
    async (photoId: string, input: GalleryPhotoUpdateInput): Promise<GalleryPhoto> => {
      const updated = await projectGalleryService.updatePhoto(photoId, input);
      photosCache.clear();
      categoriesCache.clear();
      if (updated.scope !== scope) {
        setPhotos((prev) => prev.filter((p) => p.id !== photoId));
        setTotal((prev) => Math.max(0, prev - 1));
      } else {
        setPhotos((prev) =>
          prev.map((p) => {
            if (p.id === photoId) return updated;
            if (
              updated.show_on_card &&
              updated.product_slug &&
              p.product_slug === updated.product_slug &&
              p.show_on_card
            ) {
              return { ...p, show_on_card: false };
            }
            return p;
          })
        );
      }
      refreshTaxonomies();
      emitSyncEvent("gallery", { entityId: photoId, action: "update" });
      if (updated.scope === "product" || scope === "product") {
        emitSyncEvent("product-media", { entityId: updated.product_slug || photoId, action: "update" });
      }
      return updated;
    },
    [refreshTaxonomies, scope]
  );

  const replacePhoto = useCallback(
    async (photoId: string, file: File): Promise<GalleryPhoto> => {
      const updated = await projectGalleryService.replacePhoto(photoId, file);
      photosCache.clear();
      categoriesCache.clear();
      setPhotos((prev) => prev.map((p) => (p.id === photoId ? updated : p)));
      refreshTaxonomies();
      emitSyncEvent("gallery", { entityId: photoId, action: "replace" });
      if (updated.scope === "product" || scope === "product") {
        emitSyncEvent("product-media", { entityId: updated.product_slug || photoId, action: "replace" });
      }
      return updated;
    },
    [refreshTaxonomies, scope]
  );

  const deletePhoto = useCallback(
    async (photoId: string): Promise<void> => {
      await projectGalleryService.deletePhoto(photoId);
      photosCache.clear();
      categoriesCache.clear();
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      setTotal((prev) => Math.max(0, prev - 1));
      refreshTaxonomies();
      emitSyncEvent("gallery", { entityId: photoId, action: "delete" });
      if (scope === "product") {
        emitSyncEvent("product-media", { entityId: photoId, action: "delete" });
      }
    },
    [refreshTaxonomies, scope]
  );

  useEffect(() => {
    return subscribeSyncEvent(
      "gallery",
      () => {
        photosCache.clear();
        categoriesCache.clear();
        fetchPhotos(1, false, true);
        refreshTaxonomies();
      },
      { ignoreSelf: true }
    );
  }, [fetchPhotos, refreshTaxonomies]);

  return {
    projectId,
    setProjectId,
    categoryId,
    setCategoryId,
    selectedTag,
    setSelectedTag,
    mediaType,
    setMediaType,
    search,
    setSearch,
    sortBy,
    setSortBy,
    layoutMode,
    setLayoutMode,
    photos,
    total,
    hasMore,
    isLoading,
    isFiltering,
    isLoadingMore,
    error,
    categories,
    tags,
    loadMore,
    reloadAll,
    updatePhoto,
    replacePhoto,
    deletePhoto,
    refreshTaxonomies,
  };
}

// src/modules/project-gallery/hooks/use-project-gallery.ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { projectGalleryService } from "../services/gallery.service";
import type {
  GalleryCategory,
  GalleryLayoutMode,
  GalleryPhoto,
  GalleryPhotoUpdateInput,
  GalleryScope,
  GallerySortBy,
  GalleryTag,
} from "../types/gallery.types";

interface UseProjectGalleryOptions {
  scope?: GalleryScope;
  initialProjectId?: string;
  pageSize?: number;
}

export function useProjectGallery({
  scope = "project",
  initialProjectId = "",
  pageSize = 30,
}: UseProjectGalleryOptions = {}) {
  const [projectId, setProjectId] = useState<string>(initialProjectId);
  const [categoryId, setCategoryId] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<GallerySortBy>("newest");
  const [layoutMode, setLayoutMode] = useState<GalleryLayoutMode>("masonry");

  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [tags, setTags] = useState<GalleryTag[]>([]);

  useEffect(() => {
    setProjectId(initialProjectId);
  }, [initialProjectId]);

  useEffect(() => {
    setCategoryId("");
    setSelectedTag("");
    setSearch("");
    setDebouncedSearch("");
    if (scope === "product") {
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
      const [cats, tagList] = await Promise.all([
        projectGalleryService.listCategories(false, scope),
        projectGalleryService.listTags(scope === "project" ? projectId || undefined : undefined, scope),
      ]);
      setCategories(cats);
      setTags(tagList);
    } catch {
      // ignore taxonomy errors when unauthenticated
    }
  }, [projectId, scope]);

  const fetchPhotos = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const res = await projectGalleryService.listPhotos({
          scope,
          project_id: scope === "project" ? projectId || undefined : undefined,
          category_id: categoryId || undefined,
          tag: selectedTag || undefined,
          search: debouncedSearch || undefined,
          sort_by: sortBy,
          page: targetPage,
          page_size: pageSize,
        });
        setPhotos((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setPage(res.page);
        setHasMore(res.has_more);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to load project photos";
        setError(message);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [scope, projectId, categoryId, selectedTag, debouncedSearch, sortBy, pageSize]
  );

  useEffect(() => {
    refreshTaxonomies();
  }, [refreshTaxonomies]);

  useEffect(() => {
    fetchPhotos(1, false);
  }, [fetchPhotos]);

  const loadMore = useCallback(() => {
    if (!hasMore || isLoadingMore) return;
    fetchPhotos(page + 1, true);
  }, [hasMore, isLoadingMore, page, fetchPhotos]);

  const reloadAll = useCallback(async () => {
    await Promise.all([fetchPhotos(1, false), refreshTaxonomies()]);
  }, [fetchPhotos, refreshTaxonomies]);

  const updatePhoto = useCallback(
    async (photoId: string, input: GalleryPhotoUpdateInput): Promise<GalleryPhoto> => {
      const updated = await projectGalleryService.updatePhoto(photoId, input);
      setPhotos((prev) => prev.map((p) => (p.id === photoId ? updated : p)));
      refreshTaxonomies();
      return updated;
    },
    [refreshTaxonomies]
  );

  const deletePhoto = useCallback(
    async (photoId: string): Promise<void> => {
      await projectGalleryService.deletePhoto(photoId);
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      setTotal((prev) => Math.max(0, prev - 1));
      refreshTaxonomies();
    },
    [refreshTaxonomies]
  );

  return {
    projectId,
    setProjectId,
    categoryId,
    setCategoryId,
    selectedTag,
    setSelectedTag,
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
    isLoadingMore,
    error,
    categories,
    tags,
    loadMore,
    reloadAll,
    updatePhoto,
    deletePhoto,
    refreshTaxonomies,
  };
}

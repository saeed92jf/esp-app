// src/modules/project-gallery/components/ProjectGalleryContainer.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { WarningCircle as AlertCircle, Binary, Camera, Cube, Folder as FolderKanban, Images, SpinnerGap as Loader2, Package, Shapes, Trash as Trash2, VideoCamera, Wrench } from "@phosphor-icons/react";
import { AppHeader } from "@/components/layout/app-header";
import {
  ModuleContentSkeleton,
  ModuleMobileSidebarTrigger,
  ModuleSidebarNav,
  ModuleSidebarToggle,
  getModuleSidebarItemClass,
  useModuleRouteTransition,
} from "@/components/layout/module-sidebar-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { subscribeSyncEvent } from "@/lib/realtime-sync";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { simplifiedProjectsService } from "@/modules/projects/services/simplified-projects.service";
import type { SimplifiedProject } from "@/modules/projects/types/simplified-projects.types";
import { useProjectGallery } from "../hooks/use-project-gallery";
import { GalleryToolbar } from "./GalleryToolbar";
import { GalleryAlbumGrid } from "./GalleryAlbumGrid";
import { GalleryLightboxViewer } from "./GalleryLightboxViewer";
import { GalleryUploadDialog } from "./GalleryUploadDialog";
import { GalleryEditPhotoDialog } from "./GalleryEditPhotoDialog";
import { GalleryCategoryManagerDialog } from "./GalleryCategoryManagerDialog";
import type { GalleryPhoto, GalleryScope } from "../types/gallery.types";

interface ProjectGalleryContainerProps {
  lockedProjectId?: string;
}

export function ProjectGalleryContainer({ lockedProjectId }: ProjectGalleryContainerProps) {
  const t = useTranslations("ProjectGallery");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawScope = searchParams.get("scope");
  const initialQuery = searchParams.get("q") || "";
  const targetPhotoId = searchParams.get("photo") || "";
  const scope: "projects" | "products" | "assets" | "coding" | "equipment" =
    rawScope === "products"
      ? "products"
      : rawScope === "assets"
        ? "assets"
        : rawScope === "coding"
          ? "coding"
          : rawScope === "equipment"
            ? "equipment"
            : "projects";
  const { user } = useAuth();

  const isAdmin = user?.role === "superadmin" || user?.role === "admin";
  const canUpload = Boolean(user);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState<SimplifiedProject[]>(() => {
    return simplifiedProjectsService.getCachedProjects() || [];
  });

  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<GalleryPhoto | null>(null);
  const [deletingPhoto, setDeletingPhoto] = useState<GalleryPhoto | null>(null);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [attachmentFilter, setAttachmentFilter] = useState<"all" | "linked" | "unlinked">("all");
  const [productMediaMap, setProductMediaMap] = useState<
    Record<
      string,
      {
        cardImageId?: string | null;
        cardImageUrl?: string | null;
        carouselImages?: Array<{ id?: string; url?: string }>;
        specImages?: Record<string, { id?: string; url?: string }>;
      }
    >
  >({});
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);

  const galleryScope: GalleryScope =
    scope === "products"
      ? "product"
      : scope === "assets"
        ? "asset"
        : scope === "coding"
          ? "coding"
          : scope === "equipment"
            ? "equipment"
            : "project";
  const gallery = useProjectGallery({
    scope: galleryScope,
    initialProjectId: lockedProjectId || "",
    initialSearch: initialQuery,
  });
  const openedPhotoIdRef = useRef<string>("");

  useEffect(() => {
    setAttachmentFilter("all");
  }, [galleryScope]);

  useEffect(() => {
    if (galleryScope !== "product") return;
    let active = true;
    const loadMap = () => {
      fetch("/api/products/media", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && data && typeof data === "object") {
            setProductMediaMap(data);
          }
        })
        .catch(() => {});
    };
    loadMap();
    const unsub = subscribeSyncEvent(["product-media", "gallery", "catalog"], loadMap);
    return () => {
      active = false;
      unsub();
    };
  }, [galleryScope]);

  const attachedInfoMap = useMemo(() => {
    const map = new Map<string, { slug: string; isCard: boolean }>();
    if (galleryScope !== "product") return map;

    const extractPid = (raw?: string | null) => {
      if (!raw) return null;
      const m = raw.split("?")[0].match(/\/api\/projects\/gallery\/(?:media|product-image)\/([^/]+)/i);
      return m?.[1] ? decodeURIComponent(m[1]) : null;
    };

    for (const [slug, entry] of Object.entries(productMediaMap)) {
      if (!entry) continue;
      const cardPid = extractPid(entry.cardImageUrl) || entry.cardImageId || null;
      if (cardPid) {
        map.set(cardPid, { slug, isCard: true });
      }
      for (const it of entry.carouselImages || []) {
        const pid = extractPid(it?.url) || it?.id || null;
        if (pid && !map.has(pid)) {
          map.set(pid, { slug, isCard: false });
        }
      }
      for (const sp of Object.values(entry.specImages || {})) {
        const pid = extractPid(sp?.url) || sp?.id || null;
        if (pid && !map.has(pid)) {
          map.set(pid, { slug, isCard: false });
        }
      }
    }

    for (const p of gallery.photos) {
      if (p.product_slug && !map.has(p.id)) {
        map.set(p.id, { slug: p.product_slug, isCard: Boolean(p.show_on_card) });
      }
    }
    return map;
  }, [galleryScope, productMediaMap, gallery.photos]);

  const attachmentCounts = useMemo(() => {
    let linked = 0;
    for (const p of gallery.photos) {
      if (attachedInfoMap.has(p.id) || Boolean(p.product_slug)) linked += 1;
    }
    return {
      all: gallery.photos.length,
      linked,
      unlinked: gallery.photos.length - linked,
    };
  }, [gallery.photos, attachedInfoMap]);

  const displayedPhotos = useMemo(() => {
    if (galleryScope !== "product" || attachmentFilter === "all") return gallery.photos;
    return gallery.photos.filter((p) => {
      const isLinked = attachedInfoMap.has(p.id) || Boolean(p.product_slug);
      return attachmentFilter === "linked" ? isLinked : !isLinked;
    });
  }, [gallery.photos, galleryScope, attachmentFilter, attachedInfoMap]);

  useEffect(() => {
    if (!targetPhotoId || openedPhotoIdRef.current === targetPhotoId) return;
    const idx = gallery.photos.findIndex((p) => p.id === targetPhotoId);
    if (idx >= 0) {
      openedPhotoIdRef.current = targetPhotoId;
      setLightboxIndex(idx);
    }
  }, [targetPhotoId, gallery.photos]);

  useEffect(() => {
    const el = loadMoreSentinelRef.current;
    if (!el || !gallery.hasMore || gallery.isLoading || gallery.isLoadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          gallery.loadMore();
        }
      },
      { rootMargin: "320px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [gallery.hasMore, gallery.isLoading, gallery.isLoadingMore, gallery.loadMore]);

  useEffect(() => {
    let mounted = true;
    simplifiedProjectsService
      .getProjects()
      .then((list) => {
        if (mounted) setProjects(list);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const activeProject = projects.find((p) => p.id === (lockedProjectId || gallery.projectId));

  const handleProjectChange = (nextProjectId: string) => {
    if (lockedProjectId) {
      if (nextProjectId) {
        router.push(`/projects/${encodeURIComponent(nextProjectId)}/gallery`);
      } else {
        router.push("/projects/gallery");
      }
      return;
    }
    gallery.setProjectId(nextProjectId);
  };

  const handleConfirmDelete = async () => {
    if (!deletingPhoto) return;
    try {
      await gallery.deletePhoto(deletingPhoto.id);
      if (lightboxIndex >= 0) {
        setLightboxIndex(-1);
      }
      toast.success(t("delete.success"));
      setDeletingPhoto(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("delete.failed"));
    }
  };

  const navLinks = [
    {
      id: "projects",
      label: t("nav.projects"),
      href: "/projects/gallery",
      icon: FolderKanban,
    },
    {
      id: "products",
      label: t("nav.products"),
      href: "/projects/gallery?scope=products",
      icon: Package,
    },
    {
      id: "assets",
      label: t("nav.assets"),
      href: "/projects/gallery?scope=assets",
      icon: Shapes,
    },
    {
      id: "coding",
      label: t("nav.coding"),
      href: "/projects/gallery?scope=coding",
      icon: Binary,
    },
    {
      id: "equipment",
      label: t("nav.equipment"),
      href: "/projects/gallery?scope=equipment",
      icon: Wrench,
    },
  ];
  const {
    activeKey: displayScope,
    isNavigating,
    handleLinkClick,
  } = useModuleRouteTransition<"projects" | "products" | "assets" | "coding" | "equipment">(scope);

  return (
    <div className="flex flex-col flex-1 min-h-full bg-panel dark:bg-background font-sans w-full relative">
      <AppHeader
        tag="ESP Gallery"
        onToggleMenu={() => setSidebarOpen(!sidebarOpen)}
        isMenuOpen={sidebarOpen}
        logoHref="/"
      />

      <div className="flex flex-1 w-full relative">
        <ModuleMobileSidebarTrigger isOpen={sidebarOpen} onOpen={() => setSidebarOpen(true)} />
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "flex flex-col shrink-0 sticky top-[var(--header-height)] self-start max-h-[calc(100dvh-var(--header-height)-var(--footer-height))] bg-panel/95 max-md:backdrop-blur-xl md:bg-transparent z-30 transition-[width,transform,opacity] duration-150 ease-out overflow-y-auto overflow-x-hidden border-none py-6",
            "absolute md:sticky start-0 top-0 md:top-[var(--header-height)]",
            sidebarOpen
              ? "w-64 translate-x-0 opacity-100 shadow-xl md:shadow-none"
              : "max-md:-translate-x-full max-md:rtl:translate-x-full max-md:opacity-0 max-md:pointer-events-none md:translate-x-0 md:rtl:translate-x-0 rtl:md:translate-x-0 md:opacity-100 md:pointer-events-auto w-[52px] sm:w-[64px]"
          )}
        >
          <TooltipProvider>
            <ModuleSidebarNav
              navKey="project-gallery"
              activeKey={displayScope}
              isOpen={sidebarOpen}
            >
              <ModuleSidebarToggle isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = displayScope === item.id;
                const linkEl = (
                  <Link
                    key={item.id}
                    href={item.href}
                    scroll={false}
                    data-sidebar-active={isActive ? "true" : undefined}
                    onMouseEnter={() => router.prefetch(item.href)}
                    onClick={(e) =>
                      handleLinkClick(
                        e,
                        item.id as "projects" | "products" | "assets" | "coding" | "equipment",
                        () => router.push(item.href, { scroll: false }),
                        () => {
                          if (typeof window !== "undefined" && window.innerWidth < 768) {
                            setSidebarOpen(false);
                          }
                        }
                      )
                    }
                    className={getModuleSidebarItemClass(sidebarOpen, isActive)}
                    aria-label={item.label}
                  >
                    <div className="size-[42px] shrink-0 flex items-center justify-center">
                      <Icon weight="duotone" className="size-5 shrink-0" />
                    </div>
                    <span
                      className={cn(
                        "inline-block text-sm whitespace-nowrap truncate overflow-hidden transition-[max-width,opacity,padding] duration-150 ease-out select-none",
                        isActive ? "font-semibold text-white" : "font-medium",
                        sidebarOpen ? "opacity-100 max-w-[170px] pe-3 ps-1" : "opacity-0 max-w-0 pe-0 ps-0 pointer-events-none"
                      )}
                    >
                      {item.label}
                    </span>
                  </Link>
                );

                if (!sidebarOpen) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                      <TooltipContent side={isRtl ? "left" : "right"} className="text-xs font-medium">
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return linkEl;
              })}
            </ModuleSidebarNav>
          </TooltipProvider>
        </aside>

        <main className="flex-1 w-full relative z-10 px-4 sm:px-8 py-5 max-w-7xl mx-auto space-y-5 animate-in fade-in duration-150">
          {isNavigating ? (
            <ModuleContentSkeleton />
          ) : (
            <>
              {/* Compact Content Heading */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-foreground">
                {activeProject
                  ? `${t("pageTitle")} — ${activeProject.name}`
                  : scope === "products"
                    ? t("productsTitle")
                    : scope === "assets"
                      ? t("assetsTitle")
                      : scope === "coding"
                        ? t("codingTitle")
                        : scope === "equipment"
                          ? t("equipmentTitle")
                          : t("pageTitle")}
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                {scope === "products"
                  ? t("productsSubtitle")
                  : scope === "assets"
                    ? t("assetsSubtitle")
                    : scope === "coding"
                      ? t("codingSubtitle")
                      : scope === "equipment"
                        ? t("equipmentSubtitle")
                        : t("pageSubtitle")}
              </p>
            </div>
            {lockedProjectId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/projects/gallery")}
                className="rounded-xl text-xs"
              >
                {t("toolbar.viewAllProjects")}
              </Button>
            )}
          </div>

          {/* Toolbar */}
          <GalleryToolbar
            scope={galleryScope}
            projects={projects}
            lockedProjectId={lockedProjectId}
            projectId={gallery.projectId}
            onProjectChange={handleProjectChange}
            search={gallery.search}
            onSearchChange={gallery.setSearch}
            categories={gallery.categories}
            categoryId={gallery.categoryId}
            onCategoryChange={gallery.setCategoryId}
            tags={gallery.tags}
            selectedTag={gallery.selectedTag}
            onTagChange={gallery.setSelectedTag}
            sortBy={gallery.sortBy}
            onSortChange={gallery.setSortBy}
            layoutMode={gallery.layoutMode}
            onLayoutModeChange={gallery.setLayoutMode}
            mediaType={gallery.mediaType}
            onMediaTypeChange={gallery.setMediaType}
            attachmentFilter={attachmentFilter}
            onAttachmentFilterChange={setAttachmentFilter}
            attachmentCounts={attachmentCounts}
            total={gallery.total}
            canUpload={canUpload}
            isAdmin={isAdmin}
            onOpenUpload={() => setIsUploadOpen(true)}
            onOpenCategoryManager={() => setIsCategoryManagerOpen(true)}
          />

          {/* Content Area */}
          {gallery.isLoading && gallery.photos.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
              {[
                "aspect-[4/3]",
                "aspect-[3/4]",
                "aspect-square",
                "aspect-[16/10]",
                "aspect-[3/4]",
                "aspect-[4/3]",
                "aspect-square",
                "aspect-[4/3]",
                "aspect-[3/4]",
                "aspect-[16/10]",
                "aspect-square",
                "aspect-[4/3]",
              ].map((ratio, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "relative w-full rounded-xl overflow-hidden border border-border/60 bg-muted/40 flex items-center justify-center",
                    ratio
                  )}
                >
                  <Skeleton className="absolute inset-0 rounded-none" />
                  <Camera className="size-5 text-muted-foreground/30 relative z-10 animate-pulse" />
                </div>
              ))}
            </div>
          ) : gallery.error && gallery.photos.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center rounded-2xl border border-dashed border-border bg-card p-6">
              <AlertCircle className="size-8 text-destructive" />
              <p className="text-xs text-muted-foreground">{gallery.error}</p>
              <Button type="button" variant="outline" size="sm" onClick={gallery.reloadAll} className="rounded-xl text-xs">
                {t("actions.retry")}
              </Button>
            </div>
          ) : gallery.photos.length === 0 ? (() => {
            const emptyState =
              gallery.mediaType === "model3d"
                ? {
                    icon: Cube,
                    title: isRtl ? "مدل سه‌بعدی یافت نشد" : "No 3D Models Found",
                    subtitle: isRtl
                      ? "مدل‌های سه‌بعدی (GLB/GLTF · حداکثر ۵۰MB) آپلود کنید یا فیلترها را تغییر دهید."
                      : "Upload GLB or GLTF 3D models (max 50 MB), or adjust your filters.",
                    btn: isRtl ? "آپلود مدل سه‌بعدی" : "Upload 3D Model",
                  }
                : gallery.mediaType === "video"
                  ? {
                      icon: VideoCamera,
                      title: isRtl ? "ویدیویی یافت نشد" : "No Videos Found",
                      subtitle: isRtl
                        ? "ویدیوهای MP4 یا WEBM (حداکثر ۱۰۰MB) آپلود کنید یا فیلترها را تغییر دهید."
                        : "Upload MP4 or WEBM videos (max 100 MB), or adjust your filters.",
                      btn: isRtl ? "آپلود ویدیو" : "Upload Video",
                    }
                  : gallery.mediaType === "image"
                    ? {
                        icon: Camera,
                        title: t("states.emptyTitle"),
                        subtitle: t("states.emptySubtitle"),
                        btn: t("upload.button"),
                      }
                    : {
                        icon: Images,
                        title: isRtl ? "فایلی یافت نشد" : "No Media Found",
                        subtitle: isRtl
                          ? "تصویر، مدل سه‌بعدی یا ویدیو آپلود کنید یا فیلترها را تغییر دهید."
                          : "Upload photos, 3D models, or videos, or adjust your filters.",
                        btn: isRtl ? "آپلود فایل" : "Upload Media",
                      };
            const EmptyIcon = emptyState.icon;
            return (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-center rounded-2xl border border-dashed border-border bg-card p-6">
                <EmptyIcon className="size-10 text-muted-foreground/50" weight="duotone" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">{emptyState.title}</p>
                  <p className="text-xs text-muted-foreground">{emptyState.subtitle}</p>
                </div>
                {canUpload && (
                  <Button type="button" size="sm" onClick={() => setIsUploadOpen(true)} className="rounded-xl text-xs">
                    {emptyState.btn}
                  </Button>
                )}
              </div>
            );
          })() : (
            <div className="space-y-4">
              {gallery.isFiltering && (
                <div className="h-0.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-1/3 rounded-full bg-primary animate-pulse" />
                </div>
              )}
              <div className={cn("transition-opacity duration-150", gallery.isFiltering && "opacity-75")}>
                <GalleryAlbumGrid
                  scope={galleryScope}
                  photos={displayedPhotos}
                  layoutMode={gallery.layoutMode}
                  attachedInfoMap={attachedInfoMap}
                  onSelectPhoto={(idx) => setLightboxIndex(idx)}
                  onEditPhoto={(photo) => setEditingPhoto(photo)}
                  onDeletePhoto={(photo) => setDeletingPhoto(photo)}
                />
              </div>

              {gallery.hasMore && (
                <div ref={loadMoreSentinelRef} className="flex justify-center py-4">
                  {gallery.isLoadingMore && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="size-4 animate-spin text-primary" />
                      <span>{t("states.loading")}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
            </>
          )}
        </main>
      </div>

      {/* Fullscreen Lightbox */}
      <GalleryLightboxViewer
        photos={displayedPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(-1)}
        onIndexChange={setLightboxIndex}
        onEditPhoto={(photo) => setEditingPhoto(photo)}
        onDeletePhoto={(photo) => setDeletingPhoto(photo)}
      />

      {/* Upload Dialog */}
      <GalleryUploadDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        scope={galleryScope}
        projects={projects}
        categories={gallery.categories}
        defaultProjectId={gallery.projectId}
        lockedProjectId={lockedProjectId}
        onUploaded={() => {
          gallery.reloadAll();
        }}
      />

      {/* Edit Metadata Dialog */}
      <GalleryEditPhotoDialog
        photo={editingPhoto}
        categories={gallery.categories}
        onClose={() => setEditingPhoto(null)}
        onSave={gallery.updatePhoto}
        onReplacePhoto={gallery.replacePhoto}
      />

      {/* Admin Category Manager */}
      {isAdmin && (
        <GalleryCategoryManagerDialog
          open={isCategoryManagerOpen}
          onOpenChange={setIsCategoryManagerOpen}
          scope={galleryScope}
          onChanged={gallery.refreshTaxonomies}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deletingPhoto)} onOpenChange={(open) => !open && setDeletingPhoto(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl p-5 bg-card border-border">
          <DialogHeader className="text-start">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Trash2 className="size-4 text-destructive" />
              <span>{t("delete.dialogTitle")}</span>
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground leading-relaxed text-start">
            {t("delete.confirmText", { title: deletingPhoto?.title || "" })}
          </p>
          <DialogFooter className="flex items-center justify-end gap-2 mt-4">
            <Button type="button" variant="outline" size="sm" onClick={() => setDeletingPhoto(null)} className="rounded-xl text-xs">
              {t("actions.cancel")}
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={handleConfirmDelete} className="rounded-xl text-xs">
              {t("actions.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// src/modules/project-gallery/components/GalleryToolbar.tsx
"use client";

import React, { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight, Columns as Columns3, Cube, GridFour as Grid2x2, GridFour as LayoutGrid, Image as ImageIcon, List, MagnifyingGlass as Search, Sliders as Settings2, SquaresFour, UploadSimple as Upload, VideoCamera, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import type { SimplifiedProject } from "@/modules/projects/types/simplified-projects.types";
import type {
  GalleryCategory,
  GalleryLayoutMode,
  GalleryMediaType,
  GalleryScope,
  GallerySortBy,
  GalleryTag,
} from "../types/gallery.types";

interface GalleryToolbarProps {
  scope: GalleryScope;
  projects: SimplifiedProject[];
  lockedProjectId?: string;
  projectId: string;
  onProjectChange: (projectId: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  categories: GalleryCategory[];
  categoryId: string;
  onCategoryChange: (categoryId: string) => void;
  tags: GalleryTag[];
  selectedTag: string;
  onTagChange: (tag: string) => void;
  sortBy: GallerySortBy;
  onSortChange: (sort: GallerySortBy) => void;
  layoutMode: GalleryLayoutMode;
  onLayoutModeChange: (mode: GalleryLayoutMode) => void;
  mediaType?: "" | GalleryMediaType;
  onMediaTypeChange?: (type: "" | GalleryMediaType) => void;
  total: number;
  canUpload: boolean;
  isAdmin: boolean;
  onOpenUpload: () => void;
  onOpenCategoryManager: () => void;
}

export function GalleryToolbar({
  scope,
  projects,
  lockedProjectId,
  projectId,
  onProjectChange,
  search,
  onSearchChange,
  categories,
  categoryId,
  onCategoryChange,
  tags,
  selectedTag,
  onTagChange,
  sortBy,
  onSortChange,
  layoutMode,
  onLayoutModeChange,
  mediaType = "",
  onMediaTypeChange,
  total,
  canUpload,
  isAdmin,
  onOpenUpload,
  onOpenCategoryManager,
}: GalleryToolbarProps) {
  const t = useTranslations("ProjectGallery");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const { rootCategories, childrenByParent, activePathIds, categoryById } = useMemo(() => {
    const byId = new Map<string, GalleryCategory>();
    const childrenMap = new Map<string, GalleryCategory[]>();
    const roots: GalleryCategory[] = [];

    for (const cat of categories) {
      byId.set(cat.id, cat);
    }
    for (const cat of categories) {
      if (cat.parent_id && byId.has(cat.parent_id)) {
        const list = childrenMap.get(cat.parent_id) || [];
        list.push(cat);
        childrenMap.set(cat.parent_id, list);
      } else {
        roots.push(cat);
      }
    }

    const pathIds: string[] = [];
    let currId = categoryId;
    const seen = new Set<string>();
    while (currId && byId.has(currId) && !seen.has(currId)) {
      seen.add(currId);
      pathIds.unshift(currId);
      currId = byId.get(currId)?.parent_id || "";
    }

    return {
      rootCategories: roots,
      childrenByParent: childrenMap,
      activePathIds: pathIds,
      categoryById: byId,
    };
  }, [categories, categoryId]);

  const activeSet = useMemo(() => new Set(activePathIds), [activePathIds]);
  const SubArrow = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-3">
      {/* Row 1: Search, Project Selector, Sort, View Switch, Count, Upload */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("toolbar.searchPlaceholder")}
            className="h-9 ps-9 pe-8 text-xs rounded-xl bg-card"
          />
          {search && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onSearchChange("")}
              className="absolute top-1/2 -translate-y-1/2 end-1.5 size-6 rounded-full"
              aria-label={t("toolbar.clearSearch")}
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>

        {/* Project Selector (Projects scope only) */}
        {scope === "project" && !lockedProjectId && (
          <Combobox
            value={projectId || "__all__"}
            onChange={(val) => onProjectChange(val === "__all__" ? "" : val)}
            allowClear={false}
            placeholder={t("toolbar.allProjects")}
            triggerClassName="w-[210px] h-9 text-xs rounded-xl bg-card"
            options={[
              { value: "__all__", label: t("toolbar.allProjects") },
              ...projects.map((proj) => ({
                value: proj.id,
                label: proj.espNumber ? `${proj.espNumber} — ${proj.name}` : proj.name,
              })),
            ]}
          />
        )}

        {/* Sort */}
        <Combobox
          value={sortBy}
          onChange={(v) => onSortChange(v as GallerySortBy)}
          allowClear={false}
          triggerClassName="w-[150px] h-9 text-xs rounded-xl bg-card"
          options={[
            { value: "newest", label: t("sort.newest") },
            { value: "oldest", label: t("sort.oldest") },
            { value: "sort_order", label: t("sort.custom") },
          ]}
        />

        {/* Media Type Filter (All / Photos / 3D / Video) */}
        {onMediaTypeChange && (
          <div className="flex items-center p-0.5 rounded-xl bg-muted/60 border border-border/60">
            {[
              { id: "" as const, en: "All", fa: "همه", icon: SquaresFour },
              { id: "image" as const, en: "Photos", fa: "تصاویر", icon: ImageIcon },
              { id: "model3d" as const, en: "3D", fa: "سه‌بعدی", icon: Cube },
              { id: "video" as const, en: "Video", fa: "ویدیو", icon: VideoCamera },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = mediaType === opt.id;
              return (
                <Button
                  key={opt.id || "all"}
                  type="button"
                  variant={active ? "default" : "ghost"}
                  size="sm"
                  onClick={() => onMediaTypeChange(opt.id)}
                  className={cn(
                    "h-8 rounded-lg px-2.5 text-[11px] gap-1 font-medium",
                    !active && "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />
                  <span className="hidden sm:inline">{isRtl ? opt.fa : opt.en}</span>
                </Button>
              );
            })}
          </div>
        )}

        {/* Layout Mode Switch */}
        <div className="flex items-center p-0.5 rounded-xl bg-muted/60 border border-border/60">
          <Button
            type="button"
            variant={layoutMode === "masonry" ? "default" : "ghost"}
            size="icon-xs"
            onClick={() => onLayoutModeChange("masonry")}
            className="size-8 rounded-lg"
            title={t("toolbar.masonryView")}
          >
            <LayoutGrid className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={layoutMode === "grid" ? "default" : "ghost"}
            size="icon-xs"
            onClick={() => onLayoutModeChange("grid")}
            className="size-8 rounded-lg"
            title={t("toolbar.gridView")}
          >
            <Grid2x2 className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={layoutMode === "columns" ? "default" : "ghost"}
            size="icon-xs"
            onClick={() => onLayoutModeChange("columns")}
            className="size-8 rounded-lg"
            title={t("toolbar.columnsView")}
          >
            <Columns3 className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant={layoutMode === "list" ? "default" : "ghost"}
            size="icon-xs"
            onClick={() => onLayoutModeChange("list")}
            className="size-8 rounded-lg"
            title={t("toolbar.listView")}
          >
            <List className="size-3.5" />
          </Button>
        </div>

        {/* Count Badge */}
        <Badge variant="secondary" className={cn("h-9 px-3 rounded-xl text-xs font-medium", isRtl && "fa-num")}>
          {formatLocaleNumber(total, isRtl)} {t("toolbar.photosCount")}
        </Badge>

        <div className="ms-auto flex items-center gap-2">
          {isAdmin && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCategoryManager}
              className="h-9 rounded-xl text-xs gap-1.5"
            >
              <Settings2 className="size-3.5" />
              <span className="hidden sm:inline">{t("categories.manage")}</span>
            </Button>
          )}

          {canUpload && (
            <Button
              type="button"
              size="sm"
              onClick={onOpenUpload}
              className="h-9 rounded-xl text-xs font-semibold gap-1.5 shadow-xs"
            >
              <Upload className="size-3.5" />
              <span>{t("upload.button")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Row 2: Project Number Filter Pills (Projects scope only) */}
      {scope === "project" && !lockedProjectId && projects.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            type="button"
            variant={projectId === "" ? "default" : "outline"}
            size="xs"
            onClick={() => onProjectChange("")}
            className="h-7 rounded-full px-3 text-xs"
          >
            {t("toolbar.allProjects")}
          </Button>
          {projects.map((proj) => {
            const active = projectId === proj.id;
            const codeLabel = proj.espNumber || proj.name;
            return (
              <Button
                key={proj.id}
                type="button"
                variant={active ? "default" : "outline"}
                size="xs"
                onClick={() => onProjectChange(active ? "" : proj.id)}
                title={proj.name}
                className="h-7 rounded-full px-3 text-xs font-mono"
                dir="ltr"
              >
                {codeLabel}
              </Button>
            );
          })}
        </div>
      )}

      {/* Row 3: Category Filter Pills (Hierarchical drill-down for nested categories) */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            type="button"
            variant={categoryId === "" ? "default" : "outline"}
            size="xs"
            onClick={() => onCategoryChange("")}
            className="h-7 rounded-full px-3 text-xs"
          >
            {t("categories.all")}
          </Button>
          {rootCategories
            .filter((cat) =>
              scope === "product"
                ? cat.id.startsWith("esp-dir-") && (cat.photo_count > 0 || activeSet.has(cat.id))
                : true
            )
            .map((cat) => {
            const active = categoryId === cat.id || activeSet.has(cat.id);
            return (
              <Button
                key={cat.id}
                type="button"
                variant={active ? "default" : "outline"}
                size="xs"
                onClick={() => onCategoryChange(categoryId === cat.id ? "" : cat.id)}
                className="h-7 rounded-full px-3 text-xs gap-1.5"
              >
                <span>{isRtl ? cat.name_fa : cat.name_en}</span>
                {cat.photo_count > 0 && (
                  <span className={cn("text-[10px] opacity-75", isRtl && "fa-num")}>
                    {formatLocaleNumber(cat.photo_count, isRtl)}
                  </span>
                )}
              </Button>
            );
          })}
        </div>

        {activePathIds.map((ancestorId, depthIdx) => {
          const children = (childrenByParent.get(ancestorId) || []).filter(
            (child) => scope !== "product" || child.photo_count > 0 || activeSet.has(child.id)
          );
          if (children.length === 0) return null;
          const ancestor = categoryById.get(ancestorId);
          const ancestorLabel = ancestor ? (isRtl ? ancestor.name_fa : ancestor.name_en) : "";
          const levelStyles = [
            {
              wrap: "border-sky-500/25 border-s-sky-500 bg-sky-500/[0.06] dark:bg-sky-500/[0.09]",
              label: "border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300",
              activeBtn: "border-sky-600 bg-sky-600 text-white hover:bg-sky-700 hover:text-white",
              inactiveBtn: "border-sky-500/25 bg-background/90 text-foreground hover:border-sky-500/60 hover:bg-sky-500/10",
              indent: "ms-2 sm:ms-3",
            },
            {
              wrap: "border-emerald-500/25 border-s-emerald-500 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.09]",
              label: "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
              activeBtn: "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white",
              inactiveBtn: "border-emerald-500/25 bg-background/90 text-foreground hover:border-emerald-500/60 hover:bg-emerald-500/10",
              indent: "ms-4 sm:ms-7",
            },
            {
              wrap: "border-amber-500/25 border-s-amber-500 bg-amber-500/[0.06] dark:bg-amber-500/[0.09]",
              label: "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300",
              activeBtn: "border-amber-600 bg-amber-600 text-white hover:bg-amber-700 hover:text-white",
              inactiveBtn: "border-amber-500/25 bg-background/90 text-foreground hover:border-amber-500/60 hover:bg-amber-500/10",
              indent: "ms-6 sm:ms-11",
            },
          ];
          const style = levelStyles[Math.min(depthIdx, levelStyles.length - 1)];

          return (
            <div
              key={`sub-${ancestorId}`}
              className={cn(
                "flex items-center gap-1.5 flex-wrap rounded-xl border border-s-[3px] px-3 py-2 animate-in fade-in duration-150",
                style.wrap,
                style.indent
              )}
            >
              {ancestorLabel && (
                <span
                  className={cn(
                    "inline-flex h-6 shrink-0 items-center gap-1 rounded-md border px-2 text-[10.5px] font-semibold",
                    style.label
                  )}
                >
                  <span>{ancestorLabel}</span>
                  <SubArrow className="size-3 opacity-80" />
                </span>
              )}
              {children.map((child) => {
                const active = categoryId === child.id || activeSet.has(child.id);
                return (
                  <Button
                    key={child.id}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      onCategoryChange(categoryId === child.id ? (child.parent_id || "") : child.id)
                    }
                    className={cn(
                      "h-7 rounded-lg border px-2.5 text-xs font-medium gap-1.5 transition-colors",
                      active ? style.activeBtn : style.inactiveBtn
                    )}
                  >
                    <span>{isRtl ? child.name_fa : child.name_en}</span>
                    {child.photo_count > 0 && (
                      <span
                        className={cn(
                          "rounded px-1 py-0 text-[10px] tabular-nums",
                          active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
                          isRtl && "fa-num"
                        )}
                      >
                        {formatLocaleNumber(child.photo_count, isRtl)}
                      </span>
                    )}
                  </Button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

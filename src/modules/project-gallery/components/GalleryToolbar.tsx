// src/modules/project-gallery/components/GalleryToolbar.tsx
"use client";

import React, { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  Columns3,
  Grid2x2,
  LayoutGrid,
  List,
  Search,
  Settings2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatLocaleNumber } from "@/lib/format-number";
import type { SimplifiedProject } from "@/modules/projects/types/simplified-projects.types";
import type {
  GalleryCategory,
  GalleryLayoutMode,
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
  total,
  canUpload,
  isAdmin,
  onOpenUpload,
  onOpenCategoryManager,
}: GalleryToolbarProps) {
  const t = useTranslations("ProjectGallery");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const { rootCategories, childrenByParent, activePathIds } = useMemo(() => {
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

    return { rootCategories: roots, childrenByParent: childrenMap, activePathIds: pathIds };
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
          <Select
            value={projectId || "__all__"}
            onValueChange={(val) => onProjectChange(val === "__all__" ? "" : val)}
          >
            <SelectTrigger className="w-[210px] h-9 text-xs rounded-xl bg-card">
              <SelectValue placeholder={t("toolbar.allProjects")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__" className="text-xs">
                {t("toolbar.allProjects")}
              </SelectItem>
              {projects.map((proj) => (
                <SelectItem key={proj.id} value={proj.id} className="text-xs">
                  {proj.espNumber ? `${proj.espNumber} — ${proj.name}` : proj.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Sort */}
        <Select value={sortBy} onValueChange={(v) => onSortChange(v as GallerySortBy)}>
          <SelectTrigger className="w-[150px] h-9 text-xs rounded-xl bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest" className="text-xs">{t("sort.newest")}</SelectItem>
            <SelectItem value="oldest" className="text-xs">{t("sort.oldest")}</SelectItem>
            <SelectItem value="sort_order" className="text-xs">{t("sort.custom")}</SelectItem>
          </SelectContent>
        </Select>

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
          {rootCategories.map((cat) => {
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

        {activePathIds.map((ancestorId) => {
          const children = childrenByParent.get(ancestorId);
          if (!children || children.length === 0) return null;
          return (
            <div
              key={`sub-${ancestorId}`}
              className="flex items-center gap-1.5 flex-wrap ps-3 border-s-2 border-primary/30"
            >
              <SubArrow className="size-3.5 text-muted-foreground shrink-0" />
              {children.map((child) => {
                const active = categoryId === child.id || activeSet.has(child.id);
                return (
                  <Button
                    key={child.id}
                    type="button"
                    variant={active ? "default" : "outline"}
                    size="xs"
                    onClick={() =>
                      onCategoryChange(categoryId === child.id ? (child.parent_id || "") : child.id)
                    }
                    className="h-7 rounded-full px-3 text-xs gap-1.5"
                  >
                    <span>{isRtl ? child.name_fa : child.name_en}</span>
                    {child.photo_count > 0 && (
                      <span className={cn("text-[10px] opacity-75", isRtl && "fa-num")}>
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

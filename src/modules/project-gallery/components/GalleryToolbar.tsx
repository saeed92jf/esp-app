// src/modules/project-gallery/components/GalleryToolbar.tsx
"use client";

import React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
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
                  {proj.name}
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

      {/* Row 2: Category Filter Pills */}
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
        {categories.map((cat) => {
          const active = categoryId === cat.id;
          return (
            <Button
              key={cat.id}
              type="button"
              variant={active ? "default" : "outline"}
              size="xs"
              onClick={() => onCategoryChange(active ? "" : cat.id)}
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

      {/* Row 3: Tag Filter Pills (when tags exist) */}
      {tags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-medium text-muted-foreground me-1">
            {t("toolbar.tagsLabel")}:
          </span>
          {selectedTag && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onTagChange("")}
              className="h-6 rounded-full px-2 text-[11px] text-muted-foreground"
            >
              {t("toolbar.clearTag")}
            </Button>
          )}
          {tags.slice(0, 15).map((tag) => {
            const active = selectedTag.toLowerCase() === tag.name.toLowerCase();
            return (
              <Button
                key={tag.id}
                type="button"
                variant={active ? "secondary" : "ghost"}
                size="xs"
                onClick={() => onTagChange(active ? "" : tag.name)}
                className={cn(
                  "h-6 rounded-full px-2.5 text-[11px] border",
                  active ? "border-primary/40 text-primary bg-primary/10" : "border-border/60 text-muted-foreground"
                )}
              >
                #{tag.name}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}

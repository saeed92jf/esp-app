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

      {/* Row 3: Compact Category Filter Bar (Single-row horizontal cascading Combobox for nested scopes) */}
      {(() => {
        const hasNestedCategories =
          scope === "product" ||
          categories.some((c) => c.parent_id && categoryById.has(c.parent_id));

        if (!hasNestedCategories) {
          return (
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
          );
        }

        const LEVEL_META = [
          {
            en: "Field",
            fa: "حوزه",
            allEn: "All Fields",
            allFa: "همه حوزه‌ها",
            dot: "bg-primary",
            trigger: "border-primary/40 bg-primary/[0.06] text-foreground",
          },
          {
            en: "Category",
            fa: "دسته",
            allEn: "All Categories",
            allFa: "همه دسته‌ها",
            dot: "bg-sky-500",
            trigger: "border-sky-500/45 bg-sky-500/[0.07] text-foreground",
          },
          {
            en: "Type",
            fa: "نوع",
            allEn: "All Types",
            allFa: "همه انواع",
            dot: "bg-emerald-500",
            trigger: "border-emerald-500/45 bg-emerald-500/[0.07] text-foreground",
          },
          {
            en: "Sub-Type",
            fa: "زیرنوع",
            allEn: "All Sub-Types",
            allFa: "همه زیرنوع‌ها",
            dot: "bg-amber-500",
            trigger: "border-amber-500/45 bg-amber-500/[0.07] text-foreground",
          },
        ];

        const filteredRoots = rootCategories.filter((cat) =>
          scope === "product"
            ? cat.id.startsWith("esp-dir-") && (cat.photo_count > 0 || activeSet.has(cat.id))
            : true
        );

        const levels: Array<{
          depth: number;
          parentFallback: string;
          selectedValue: string;
          items: GalleryCategory[];
        }> = [
          {
            depth: 0,
            parentFallback: "",
            selectedValue: activePathIds[0] || "",
            items: filteredRoots,
          },
        ];

        for (let i = 0; i < activePathIds.length; i++) {
          const ancestorId = activePathIds[i];
          const children = (childrenByParent.get(ancestorId) || []).filter(
            (child) => scope !== "product" || child.photo_count > 0 || activeSet.has(child.id)
          );
          if (children.length === 0) break;
          levels.push({
            depth: i + 1,
            parentFallback: ancestorId,
            selectedValue: activePathIds[i + 1] || "",
            items: children,
          });
        }

        return (
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-border/70 bg-card/80 px-2.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {levels.map((lvl) => {
              const meta = LEVEL_META[Math.min(lvl.depth, LEVEL_META.length - 1)];
              const hasSelection = Boolean(lvl.selectedValue);
              const allValue = "__level_all__";

              return (
                <React.Fragment key={`lvl-${lvl.depth}-${lvl.parentFallback || "root"}`}>
                  {lvl.depth > 0 && (
                    <SubArrow className="size-3.5 shrink-0 text-muted-foreground/70" />
                  )}
                  <div className="shrink-0 animate-in fade-in duration-150">
                    <Combobox
                      value={lvl.selectedValue || allValue}
                      onChange={(val) => {
                        if (!val || val === allValue) {
                          onCategoryChange(lvl.parentFallback);
                        } else {
                          onCategoryChange(val);
                        }
                      }}
                      allowClear={false}
                      fullWidth={false}
                      size="sm"
                      placeholder={isRtl ? meta.fa : meta.en}
                      searchPlaceholder={
                        isRtl ? `جستجو در ${meta.fa}...` : `Search ${meta.en}...`
                      }
                      triggerClassName={cn(
                        "h-8 min-w-[132px] max-w-[230px] rounded-lg px-2.5 text-xs font-medium transition-colors",
                        hasSelection
                          ? meta.trigger
                          : "border-border/70 bg-background text-muted-foreground hover:text-foreground"
                      )}
                      options={[
                        {
                          value: allValue,
                          label: isRtl ? meta.allFa : meta.allEn,
                          searchTerms: ["all", "همه"],
                        },
                        ...lvl.items.map((c) => ({
                          value: c.id,
                          label: isRtl ? c.name_fa : c.name_en,
                          hint: c.photo_count > 0 ? formatLocaleNumber(c.photo_count, isRtl) : undefined,
                          hintClassName: cn("font-mono text-[10px] tabular-nums", isRtl && "fa-num"),
                          searchTerms: [c.name_en, c.name_fa, c.slug],
                          icon: (
                            <span
                              className={cn(
                                "size-2 shrink-0 rounded-full",
                                hasSelection && lvl.selectedValue === c.id ? meta.dot : "bg-muted-foreground/35"
                              )}
                            />
                          ),
                        })),
                      ]}
                    />
                  </div>
                </React.Fragment>
              );
            })}

            {categoryId && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onCategoryChange("")}
                title={isRtl ? "پاک کردن فیلتر دسته" : "Clear category filter"}
                className="ms-auto size-7 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
        );
      })()}
    </div>
  );
}

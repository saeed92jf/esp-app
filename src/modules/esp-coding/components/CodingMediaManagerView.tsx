"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { Images } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";

interface CodingMediaProduct {
  id: string;
  slug: string;
  code: string;
  categoryId: string;
  nameEn: string;
  nameFa: string;
  productionCategory: string;
  internalProduct: string;
  imageUrl: string;
  defaultImageUrl: string;
  source: "gallery" | "coding-docs";
  isOverridden: boolean;
  updatedAt: string | null;
}

interface MediaAsset {
  name: string;
  url: string;
  folder: string;
}

export function CodingMediaManagerView() {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<CodingMediaProduct[]>([]);
  const [galleryImages, setGalleryImages] = useState<MediaAsset[]>([]);
  const [codingDocsImages, setCodingDocsImages] = useState<MediaAsset[]>([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "gallery" | "coding-docs" | "custom">("all");

  const [editing, setEditing] = useState<CodingMediaProduct | null>(null);
  const [pickerTab, setPickerTab] = useState<"gallery" | "coding-docs">("gallery");
  const [pickerSearch, setPickerSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const loadMedia = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/esp-coding/media");
      if (!res.ok) throw new Error("Failed to load media");
      const data = await res.json();
      setProducts(data.products || []);
      setGalleryImages(data.galleryImages || []);
      setCodingDocsImages(data.codingDocsImages || []);
    } catch {
      toast.error(isFa ? "خطا در بارگذاری تصاویر کدینگ" : "Failed to load coding media");
    } finally {
      setLoading(false);
    }
  }, [isFa]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const categoryOptions = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.productionCategory).filter(Boolean))).sort();
    return [
      { value: "all", label: isFa ? "همه دسته‌ها" : "All Categories" },
      ...cats.map((c) => ({ value: c, label: c })),
    ];
  }, [products, isFa]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.productionCategory !== categoryFilter) return false;
      if (sourceFilter === "custom" && !p.isOverridden) return false;
      if (sourceFilter === "gallery" && p.source !== "gallery") return false;
      if (sourceFilter === "coding-docs" && p.source !== "coding-docs") return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.nameFa.toLowerCase().includes(q) ||
        p.internalProduct.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, sourceFilter]);

  const pickerAssets = useMemo(() => {
    const list = pickerTab === "gallery" ? galleryImages : codingDocsImages;
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) => a.name.toLowerCase().includes(q) || a.folder.toLowerCase().includes(q)
    );
  }, [pickerTab, galleryImages, codingDocsImages, pickerSearch]);

  const handleAssign = async (asset: MediaAsset) => {
    if (!editing) return;
    try {
      setSaving(true);
      const res = await fetchWithTimeout("/api/esp-coding/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: editing.code,
          imageUrl: asset.url,
          source: pickerTab,
        }),
      }, 20000);
      if (!res.ok) throw new Error("Save failed");
      setProducts((prev) =>
        prev.map((p) =>
          p.code === editing.code
            ? { ...p, imageUrl: asset.url, source: pickerTab, isOverridden: true }
            : p
        )
      );
      toast.success(isFa ? "تصویر کدینگ ذخیره شد" : "Coding image updated");
      setEditing(null);
    } catch {
      toast.error(isFa ? "خطا در ذخیره تصویر" : "Failed to save image");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (item: CodingMediaProduct) => {
    try {
      setSaving(true);
      const res = await fetchWithTimeout("/api/esp-coding/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: item.code, reset: true }),
      }, 20000);
      if (!res.ok) throw new Error("Reset failed");
      setProducts((prev) =>
        prev.map((p) =>
          p.code === item.code
            ? { ...p, imageUrl: p.defaultImageUrl, source: "gallery", isOverridden: false }
            : p
        )
      );
      toast.success(isFa ? "تصویر به گالری پیش‌فرض بازگردانی شد" : "Reset to default gallery image");
      setEditing(null);
    } catch {
      toast.error(isFa ? "خطا در بازگردانی تصویر" : "Failed to reset image");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir={isFa ? "rtl" : "ltr"} className="space-y-5 animate-in fade-in duration-150">
      {/* Page Title & Subtitle */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-black text-foreground sm:text-xl">
            <Images weight="duotone" className="size-5 text-primary" />
            <span>{isFa ? "گالری و مدیریت تصاویر کدینگ" : "Coding Media & Gallery"}</span>
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isFa
              ? "مدیریت متمرکز تصاویر کدهای محصول با منبع گالری محصولات و مستندات فنی کدینگ"
              : "Manage coding product images sourced from the Product Gallery and Coding Docs"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs">
            {filteredProducts.length} / {products.length}
          </Badge>
          <Button variant="outline" size="sm" onClick={loadMedia} disabled={loading}>
            <Icon name="Refresh" className={cn("size-3.5", loading && "animate-spin")} />
            <span>{isFa ? "به‌روزرسانی" : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isFa ? "جستجو بر اساس کد یا نام محصول..." : "Search by code or product name..."}
            className="h-9"
          />
        </div>
        <div className="w-full sm:w-56">
          <Combobox
            options={categoryOptions}
            value={categoryFilter}
            onChange={(v) => setCategoryFilter(v || "all")}
            placeholder={isFa ? "دسته‌بندی" : "Category"}
          />
        </div>
        <Tabs value={sourceFilter} onValueChange={(v) => setSourceFilter(v as typeof sourceFilter)}>
          <TabsList>
            <TabsTrigger value="all">{isFa ? "همه" : "All"}</TabsTrigger>
            <TabsTrigger value="gallery">{isFa ? "گالری" : "Gallery"}</TabsTrigger>
            <TabsTrigger value="coding-docs">{isFa ? "مستندات" : "Docs"}</TabsTrigger>
            <TabsTrigger value="custom">{isFa ? "سفارشی" : "Custom"}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((item) => (
            <Card key={item.code} className="overflow-hidden border-border/70">
              <div className="relative flex h-44 items-center justify-center bg-white p-3 dark:bg-zinc-900">
                <img
                  src={item.imageUrl}
                  alt={item.nameEn}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
                <Badge
                  dir="ltr"
                  className="absolute start-2 top-2 rounded-sm font-mono text-[10px]"
                >
                  {item.code}
                </Badge>
                {item.isOverridden && (
                  <Badge
                    variant="secondary"
                    className="absolute end-2 top-2 rounded-sm text-[10px]"
                  >
                    {isFa ? "سفارشی" : "Custom"}
                  </Badge>
                )}
              </div>
              <CardContent className="space-y-2 p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">
                    {isFa ? item.nameFa : item.nameEn}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {item.productionCategory} / {item.internalProduct}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Badge variant="outline" className="text-[10px]">
                    {item.source === "coding-docs"
                      ? isFa ? "مستندات فنی" : "Coding Docs"
                      : isFa ? "گالری محصولات" : "Gallery"}
                  </Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing(item);
                      setPickerTab(item.source);
                      setPickerSearch("");
                    }}
                    className="h-7 text-xs"
                  >
                    <Icon name="Edit" className="size-3.5" />
                    <span>{isFa ? "تغییر تصویر" : "Change"}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Gallery Picker Dialog */}
      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="flex max-h-[85vh] max-w-3xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b border-border/70 px-5 py-4">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Images weight="duotone" className="size-4 text-primary" />
              <span>
                {isFa ? "انتخاب تصویر از گالری" : "Select Image from Gallery"}
                {editing ? ` — ${editing.code}` : ""}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 border-b border-border/60 px-5 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Tabs value={pickerTab} onValueChange={(v) => setPickerTab(v as "gallery" | "coding-docs")}>
                <TabsList>
                  <TabsTrigger value="gallery">{isFa ? "گالری محصولات" : "Product Gallery"}</TabsTrigger>
                  <TabsTrigger value="coding-docs">{isFa ? "مستندات فنی کدینگ" : "Coding Docs"}</TabsTrigger>
                </TabsList>
              </Tabs>
              <Input
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder={isFa ? "فیلتر نام فایل یا محصول..." : "Filter by name or folder..."}
                className="h-8 flex-1"
              />
            </div>
          </div>

          <div className="grid max-h-[50vh] grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-3 md:grid-cols-4">
            {pickerAssets.map((asset) => (
              <Button
                key={asset.url}
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => handleAssign(asset)}
                className={cn(
                  "flex h-auto flex-col items-stretch gap-1.5 overflow-hidden rounded-lg p-2",
                  editing?.imageUrl === asset.url && "border-primary ring-2 ring-primary/20"
                )}
              >
                <div className="flex h-24 w-full items-center justify-center rounded bg-white p-1 dark:bg-zinc-900">
                  <img
                    src={asset.url}
                    alt={asset.name}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="truncate text-[10px] font-medium text-foreground">
                  {asset.name}
                </span>
              </Button>
            ))}
          </div>

          <DialogFooter className="mx-0 mb-0 flex items-center justify-between border-t border-border/70 px-5 py-3.5">
            <div>
              {editing?.isOverridden && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={() => editing && handleReset(editing)}
                >
                  <Icon name="Refresh" className="size-3.5" />
                  <span>{isFa ? "بازگردانی به پیش‌فرض" : "Reset to Default"}</span>
                </Button>
              )}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
              {isFa ? "بستن" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

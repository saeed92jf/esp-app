"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import {
  Database,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
  Pencil,
  Layers,
  Sparkles,
  CheckCircle2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { universalSearchService } from "../services/search.service";
import type { SearchCategory, SearchDbStats, SearchItem } from "../types/search.types";

interface SearchDbManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMutated?: () => void;
}

type ManagerTab = "add" | "items" | "sources";

export function SearchDbManagerDialog({
  open,
  onOpenChange,
  onMutated,
}: SearchDbManagerDialogProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [activeTab, setActiveTab] = useState<ManagerTab>("add");
  const [stats, setStats] = useState<SearchDbStats | null>(null);
  const [customItems, setCustomItems] = useState<SearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReindexing, setIsReindexing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleFa, setTitleFa] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [href, setHref] = useState("/");
  const [category, setCategory] = useState<SearchCategory>("modules");
  const [badgeFa, setBadgeFa] = useState("");
  const [badgeEn, setBadgeEn] = useState("");
  const [keywords, setKeywords] = useState("");
  const [snippetFa, setSnippetFa] = useState("");
  const [snippetEn, setSnippetEn] = useState("");

  const categoryOptions: ComboboxOption[] = [
    { value: "modules", label: isRtl ? "ماژول / ابزار سایت" : "Module / Tool" },
    { value: "projects", label: isRtl ? "پروژه" : "Project" },
    { value: "tasks", label: isRtl ? "تسک / وظیفه" : "Task" },
    { value: "customers", label: isRtl ? "کارفرما / صنعت" : "Client / Customer" },
    { value: "assets", label: isRtl ? "تجهیز صنعتی" : "Industrial Asset" },
    { value: "warehouse", label: isRtl ? "کالای انبار" : "Warehouse SKU" },
    { value: "coding", label: isRtl ? "کدینگ محصول" : "ESP Coding" },
    { value: "personnel", label: isRtl ? "پرسنل / دایرکتوری" : "Personnel" },
    { value: "community", label: isRtl ? "تالار گفتگو" : "Community" },
    { value: "gallery", label: isRtl ? "گالری تصاویر" : "Gallery" },
    { value: "dictionary", label: isRtl ? "واژه‌نامه / استاندارد" : "Dictionary / Standard" },
    { value: "videos", label: isRtl ? "ویدیو آموزشی" : "Video" },
    { value: "didYouKnow", label: isRtl ? "دانستنی علمی" : "Science Insight" },
  ];

  const resetForm = () => {
    setEditingId(null);
    setTitleFa("");
    setTitleEn("");
    setHref("/");
    setCategory("modules");
    setBadgeFa("");
    setBadgeEn("");
    setKeywords("");
    setSnippetFa("");
    setSnippetEn("");
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [s, list] = await Promise.all([
        universalSearchService.getStats(),
        universalSearchService.listDbItems({ manualOnly: true, limit: 100 }),
      ]);
      setStats(s);
      setCustomItems(list.items || []);
    } catch {
      // Ignore transient load error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open]);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleFa.trim() || !href.trim()) {
      toast.error(isRtl ? "عنوان و مسیر لینک الزامی است" : "Title and href are required");
      return;
    }

    const normalizedHref =
      href.trim().startsWith("/") || href.trim().startsWith("http")
        ? href.trim()
        : `/${href.trim()}`;

    const payload = {
      titleFa: titleFa.trim(),
      titleEn: titleEn.trim() || titleFa.trim(),
      href: normalizedHref,
      category,
      badgeFa: badgeFa.trim() || undefined,
      badgeEn: badgeEn.trim() || undefined,
      keywords,
      snippetFa: snippetFa.trim() || undefined,
      snippetEn: snippetEn.trim() || undefined,
    };

    setIsSaving(true);
    try {
      if (editingId) {
        await universalSearchService.updateDbItem(editingId, payload);
        toast.success(isRtl ? "آیتم در دیتابیس جستجو به‌روزرسانی شد" : "Search DB item updated");
      } else {
        await universalSearchService.addDbItem(payload);
        toast.success(
          isRtl
            ? "آیتم جدید در دیتابیس جستجو ثبت و ایندکس شد"
            : "Item added & indexed in Search DB"
        );
      }
      resetForm();
      await loadData();
      onMutated?.();
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت آیتم" : "Failed to save item"));
    } finally {
      setIsSaving(false);
    }
  };

  const startEdit = (item: SearchItem) => {
    setEditingId(item.id);
    setTitleFa(item.title || "");
    setTitleEn(item.titleEn || "");
    setHref(item.href || "/");
    setCategory((item.category as SearchCategory) || "modules");
    setBadgeFa(item.badge || "");
    setBadgeEn(item.badgeEn || "");
    setKeywords(Array.isArray(item.keywords) ? item.keywords.join("، ") : "");
    setSnippetFa(item.snippet || "");
    setSnippetEn(item.snippetEn || "");
    setActiveTab("add");
  };

  const handleReindex = async () => {
    setIsReindexing(true);
    try {
      const res = await universalSearchService.reindexDb(true);
      setStats(res.stats);
      toast.success(
        isRtl
          ? `ایندکس دیتابیس کامل به‌روز شد (${res.stats.totalDocuments} رکورد)`
          : `Search DB re-indexed (${res.stats.totalDocuments} records)`
      );
      onMutated?.();
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در بازسازی ایندکس" : "Re-index failed"));
    } finally {
      setIsReindexing(false);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await universalSearchService.deleteDbItem(docId);
      setCustomItems((prev) => prev.filter((it) => it.id !== docId));
      const s = await universalSearchService.getStats();
      if (s) setStats(s);
      if (editingId === docId) resetForm();
      toast.success(isRtl ? "آیتم از دیتابیس جستجو حذف شد" : "Item deleted from Search DB");
      onMutated?.();
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در حذف آیتم" : "Delete failed"));
    }
  };

  const projectsTasksCount =
    (stats?.byCategory?.projects || 0) + (stats?.byCategory?.tasks || 0);
  const assetsCodingCount =
    (stats?.byCategory?.assets || 0) + (stats?.byCategory?.coding || 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        dir={isRtl ? "rtl" : "ltr"}
        className="sm:max-w-3xl h-[min(680px,88dvh)] p-0 overflow-hidden rounded-2xl border-border/70 shadow-2xl flex flex-col gap-0"
      >
        {/* Sleek Top Header */}
        <DialogHeader className="shrink-0 px-6 pt-5 pb-4 border-b border-border/60 bg-gradient-to-b from-muted/35 to-background">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
                <Database className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-semibold tracking-tight">
                  {isRtl ? "مدیریت دیتابیس موتور جستجو" : "Search Engine Database"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5 truncate">
                  {isRtl
                    ? "مدیریت آیتم‌های سایت، ایندکس زنده SQLite FTS5 و پایش منابع جستجو"
                    : "Manage searchable site entries, inspect FTS5 index health, and trigger live re-indexing."}
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleReindex}
                disabled={isReindexing || isLoading}
                className="h-8.5 rounded-lg px-3 text-xs gap-1.5 shrink-0"
              >
                <RefreshCw className={cn("size-3.5", isReindexing && "animate-spin")} />
                <span>{isRtl ? "بازسازی ایندکس" : "Re-index DB"}</span>
              </Button>
              <DialogClose asChild>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="rounded-lg text-muted-foreground hover:text-foreground shrink-0"
                  aria-label={isRtl ? "بستن" : "Close"}
                >
                  <X className="size-4" />
                </Button>
              </DialogClose>
            </div>
          </div>

          {/* 4 Compact Stat Cards */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 fa-num">
            <div className="rounded-xl border border-border/60 bg-card/80 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">
                {isRtl ? "کل رکوردهای ایندکس" : "Total Indexed"}
              </div>
              <div className="text-base font-bold text-foreground mt-0.5">
                {stats ? stats.totalDocuments.toLocaleString(isRtl ? "fa-IR" : "en-US") : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-border/60 bg-card/80 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">
                {isRtl ? "ماژول‌ها / دستی" : "Modules / Custom"}
              </div>
              <div className="text-base font-bold text-primary mt-0.5">
                {stats
                  ? `${stats.byCategory?.modules || 0} / ${stats.manualDocuments}`
                  : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-border/60 bg-card/80 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">
                {isRtl ? "پروژه‌ها و تسک‌ها" : "Projects & Tasks"}
              </div>
              <div className="text-base font-bold text-foreground mt-0.5">
                {stats ? projectsTasksCount.toLocaleString(isRtl ? "fa-IR" : "en-US") : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-border/60 bg-card/80 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">
                {isRtl ? "تجهیزات و کدینگ" : "Assets & Coding"}
              </div>
              <div className="text-base font-bold text-foreground mt-0.5">
                {stats ? assetsCodingCount.toLocaleString(isRtl ? "fa-IR" : "en-US") : "—"}
              </div>
            </div>
          </div>

          {/* Segmented Navigation Bar */}
          <div className="mt-3.5 inline-flex rounded-xl bg-muted/60 p-1 border border-border/50 w-full sm:w-auto">
            <Button
              type="button"
              size="sm"
              variant={activeTab === "add" ? "default" : "ghost"}
              onClick={() => setActiveTab("add")}
              className={cn(
                "flex-1 sm:flex-initial h-7.5 rounded-lg px-3 text-xs gap-1.5",
                activeTab !== "add" && "text-muted-foreground"
              )}
            >
              {editingId ? <Pencil className="size-3.5" /> : <Plus className="size-3.5" />}
              <span>
                {editingId
                  ? isRtl
                    ? "ویرایش آیتم"
                    : "Edit Item"
                  : isRtl
                  ? "افزودن آیتم جدید"
                  : "Add Item"}
              </span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === "items" ? "default" : "ghost"}
              onClick={() => setActiveTab("items")}
              className={cn(
                "flex-1 sm:flex-initial h-7.5 rounded-lg px-3 text-xs gap-1.5 fa-num",
                activeTab !== "items" && "text-muted-foreground"
              )}
            >
              <Sparkles className="size-3.5" />
              <span>
                {isRtl ? `آیتم‌های دستی (${customItems.length})` : `Custom (${customItems.length})`}
              </span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === "sources" ? "default" : "ghost"}
              onClick={() => setActiveTab("sources")}
              className={cn(
                "flex-1 sm:flex-initial h-7.5 rounded-lg px-3 text-xs gap-1.5 fa-num",
                activeTab !== "sources" && "text-muted-foreground"
              )}
            >
              <Layers className="size-3.5" />
              <span>
                {isRtl
                  ? `منابع ایندکس (${stats?.sources.length || 0})`
                  : `Sources (${stats?.sources.length || 0})`}
              </span>
            </Button>
          </div>
        </DialogHeader>

        {/* Fixed-Height Scrollable Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
          {activeTab === "add" && (
            <form id="search-db-form" onSubmit={handleSaveItem} className="space-y-4">
              {editingId && (
                <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2 text-xs">
                  <span className="font-medium text-primary">
                    {isRtl ? `در حال ویرایش: ${titleFa || editingId}` : `Editing: ${titleEn || editingId}`}
                  </span>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={resetForm}
                    className="h-6 px-2 text-xs gap-1"
                  >
                    <X className="size-3" />
                    <span>{isRtl ? "انصراف" : "Cancel edit"}</span>
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "عنوان فارسی *" : "Persian Title *"}</Label>
                  <Input
                    value={titleFa}
                    onChange={(e) => setTitleFa(e.target.value)}
                    placeholder={isRtl ? "مثلاً: محاسبه‌گر فلنج ASME" : "Persian title"}
                    className="h-9.5 text-xs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "عنوان انگلیسی" : "English Title"}</Label>
                  <Input
                    dir="ltr"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="e.g. ASME Flange Calculator"
                    className="h-9.5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "مسیر صفحه (URL) *" : "Route Path (href) *"}</Label>
                  <Input
                    dir="ltr"
                    value={href}
                    onChange={(e) => setHref(e.target.value)}
                    placeholder="/engineering/flange-calc"
                    className="h-9.5 text-xs font-mono"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "دسته‌بندی *" : "Category *"}</Label>
                  <Combobox
                    options={categoryOptions}
                    value={category}
                    onChange={(v) => v && setCategory(v as SearchCategory)}
                    allowClear={false}
                    triggerClassName="h-9.5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "برچسب فارسی" : "Badge (FA)"}</Label>
                  <Input
                    value={badgeFa}
                    onChange={(e) => setBadgeFa(e.target.value)}
                    placeholder={isRtl ? "مثلاً: ابزار مهندسی" : "Optional badge"}
                    className="h-9.5 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "برچسب انگلیسی" : "Badge (EN)"}</Label>
                  <Input
                    dir="ltr"
                    value={badgeEn}
                    onChange={(e) => setBadgeEn(e.target.value)}
                    placeholder="e.g. Engineering Tool"
                    className="h-9.5 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  {isRtl ? "کلمات کلیدی دوزبانه (با ویرگول جدا کنید)" : "Bilingual Keywords (comma-separated)"}
                </Label>
                <Input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder={isRtl ? "فلنج، فشار، محاسبه، flange, asme b16.5" : "flange, asme, pressure, فلنج"}
                  className="h-9.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "توضیحات فارسی" : "Description (FA)"}</Label>
                  <Textarea
                    rows={2}
                    value={snippetFa}
                    onChange={(e) => setSnippetFa(e.target.value)}
                    placeholder={isRtl ? "خلاصه نمایش در نتایج جستجو..." : "Short description"}
                    className="text-xs resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{isRtl ? "توضیحات انگلیسی" : "Description (EN)"}</Label>
                  <Textarea
                    dir="ltr"
                    rows={2}
                    value={snippetEn}
                    onChange={(e) => setSnippetEn(e.target.value)}
                    placeholder="Short description shown in English results..."
                    className="text-xs resize-none"
                  />
                </div>
              </div>
            </form>
          )}

          {activeTab === "items" && (
            <div className="space-y-2.5">
              {customItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/70 py-10 px-4 text-center space-y-2">
                  <Database className="size-7 text-muted-foreground/50 mx-auto" />
                  <p className="text-xs font-medium text-foreground">
                    {isRtl ? "هنوز آیتم دستی در دیتابیس سرچ ثبت نشده است" : "No custom items added yet"}
                  </p>
                  <p className="text-[11.5px] text-muted-foreground max-w-md mx-auto">
                    {isRtl
                      ? "تمامی ماژول‌های سیستم، پروژه‌ها، تسک‌ها، مشتریان، کالاهای انبار و پرسنل به‌صورت خودکار ایندکس هستند."
                      : "All system modules, projects, tasks, clients, warehouse SKUs, and personnel are auto-indexed."}
                  </p>
                </div>
              ) : (
                customItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/65 bg-card/80 px-3.5 py-2.5 hover:border-border transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold truncate text-[#1a0dab] dark:text-[#8ab4f8]">
                          {isRtl ? item.title : item.titleEn || item.title}
                        </span>
                        <Badge variant="secondary" className="text-[10px] shrink-0 rounded-md">
                          {item.category}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate font-mono" dir="ltr">
                        {item.href}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button type="button" size="icon-xs" variant="ghost" onClick={() => startEdit(item)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button asChild size="icon-xs" variant="ghost">
                        <Link href={item.href}>
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => handleDelete(item.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "sources" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 fa-num">
              {(stats?.sources || []).map((src) => (
                <div
                  key={src.sourceKey}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/65 bg-card/80 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{src.sourceKey}</div>
                    <div className="text-[10.5px] text-muted-foreground font-mono truncate mt-0.5">
                      {src.indexedAt?.slice(0, 19).replace("T", " ")}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[11px] font-semibold shrink-0">
                    {src.docCount.toLocaleString(isRtl ? "fa-IR" : "en-US")}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="shrink-0 mx-0 mb-0 px-6 py-3.5 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground me-auto">
            <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
            <span>SQLite FTS5 + RapidFuzz</span>
          </div>

          <div className="flex items-center gap-2 ms-auto">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {isRtl ? "بستن" : "Close"}
            </Button>
            {activeTab === "add" && (
              <Button type="submit" form="search-db-form" size="sm" disabled={isSaving} className="gap-1.5">
                {editingId ? <Pencil className="size-3.5" /> : <Plus className="size-3.5" />}
                <span>
                  {isSaving
                    ? isRtl
                      ? "در حال ذخیره..."
                      : "Saving..."
                    : editingId
                    ? isRtl
                      ? "ذخیره تغییرات"
                      : "Save Changes"
                    : isRtl
                    ? "ثبت در دیتابیس سرچ"
                    : "Save to Search DB"}
                </span>
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

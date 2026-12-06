"use client";

import React, { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Database, Plus, RefreshCw, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import {
  Dialog,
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

export function SearchDbManagerDialog({
  open,
  onOpenChange,
  onMutated,
}: SearchDbManagerDialogProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [stats, setStats] = useState<SearchDbStats | null>(null);
  const [customItems, setCustomItems] = useState<SearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReindexing, setIsReindexing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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
      // Ignore transient errors
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleFa.trim() || !href.trim()) {
      toast.error(isRtl ? "عنوان و مسیر لینک الزامی است" : "Title and href are required");
      return;
    }

    setIsSaving(true);
    try {
      await universalSearchService.addDbItem({
        titleFa: titleFa.trim(),
        titleEn: titleEn.trim() || titleFa.trim(),
        href: href.trim().startsWith("/") || href.trim().startsWith("http") ? href.trim() : `/${href.trim()}`,
        category,
        badgeFa: badgeFa.trim() || undefined,
        badgeEn: badgeEn.trim() || undefined,
        keywords,
        snippetFa: snippetFa.trim() || undefined,
        snippetEn: snippetEn.trim() || undefined,
      });
      toast.success(
        isRtl
          ? "آیتم جدید در دیتابیس جستجو ثبت و ایندکس شد"
          : "Item added & indexed in Search DB"
      );
      setTitleFa("");
      setTitleEn("");
      setHref("/");
      setBadgeFa("");
      setBadgeEn("");
      setKeywords("");
      setSnippetFa("");
      setSnippetEn("");
      await loadData();
      onMutated?.();
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت آیتم" : "Failed to add item"));
    } finally {
      setIsSaving(false);
    }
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
      toast.success(isRtl ? "آیتم از دیتابیس جستجو حذف شد" : "Item deleted from Search DB");
      onMutated?.();
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در حذف آیتم" : "Delete failed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={isRtl ? "rtl" : "ltr"}
        className="sm:max-w-3xl p-0 overflow-hidden"
      >
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Database className="size-4.5" />
              </span>
              <div>
                <DialogTitle className="text-base font-semibold">
                  {isRtl ? "مدیریت دیتابیس موتور جستجو (FTS5)" : "Search Database Manager (FTS5)"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {isRtl
                    ? "افزودن مستقیم ماژول‌ها، لینک‌ها و آیتم‌های جدید سایت به موتور جستجو و بازسازی ایندکس زنده"
                    : "Add site modules, shortcuts, or custom items directly into the FTS5 Search DB and trigger re-indexing."}
                </DialogDescription>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleReindex}
              disabled={isReindexing || isLoading}
              className="shrink-0 gap-1.5"
            >
              <RefreshCw className={cn("size-3.5", isReindexing && "animate-spin")} />
              <span>{isRtl ? "بازسازی کامل ایندکس" : "Full Re-index"}</span>
            </Button>
          </div>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4 space-y-5">
          {/* Live DB Stats */}
          {stats && (
            <div className="rounded-xl border border-border/70 bg-muted/30 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground fa-num">
                  {isRtl
                    ? `کل رکوردهای ایندکس‌شده در دیتابیس جستجو: ${stats.totalDocuments.toLocaleString("fa-IR")} مورد`
                    : `Total Indexed Search Records: ${stats.totalDocuments.toLocaleString()}`}
                </span>
                <Badge variant="secondary" className="text-[11px] fa-num">
                  {isRtl
                    ? `آیتم‌های دستی سایت: ${stats.manualDocuments}`
                    : `Custom Site Items: ${stats.manualDocuments}`}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(stats.bySource).map(([src, cnt]) => (
                  <span
                    key={src}
                    className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-0.5 text-[11px] border border-border/60 text-muted-foreground fa-num"
                  >
                    <span className="font-medium text-foreground">{src}</span>
                    <span>({cnt})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Add Custom Search Item Form */}
          <form onSubmit={handleAddItem} className="space-y-3 rounded-xl border border-border/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Plus className="size-3.5 text-primary" />
              <span>{isRtl ? "افزودن آیتم یا ماژول جدید به دیتابیس جستجو" : "Add New Item to Search DB"}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "عنوان فارسی *" : "Persian Title *"}</Label>
                <Input
                  value={titleFa}
                  onChange={(e) => setTitleFa(e.target.value)}
                  placeholder={isRtl ? "مثلاً: محاسبه‌گر فلنج ASME" : "Persian title"}
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "عنوان انگلیسی" : "English Title"}</Label>
                <Input
                  dir="ltr"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. ASME Flange Calculator"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "مسیر صفحه (URL) *" : "Route Path (href) *"}</Label>
                <Input
                  dir="ltr"
                  value={href}
                  onChange={(e) => setHref(e.target.value)}
                  placeholder="/engineering/flange-calc"
                  className="h-9 text-xs font-mono"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "دسته‌بندی *" : "Category *"}</Label>
                <Combobox
                  options={categoryOptions}
                  value={category}
                  onChange={(v) => v && setCategory(v as SearchCategory)}
                  allowClear={false}
                  triggerClassName="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "برچسب فارسی" : "Badge (FA)"}</Label>
                <Input
                  value={badgeFa}
                  onChange={(e) => setBadgeFa(e.target.value)}
                  placeholder={isRtl ? "مثلاً: ابزار مهندسی" : "Optional badge"}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "برچسب انگلیسی" : "Badge (EN)"}</Label>
                <Input
                  dir="ltr"
                  value={badgeEn}
                  onChange={(e) => setBadgeEn(e.target.value)}
                  placeholder="e.g. Engineering Tool"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                {isRtl ? "کلمات کلیدی دوزبانه (با ویرگول جدا کنید)" : "Bilingual Keywords (comma-separated)"}
              </Label>
              <Input
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder={isRtl ? "فلنج، فشار، محاسبه، flange, asme b16.5" : "flange, asme, pressure, فلنج"}
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "توضیحات فارسی" : "Description (FA)"}</Label>
                <Textarea
                  rows={2}
                  value={snippetFa}
                  onChange={(e) => setSnippetFa(e.target.value)}
                  placeholder={isRtl ? "خلاصه نمایش در نتایج جستجو..." : "Short description"}
                  className="text-xs resize-none"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "توضیحات انگلیسی" : "Description (EN)"}</Label>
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

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isSaving} className="gap-1.5">
                <Plus className="size-3.5" />
                <span>{isSaving ? (isRtl ? "در حال ثبت..." : "Saving...") : (isRtl ? "افزودن به دیتابیس سرچ" : "Add to Search DB")}</span>
              </Button>
            </div>
          </form>

          {/* Existing Manual / Custom Search Items */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground">
              {isRtl ? `آیتم‌های اضافه‌شده به دیتابیس سرچ (${customItems.length})` : `Custom Search DB Entries (${customItems.length})`}
            </h4>
            {customItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 py-5 text-center text-xs text-muted-foreground">
                {isRtl
                  ? "هنوز آیتم دستی اضافه نشده است. همه ماژول‌ها، پروژه‌ها، تسک‌ها، مشتریان، کالاهای انبار و پرسنل به‌صورت خودکار ایندکس شده‌اند."
                  : "No manual items added yet. All modules, projects, tasks, clients, warehouse SKUs, and personnel are auto-indexed."}
              </div>
            ) : (
              <div className="space-y-1.5">
                {customItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-card px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">
                          {isRtl ? item.title : item.titleEn || item.title}
                        </span>
                        <Badge variant="outline" className="text-[10px] shrink-0">
                          {item.category}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate font-mono" dir="ltr">
                        {item.href}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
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
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="mx-0 mb-0 px-5 py-3.5 border-t border-border/60 bg-muted/20">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isRtl ? "بستن" : "Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

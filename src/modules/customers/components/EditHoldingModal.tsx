"use client";

import React, { useEffect, useState } from "react";
import {
  Bank as Landmark,
  Check,
  Factory,
  MapPin,
  PencilSimple as Pencil,
  Plus,
  Scales,
  Trash as Trash2,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IRANIAN_PLANTS } from "../data/plants.data";
import type { Holding, HoldingSubsidiary } from "../types/holdings.types";

export interface EditHoldingModalProps {
  holding: Holding | null;
  isOpen: boolean;
  onClose: () => void;
  isRtl: boolean;
  onSave: (holdingId: string, patch: Partial<Holding>) => Promise<void> | void;
}

export function EditHoldingModal({
  holding,
  isOpen,
  onClose,
  isRtl,
  onSave,
}: EditHoldingModalProps) {
  const [activeTab, setActiveTab] = useState<"general" | "legal" | "contact" | "subsidiaries">("general");
  const [saving, setSaving] = useState(false);

  // 1. General
  const [nameFa, setNameFa] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [companyAbbrv, setCompanyAbbrv] = useState("");
  const [establishedYear, setEstablishedYear] = useState("");
  const [website, setWebsite] = useState("");
  const [descriptionFa, setDescriptionFa] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  // 2. Legal & Market
  const [nationalIdNumber, setNationalIdNumber] = useState("");
  const [economicCode, setEconomicCode] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [tseSymbol, setTseSymbol] = useState("");
  const [codalUrl, setCodalUrl] = useState("");
  const [tsetmcUrl, setTsetmcUrl] = useState("");

  // 3. Contact & Address
  const [headquartersFa, setHeadquartersFa] = useState("");
  const [officePhone, setOfficePhone] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [officeAddressFa, setOfficeAddressFa] = useState("");

  // 4. Subsidiaries
  const [subsidiaries, setSubsidiaries] = useState<HoldingSubsidiary[]>([]);
  const [selectedPlantId, setSelectedPlantId] = useState("");

  useEffect(() => {
    if (!holding || !isOpen) return;
    setActiveTab("general");
    setNameFa(holding.nameFa || "");
    setNameEn(holding.nameEn || "");
    setCompanyAbbrv(holding.companyAbbrv || "");
    setEstablishedYear(holding.establishedYear ? String(holding.establishedYear) : "");
    setWebsite(holding.website || "");
    setDescriptionFa(holding.descriptionFa || "");
    setDescriptionEn(holding.descriptionEn || "");
    setTags(Array.isArray(holding.tags) ? [...holding.tags] : []);
    setNewTag("");

    setNationalIdNumber(holding.nationalIdNumber || "");
    setEconomicCode(holding.economicCode || "");
    setRegistrationNumber(holding.registrationNumber || "");
    setTseSymbol(holding.tseSymbol || "");
    setCodalUrl(holding.codalUrl || "");
    setTsetmcUrl(holding.tsetmcUrl || "");

    setHeadquartersFa(holding.headquartersFa || "");
    setOfficePhone(holding.officePhone || "");
    setPostalCode(holding.postalCode || "");
    setOfficeAddressFa(holding.officeAddressFa || "");

    setSubsidiaries(Array.isArray(holding.subsidiaries) ? holding.subsidiaries.map((s) => ({ ...s })) : []);
    setSelectedPlantId("");
  }, [holding, isOpen]);

  const handleAddTag = () => {
    const clean = newTag.trim();
    if (!clean || tags.includes(clean)) return;
    setTags((prev) => [...prev, clean]);
    setNewTag("");
  };

  const handleAddSubsidiary = () => {
    if (!selectedPlantId) return;
    const plant = IRANIAN_PLANTS.find((p) => p.id === selectedPlantId);
    if (!plant) return;
    if (subsidiaries.some((s) => s.plantId === plant.id || s.id === plant.id)) return;
    const item: HoldingSubsidiary = {
      id: plant.id,
      plantId: plant.id,
      nameFa: plant.nameFa,
      nameEn: plant.nameEn,
      companyAbbrv: plant.code,
      tseSymbol: plant.tseSymbol,
      industry: "Petrochemical",
      role: plant.unitTypeFa,
      plantLocation: plant.cityFa || plant.locationFa,
      products: plant.mainProductsFa,
      logoUrl: plant.logoUrl,
      isCustomerOfEsp: false,
    };
    setSubsidiaries((prev) => [...prev, item]);
    setSelectedPlantId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holding) return;
    setSaving(true);
    try {
      const patch: Partial<Holding> = {
        nameFa: nameFa.trim() || holding.nameFa,
        nameEn: nameEn.trim() || holding.nameEn,
        companyAbbrv: companyAbbrv.trim() || holding.companyAbbrv,
        establishedYear: establishedYear.trim() ? Number(establishedYear) : undefined,
        website: website.trim() || undefined,
        descriptionFa: descriptionFa.trim(),
        descriptionEn: descriptionEn.trim() || undefined,
        tags,
        nationalIdNumber: nationalIdNumber.trim() || undefined,
        economicCode: economicCode.trim() || undefined,
        registrationNumber: registrationNumber.trim() || undefined,
        tseSymbol: tseSymbol.trim() || undefined,
        codalUrl: codalUrl.trim() || undefined,
        tsetmcUrl: tsetmcUrl.trim() || undefined,
        headquartersFa: headquartersFa.trim() || undefined,
        officePhone: officePhone.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        officeAddressFa: officeAddressFa.trim() || undefined,
        subsidiaries,
      };
      await onSave(holding.id, patch);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen && !!holding} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-3xl lg:max-w-4xl p-0 gap-0 overflow-hidden rounded-2xl bg-card border-border shadow-2xl flex flex-col max-h-[90vh] z-[120]"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <DialogHeader className="p-5 pb-4 border-b border-border/70 bg-muted/20 shrink-0 text-start">
          <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Pencil className="size-4.5" />
            </div>
            <div className="min-w-0">
              <div className="truncate">
                {isRtl ? "ویرایش کامل اطلاعات هولدینگ (ادمین)" : "Edit Holding Details (Admin)"}
              </div>
              <DialogDescription className="text-xs text-muted-foreground font-normal truncate mt-0.5">
                {holding ? (isRtl ? holding.nameFa : holding.nameEn) : ""}
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Categorized Tabs */}
        <div className="px-5 pt-3 border-b border-border/50 bg-background shrink-0 overflow-x-auto">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
            <TabsList className="mb-3">
              <TabsTrigger value="general" className="gap-1.5 text-xs">
                <Landmark className="size-3.5" />
                <span>{isRtl ? "۱. مشخصات اصلی" : "1. General"}</span>
              </TabsTrigger>
              <TabsTrigger value="legal" className="gap-1.5 text-xs">
                <Scales className="size-3.5" />
                <span>{isRtl ? "۲. حقوقی و بورس" : "2. Legal & Market"}</span>
              </TabsTrigger>
              <TabsTrigger value="contact" className="gap-1.5 text-xs">
                <MapPin className="size-3.5" />
                <span>{isRtl ? "۳. تماس و آدرس" : "3. Contact & Address"}</span>
              </TabsTrigger>
              <TabsTrigger value="subsidiaries" className="gap-1.5 text-xs">
                <Factory className="size-3.5" />
                <span>
                  {isRtl ? `۴. شرکت‌های تابعه (${subsidiaries.length})` : `4. Subsidiaries (${subsidiaries.length})`}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {activeTab === "general" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "نام فارسی هولدینگ" : "Persian Name"}</Label>
                    <Input value={nameFa} onChange={(e) => setNameFa(e.target.value)} className="h-9.5 text-xs rounded-lg" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "نام انگلیسی هولدینگ" : "English Name"}</Label>
                    <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="h-9.5 text-xs rounded-lg" dir="ltr" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "نام اختصاری (Abbrv)" : "Abbreviation"}</Label>
                    <Input value={companyAbbrv} onChange={(e) => setCompanyAbbrv(e.target.value)} className="h-9.5 text-xs rounded-lg font-mono" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "سال تاسیس" : "Established Year"}</Label>
                    <Input format="year" value={establishedYear} onChange={(e) => setEstablishedYear(e.target.value)} className="h-9.5 text-xs rounded-lg" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "وب‌سایت رسمی" : "Website"}</Label>
                    <Input format="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="h-9.5 text-xs rounded-lg" dir="ltr" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">{isRtl ? "توضیحات فارسی" : "Persian Description"}</Label>
                  <Textarea rows={3} value={descriptionFa} onChange={(e) => setDescriptionFa(e.target.value)} className="text-xs rounded-lg" />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">{isRtl ? "توضیحات انگلیسی" : "English Description"}</Label>
                  <Textarea rows={3} value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} className="text-xs rounded-lg" dir="ltr" />
                </div>

                {/* Tags Editor */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">{isRtl ? "تگ‌ها و دسته‌بندی‌ها" : "Tags & Categories"}</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tg) => (
                      <Badge key={tg} variant="secondary" className="gap-1 px-2 py-0.5 text-xs">
                        <span>{tg}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="size-4 p-0 hover:bg-transparent text-muted-foreground hover:text-destructive cursor-pointer"
                          onClick={() => setTags((prev) => prev.filter((x) => x !== tg))}
                        >
                          <X className="size-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 max-w-sm">
                    <Input
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder={isRtl ? "افزودن تگ جدید..." : "Add new tag..."}
                      className="h-8.5 text-xs rounded-lg"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={handleAddTag} className="h-8.5 rounded-lg text-xs cursor-pointer">
                      <Plus className="size-3.5 me-1" />
                      {isRtl ? "افزودن" : "Add"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "legal" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "شناسه ملی (۱۱ رقمی)" : "National ID"}</Label>
                    <Input format="national_id" value={nationalIdNumber} onChange={(e) => setNationalIdNumber(e.target.value)} className="h-9.5 text-xs rounded-lg font-mono" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "کد اقتصادی" : "Economic Code"}</Label>
                    <Input format="economic_code" value={economicCode} onChange={(e) => setEconomicCode(e.target.value)} className="h-9.5 text-xs rounded-lg font-mono" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "شماره ثبت" : "Registration No."}</Label>
                    <Input format="registration_no" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} className="h-9.5 text-xs rounded-lg font-mono" dir="ltr" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "نماد بورس (TSE Symbol)" : "TSE Symbol"}</Label>
                    <Input value={tseSymbol} onChange={(e) => setTseSymbol(e.target.value)} className="h-9.5 text-xs rounded-lg" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "لینک کدال (Codal URL)" : "Codal URL"}</Label>
                    <Input format="url" value={codalUrl} onChange={(e) => setCodalUrl(e.target.value)} placeholder="https://codal.ir/..." className="h-9.5 text-xs rounded-lg" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "لینک TSETMC" : "TSETMC URL"}</Label>
                    <Input format="url" value={tsetmcUrl} onChange={(e) => setTsetmcUrl(e.target.value)} placeholder="https://tsetmc.com/..." className="h-9.5 text-xs rounded-lg" dir="ltr" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "contact" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "شهر / دفتر مرکزی" : "Headquarters City"}</Label>
                    <Input value={headquartersFa} onChange={(e) => setHeadquartersFa(e.target.value)} className="h-9.5 text-xs rounded-lg" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "تلفن دفتر مرکزی" : "Office Phone"}</Label>
                    <Input format="phone" value={officePhone} onChange={(e) => setOfficePhone(e.target.value)} className="h-9.5 text-xs rounded-lg font-mono" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">{isRtl ? "کدپستی" : "Postal Code"}</Label>
                    <Input format="postal_code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="h-9.5 text-xs rounded-lg font-mono" dir="ltr" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">{isRtl ? "آدرس کامل دفتر مرکزی" : "Full Office Address"}</Label>
                  <Textarea rows={3} value={officeAddressFa} onChange={(e) => setOfficeAddressFa(e.target.value)} className="text-xs rounded-lg" />
                </div>
              </div>
            )}

            {activeTab === "subsidiaries" && (
              <div className="space-y-4">
                {/* Pick existing petrochemical plant from Combobox */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3.5 rounded-xl border border-dashed border-border bg-muted/20">
                  <div className="flex-1 min-w-0">
                    <Combobox
                      options={IRANIAN_PLANTS.filter(
                        (p) => !subsidiaries.some((s) => s.plantId === p.id || s.id === p.id)
                      ).map((p) => ({
                        value: p.id,
                        label: isRtl
                          ? `${p.nameFa} (${p.cityFa || p.code})`
                          : `${p.nameEn} (${p.cityFa || p.code})`,
                      }))}
                      value={selectedPlantId}
                      onChange={(v) => setSelectedPlantId(v)}
                      placeholder={
                        isRtl
                          ? "انتخاب مجتمع پتروشیمی موجود..."
                          : "Select existing petrochemical plant..."
                      }
                      className="h-9 text-xs rounded-lg"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={!selectedPlantId}
                    onClick={handleAddSubsidiary}
                    className="h-9 rounded-lg text-xs cursor-pointer shrink-0"
                  >
                    <Plus className="size-3.5 me-1" />
                    {isRtl ? "افزودن پتروشیمی" : "Add Plant"}
                  </Button>
                </div>

                {/* Existing subsidiaries list */}
                <div className="space-y-2">
                  {subsidiaries.map((sub, idx) => (
                    <div
                      key={sub.id || idx}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-border/70 bg-background"
                    >
                      <div className="size-10 rounded-lg border border-border/70 bg-white dark:bg-zinc-900 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        {sub.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={sub.logoUrl}
                            alt={sub.nameFa}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <Factory className="size-4 text-muted-foreground/60" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">
                          {isRtl ? sub.nameFa : sub.nameEn || sub.nameFa}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {sub.industry}
                          {sub.plantLocation ? ` • ${sub.plantLocation}` : ""}
                          {sub.tseSymbol ? ` • ${sub.tseSymbol}` : ""}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setSubsidiaries((prev) => prev.filter((_, i) => i !== idx))}
                        className="size-8 rounded-lg text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                        title={isRtl ? "حذف" : "Remove"}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                  {subsidiaries.length === 0 && (
                    <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                      {isRtl ? "شرکت تابعه‌ای ثبت نشده است." : "No subsidiaries added."}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 px-6 py-4 border-t border-border/70 bg-muted/20 flex items-center justify-between sm:justify-between gap-3 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl h-9 px-5 text-xs font-semibold cursor-pointer"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl h-9 px-6 text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Check className="size-3.5" />
              <span>{saving ? (isRtl ? "در حال ذخیره..." : "Saving...") : (isRtl ? "ذخیره تغییرات" : "Save Changes")}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

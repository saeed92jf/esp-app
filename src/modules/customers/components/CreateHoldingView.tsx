// src/modules/customers/components/CreateHoldingView.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Bank as Landmark, Buildings, MapPin, Plus, ShieldCheck, Trash, CloudArrowUp as UploadCloud, SpinnerGap as Loader2 } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { customersService } from "../services/customers.service";
import { AtlasCreateWizardShell, type WizardStepDef } from "./AtlasCreateWizardShell";
import type { Customer } from "../types/customers.types";
import type { Holding, HoldingSubsidiary } from "../types/holdings.types";

interface CreateHoldingViewProps {
  onHoldingCreated: (holding: Holding) => void;
  onCancel: () => void;
  headerActions?: React.ReactNode;
}

const STEPS: WizardStepDef[] = [
  { id: "identity", labelFa: "اطلاعات پایه و هویت", labelEn: "Basic Identity", icon: Landmark },
  { id: "contact", labelFa: "تماس، دفتر مرکزی و بورس", labelEn: "Location & Links", icon: MapPin },
  { id: "legal", labelFa: "شناسه‌های ثبتی و توضیحات", labelEn: "Legal & Summary", icon: ShieldCheck },
  { id: "subsidiaries", labelFa: "شرکت‌های زیرمجموعه", labelEn: "Subsidiaries", icon: Buildings },
];

export function CreateHoldingView({ onHoldingCreated, onCancel, headerActions }: CreateHoldingViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nameFa, setNameFa] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [companyAbbrv, setCompanyAbbrv] = useState("");
  const [tseSymbol, setTseSymbol] = useState("");
  const [establishedYear, setEstablishedYear] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  const [headquartersFa, setHeadquartersFa] = useState("");
  const [officePhone, setOfficePhone] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [website, setWebsite] = useState("");
  const [codalUrl, setCodalUrl] = useState("");
  const [officeAddressFa, setOfficeAddressFa] = useState("");

  const [nationalIdNumber, setNationalIdNumber] = useState("");
  const [economicCode, setEconomicCode] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [descriptionFa, setDescriptionFa] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");

  // Step 4: Subsidiaries
  const [subsidiaries, setSubsidiaries] = useState<HoldingSubsidiary[]>([]);
  const [existingClients, setExistingClients] = useState<Customer[]>([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [subNameFa, setSubNameFa] = useState("");
  const [subNameEn, setSubNameEn] = useState("");
  const [subIndustry, setSubIndustry] = useState("");
  const [subWebsite, setSubWebsite] = useState("");

  useEffect(() => {
    let active = true;
    customersService
      .getCustomers({ limit: 500, offset: 0 })
      .then((res) => {
        if (active && Array.isArray(res.items)) {
          setExistingClients(res.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const clientOptions = useMemo(() => {
    const addedIds = new Set(subsidiaries.map((s) => s.customerDirectoryId).filter(Boolean));
    return existingClients
      .filter((c) => !addedIds.has(String(c.id)))
      .map((c) => ({
        value: String(c.id),
        label: isRtl
          ? (c.persian_title_fa || c.company_name_en)
          : (c.company_name_en || c.persian_title_fa),
        hint: c.company_abbrv || c.city || undefined,
        searchTerms: [c.persian_title_fa, c.company_name_en, c.company_abbrv, c.city, c.industry].filter(Boolean) as string[],
      }));
  }, [existingClients, subsidiaries, isRtl]);

  const handleAddExistingSubsidiary = () => {
    if (!selectedClientId) return;
    const client = existingClients.find((c) => String(c.id) === selectedClientId);
    if (!client) return;
    const newSub: HoldingSubsidiary = {
      id: `sub-${client.id}`,
      nameFa: client.persian_title_fa || client.company_name_en,
      nameEn: client.company_name_en || undefined,
      companyAbbrv: client.company_abbrv || undefined,
      industry: client.industry || (isRtl ? "صنعت" : "Industry"),
      plantLocation: client.city || undefined,
      logoUrl: client.logo_url || undefined,
      website: client.website || undefined,
      isCustomerOfEsp: true,
      customerDirectoryId: String(client.id),
    };
    setSubsidiaries((prev) => [...prev, newSub]);
    setSelectedClientId("");
  };

  const handleAddManualSubsidiary = () => {
    const fa = subNameFa.trim();
    const en = subNameEn.trim();
    if (!fa && !en) {
      toast.error(isRtl ? "نام فارسی یا انگلیسی زیرمجموعه الزامی است." : "Subsidiary name is required.");
      return;
    }
    const newSub: HoldingSubsidiary = {
      id: `custom-sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nameFa: fa || en,
      nameEn: en || undefined,
      industry: subIndustry.trim() || (isRtl ? "صنعت" : "Industry"),
      website: subWebsite.trim() || undefined,
    };
    setSubsidiaries((prev) => [...prev, newSub]);
    setSubNameFa("");
    setSubNameEn("");
    setSubIndustry("");
    setSubWebsite("");
  };

  const handleRemoveSubsidiary = (subId: string) => {
    setSubsidiaries((prev) => prev.filter((s) => s.id !== subId));
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(isRtl ? "لطفاً یک فایل تصویری انتخاب کنید." : "Please select an image file.");
      return;
    }
    setIsUploadingLogo(true);
    try {
      const res = await customersService.uploadLogo(file);
      setLogoUrl(res.url);
      toast.success(isRtl ? "لوگو با موفقیت آپلود شد." : "Logo uploaded.");
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در آپلود لوگو" : "Failed to upload logo"));
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fa = nameFa.trim();
    const en = nameEn.trim() || fa;
    if (!fa) {
      setStep(0);
      toast.error(isRtl ? "نام فارسی هولدینگ الزامی است." : "Persian holding name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedYear = Number(establishedYear);
      const created: Holding = {
        id: `custom-holding-${Date.now()}`,
        nameFa: fa,
        nameEn: en,
        companyAbbrv: companyAbbrv.trim() || en.slice(0, 6).toUpperCase(),
        tseSymbol: tseSymbol.trim() || undefined,
        establishedYear: Number.isFinite(parsedYear) && parsedYear > 1300 ? parsedYear : undefined,
        logoUrl: logoUrl.trim() || undefined,
        headquartersFa: headquartersFa.trim() || undefined,
        officePhone: officePhone.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        website: website.trim() || undefined,
        codalUrl: codalUrl.trim() || undefined,
        officeAddressFa: officeAddressFa.trim() || undefined,
        nationalIdNumber: nationalIdNumber.trim() || undefined,
        economicCode: economicCode.trim() || undefined,
        registrationNumber: registrationNumber.trim() || undefined,
        descriptionFa: descriptionFa.trim() || fa,
        descriptionEn: descriptionEn.trim() || undefined,
        subsidiaries,
        tags: tagsRaw
          .split(/[,،]+/)
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const token = getAuthToken();
      const res = await fetchWithTimeout(`/api/customers/overrides/custom_holdings/${encodeURIComponent(created.id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(created),
      }, 20000);

      if (!res.ok) {
        throw new Error(isRtl ? "خطا در ذخیره هولدینگ در سرور" : "Failed to save holding on server");
      }

      try {
        const existing = JSON.parse(localStorage.getItem("esp_custom_holdings_v1") || "[]") as Holding[];
        localStorage.setItem("esp_custom_holdings_v1", JSON.stringify([created, ...existing]));
      } catch {}

      const linkedCustomerIds = subsidiaries
        .map((s) => s.customerDirectoryId)
        .filter((id): id is string => Boolean(id));
      if (linkedCustomerIds.length > 0) {
        await Promise.allSettled(
          linkedCustomerIds.map((cid) =>
            customersService.updateCustomer(cid, {
              holding_id: created.id,
              holding_name_fa: created.nameFa,
            })
          )
        );
      }

      toast.success(isRtl ? "هولدینگ جدید با موفقیت ثبت شد." : "New holding created successfully.");
      onHoldingCreated(created);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت هولدینگ" : "Failed to save holding"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AtlasCreateWizardShell
      isRtl={isRtl}
      icon={Landmark}
      titleFa="ساخت هولدینگ صنعتی جدید"
      titleEn="Create New Industrial Holding"
      subtitleFa="ثبت مرحله‌ای مشخصات هولدینگ، اطلاعات تماس و شناسه‌های حقوقی"
      subtitleEn="Step-by-step registration of holding profile, contact info, and legal IDs"
      steps={STEPS}
      activeStep={step}
      onStepChange={setStep}
      onCancel={onCancel}
      onSubmit={handleSubmit}
      submitLabelFa="ثبت نهایی هولدینگ"
      submitLabelEn="Save Holding"
      isSubmitting={isSubmitting}
      headerActions={headerActions}
    >
      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام فارسی هولدینگ *" : "Holding Name (FA) *"}</Label>
            <Input
              value={nameFa}
              onChange={(e) => setNameFa(e.target.value)}
              placeholder={isRtl ? "مثال: هلدینگ خلیج فارس" : "Persian name"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام انگلیسی" : "Holding Name (EN)"}</Label>
            <Input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Persian Gulf Petrochemical"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام اختصاری" : "Abbreviation"}</Label>
            <Input
              value={companyAbbrv}
              onChange={(e) => setCompanyAbbrv(e.target.value)}
              placeholder="PGPIC"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نماد بورسی (TSE)" : "TSE Symbol"}</Label>
            <Input
              value={tseSymbol}
              onChange={(e) => setTseSymbol(e.target.value)}
              placeholder={isRtl ? "فارس" : "Symbol"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "سال تأسیس" : "Established Year"}</Label>
            <Input
              value={establishedYear}
              onChange={(e) => setEstablishedYear(e.target.value)}
              placeholder="1389"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "لوگو (لینک یا آپلود)" : "Logo (URL or Upload)"}</Label>
            <div className="flex items-center gap-1.5">
              <Input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
                className="flex-1"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoFileChange}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingLogo}
                className="shrink-0"
                title={isRtl ? "آپلود لوگو" : "Upload Logo"}
              >
                {isUploadingLogo ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شهر / دفتر مرکزی" : "Headquarters"}</Label>
            <Input
              value={headquartersFa}
              onChange={(e) => setHeadquartersFa(e.target.value)}
              placeholder={isRtl ? "تهران" : "Tehran"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "تلفن دفتر مرکزی" : "Office Phone"}</Label>
            <Input
              value={officePhone}
              onChange={(e) => setOfficePhone(e.target.value)}
              placeholder="021-88880000"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد پستی" : "Postal Code"}</Label>
            <Input
              format="postal_code"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="1991945111"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وب‌سایت رسمی" : "Website"}</Label>
            <Input
              format="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://pgpic.ir"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "لینک کدال" : "Codal URL"}</Label>
            <Input
              format="url"
              value={codalUrl}
              onChange={(e) => setCodalUrl(e.target.value)}
              placeholder="https://codal.ir/..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium">{isRtl ? "نشانی دفتر مرکزی" : "Office Address"}</Label>
            <Input
              value={officeAddressFa}
              onChange={(e) => setOfficeAddressFa(e.target.value)}
              placeholder={isRtl ? "تهران، خیابان..." : "Full address..."}
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شناسه ملی" : "National ID"}</Label>
            <Input
              format="national_id"
              value={nationalIdNumber}
              onChange={(e) => setNationalIdNumber(e.target.value)}
              placeholder="10320000000"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد اقتصادی" : "Economic Code"}</Label>
            <Input
              format="economic_code"
              value={economicCode}
              onChange={(e) => setEconomicCode(e.target.value)}
              placeholder="411111111111"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شماره ثبت" : "Registration No."}</Label>
            <Input
              format="registration_no"
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="410000"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium">{isRtl ? "برچسب‌ها (با ویرگول جدا کنید)" : "Tags (comma-separated)"}</Label>
            <Input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder={isRtl ? "پتروشیمی، پالایشگاهی، هلدینگ مگا" : "Petrochemical, Refinery"}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium">{isRtl ? "معرفی و توضیحات هولدینگ (فارسی)" : "Holding Description (FA)"}</Label>
            <Textarea
              value={descriptionFa}
              onChange={(e) => setDescriptionFa(e.target.value)}
              rows={2}
              placeholder={isRtl ? "خلاصه حوزه فعالیت و شرکت‌های تابعه..." : "Persian summary..."}
              className="resize-none"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium">{isRtl ? "معرفی و توضیحات هولدینگ (انگلیسی)" : "Holding Description (EN)"}</Label>
            <Textarea
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              rows={2}
              placeholder="Short English summary..."
              dir="ltr"
              className="resize-none"
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Pick from existing clients */}
            <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-2.5">
              <Label className="text-xs font-semibold block">
                {isRtl ? "افزودن از شرکت‌های موجود (All Clients)" : "Add from Existing Clients"}
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Combobox
                    value={selectedClientId}
                    onChange={setSelectedClientId}
                    options={clientOptions}
                    placeholder={isRtl ? "جستجو و انتخاب شرکت..." : "Search & select client..."}
                    searchPlaceholder={isRtl ? "نام شرکت، شهر یا اختصار..." : "Name, city or abbr..."}
                    size="md"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddExistingSubsidiary}
                  disabled={!selectedClientId}
                  className="h-9 px-3 rounded-lg gap-1.5 shrink-0"
                >
                  <Plus className="size-3.5" />
                  <span>{isRtl ? "افزودن" : "Add"}</span>
                </Button>
              </div>
            </div>

            {/* Manual subsidiary entry */}
            <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-2.5">
              <Label className="text-xs font-semibold block">
                {isRtl ? "افزودن دستی زیرمجموعه جدید" : "Add New Subsidiary Manually"}
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={subNameFa}
                  onChange={(e) => setSubNameFa(e.target.value)}
                  placeholder={isRtl ? "نام فارسی شرکت *" : "Persian name *"}
                />
                <Input
                  value={subNameEn}
                  onChange={(e) => setSubNameEn(e.target.value)}
                  placeholder="English name"
                  dir="ltr"
                />
                <Input
                  value={subIndustry}
                  onChange={(e) => setSubIndustry(e.target.value)}
                  placeholder={isRtl ? "حوزه صنعت (مثلاً پتروشیمی)" : "Industry"}
                />
                <div className="flex items-center gap-1.5">
                  <Input
                    value={subWebsite}
                    onChange={(e) => setSubWebsite(e.target.value)}
                    placeholder="https://..."
                    dir="ltr"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddManualSubsidiary}
                    className="h-9 px-3 rounded-lg gap-1 shrink-0"
                  >
                    <Plus className="size-3.5" />
                    <span>{isRtl ? "ثبت" : "Add"}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Added subsidiaries list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">
                {isRtl ? "زیرمجموعه‌های انتخاب‌شده" : "Selected Subsidiaries"}
              </Label>
              <Badge variant="outline" className="text-[11px]">
                {subsidiaries.length} {isRtl ? "شرکت" : "items"}
              </Badge>
            </div>
            {subsidiaries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                {isRtl
                  ? "هنوز زیرمجموعه‌ای اضافه نشده است (اختیاری — می‌توانید از لیست بالا اضافه کنید)."
                  : "No subsidiaries added yet (optional — add from existing clients or manually above)."}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pe-1">
                {subsidiaries.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border border-border bg-card"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {isRtl ? sub.nameFa : (sub.nameEn || sub.nameFa)}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {[sub.nameEn && isRtl ? sub.nameEn : null, sub.industry, sub.website]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemoveSubsidiary(sub.id)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      title={isRtl ? "حذف" : "Remove"}
                    >
                      <Trash className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AtlasCreateWizardShell>
  );
}

// src/modules/customers/components/CreateHoldingView.tsx
"use client";

import React, { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Bank as Landmark, MapPin, ShieldCheck, CloudArrowUp as UploadCloud, SpinnerGap as Loader2 } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { getAuthToken } from "@/lib/auth/token-storage";
import { customersService } from "../services/customers.service";
import { AtlasCreateWizardShell, type WizardStepDef } from "./AtlasCreateWizardShell";
import type { Holding } from "../types/holdings.types";

interface CreateHoldingViewProps {
  onHoldingCreated: (holding: Holding) => void;
  onCancel: () => void;
}

const STEPS: WizardStepDef[] = [
  { id: "identity", labelFa: "اطلاعات پایه و هویت", labelEn: "Basic Identity", icon: Landmark },
  { id: "contact", labelFa: "تماس، دفتر مرکزی و بورس", labelEn: "Location & Links", icon: MapPin },
  { id: "legal", labelFa: "شناسه‌های ثبتی و توضیحات", labelEn: "Legal & Summary", icon: ShieldCheck },
];

export function CreateHoldingView({ onHoldingCreated, onCancel }: CreateHoldingViewProps) {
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
        subsidiaries: [],
        tags: tagsRaw
          .split(/[,،]+/)
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const token = getAuthToken();
      const res = await fetch(`/api/customers/overrides/custom_holdings/${encodeURIComponent(created.id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(created),
      });

      if (!res.ok) {
        throw new Error(isRtl ? "خطا در ذخیره هولدینگ در سرور" : "Failed to save holding on server");
      }

      try {
        const existing = JSON.parse(localStorage.getItem("esp_custom_holdings_v1") || "[]") as Holding[];
        localStorage.setItem("esp_custom_holdings_v1", JSON.stringify([created, ...existing]));
      } catch {}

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
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="1991945111"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وب‌سایت رسمی" : "Website"}</Label>
            <Input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://pgpic.ir"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "لینک کدال" : "Codal URL"}</Label>
            <Input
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
              value={nationalIdNumber}
              onChange={(e) => setNationalIdNumber(e.target.value)}
              placeholder="10320000000"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد اقتصادی" : "Economic Code"}</Label>
            <Input
              value={economicCode}
              onChange={(e) => setEconomicCode(e.target.value)}
              placeholder="411111111111"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شماره ثبت" : "Registration No."}</Label>
            <Input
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
    </AtlasCreateWizardShell>
  );
}

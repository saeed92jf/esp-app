// src/modules/customers/components/CreateCustomerView.tsx
"use client";

import React, { useState, useRef } from "react";
import { useLocale } from "next-intl";
import { Building2, Factory, ShieldCheck, UploadCloud, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { customersService } from "../services/customers.service";
import { IRANIAN_HOLDINGS } from "../data/holdings.data";
import { storeCustomPlant, customerToPlantFacility } from "../utils/petro-unifier";
import { AtlasCreateWizardShell, type WizardStepDef } from "./AtlasCreateWizardShell";
import type { Customer, CustomerCreateInput } from "../types/customers.types";
import type { PlantProcessType } from "../types/plants.types";

interface CreateCustomerViewProps {
  onCustomerCreated: (customer: Customer) => void;
  onCancel: () => void;
}

const STEPS: WizardStepDef[] = [
  { id: "general", labelFa: "هویت و تماس", labelEn: "Identity & Contact", icon: Building2 },
  { id: "technical", labelFa: "مشخصات فنی و هلدینگ", labelEn: "Technical & Holding", icon: Factory },
  { id: "legal", labelFa: "شناسه‌های حقوقی", labelEn: "Legal Identifiers", icon: ShieldCheck },
];

const PROCESS_OPTIONS: { id: PlantProcessType; labelFa: string; labelEn: string }[] = [
  { id: "olefin", labelFa: "الفین (اتیلن / پروپیلن)", labelEn: "Olefin" },
  { id: "aromatic", labelFa: "آروماتیک", labelEn: "Aromatic" },
  { id: "methanol", labelFa: "متانول", labelEn: "Methanol" },
  { id: "urea_ammonia", labelFa: "اوره و آمونیاک", labelEn: "Urea & Ammonia" },
  { id: "polymer", labelFa: "پلیمر و پلی‌الفین", labelEn: "Polymer" },
  { id: "refinery", labelFa: "پالایشگاه", labelEn: "Refinery" },
  { id: "utility", labelFa: "یوتیلیتی", labelEn: "Utility" },
  { id: "chemicals", labelFa: "شیمیایی و پایین‌دستی", labelEn: "Chemicals" },
];

export function CreateCustomerView({
  onCustomerCreated,
  onCancel,
}: CreateCustomerViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 1: General & Contact (no pre-filled defaults)
  const [persianTitle, setPersianTitle] = useState("");
  const [companyNameEn, setCompanyNameEn] = useState("");
  const [abbrv, setAbbrv] = useState("");
  const [industry, setIndustry] = useState("");
  const [city, setCity] = useState("");
  const [tel1, setTel1] = useState("");
  const [website, setWebsite] = useState("");
  const [officeAddress, setOfficeAddress] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  // Step 2: Technical & Holding (all empty, manual entry)
  const [holdingId, setHoldingId] = useState("");
  const [processType, setProcessType] = useState<string>("");
  const [unitTypeFa, setUnitTypeFa] = useState("");
  const [nominalCapacityFa, setNominalCapacityFa] = useState("");
  const [licensorsText, setLicensorsText] = useState("");
  const [engineeringText, setEngineeringText] = useState("");
  const [productsText, setProductsText] = useState("");

  // Step 3: Legal & Identifiers
  const [nationalId, setNationalId] = useState("");
  const [economicCode, setEconomicCode] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [tseSymbol, setTseSymbol] = useState("");
  const [codalUrl, setCodalUrl] = useState("");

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

  const splitList = (raw: string): string[] | undefined => {
    const items = raw
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return items.length > 0 ? items : undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!persianTitle.trim() && !companyNameEn.trim()) {
      setStep(0);
      toast.error(isRtl ? "نام فارسی یا انگلیسی کارفرما الزامی است." : "Client name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedHolding = IRANIAN_HOLDINGS.find((h) => h.id === holdingId);
      const hasProcess = Boolean(processType);

      const payload: CustomerCreateInput = {
        persian_title_fa: persianTitle.trim() || companyNameEn.trim(),
        company_name_en: companyNameEn.trim(),
        company_abbrv: abbrv.trim() || undefined,
        industry: industry.trim() || undefined,
        city: city.trim() || undefined,
        website: website.trim() || undefined,
        tel_code1: tel1.trim() || undefined,
        office_address_fa: officeAddress.trim() || undefined,
        logo_url: logoUrl.trim() || undefined,
        is_petrochemical: hasProcess || industry.trim().toLowerCase().includes("petro"),
        process_type: hasProcess ? (processType as PlantProcessType) : undefined,
        unit_type_fa: unitTypeFa.trim() || undefined,
        holding_id: holdingId || undefined,
        holding_name_fa: selectedHolding?.nameFa || undefined,
        nominal_capacity_fa: nominalCapacityFa.trim() || undefined,
        licensors: splitList(licensorsText),
        engineering_companies: splitList(engineeringText),
        main_products_fa: splitList(productsText),
        national_id_number: nationalId.trim() || undefined,
        economic_code: economicCode.trim() || undefined,
        registration_number: regNumber.trim() || undefined,
        postal_code: postalCode.trim() || undefined,
        tse_symbol: tseSymbol.trim() || undefined,
        codal_url: codalUrl.trim() || undefined,
      };

      const created = await customersService.createCustomer(payload);
      if (payload.is_petrochemical) {
        storeCustomPlant(customerToPlantFacility(created));
      }

      toast.success(isRtl ? "کلاینت جدید با موفقیت ثبت شد." : "New client created successfully.");
      onCustomerCreated(created);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت کلاینت" : "Failed to save client"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AtlasCreateWizardShell
      isRtl={isRtl}
      icon={Building2}
      titleFa="ساخت کلاینت جدید"
      titleEn="Create New Client"
      subtitleFa="ثبت مرحله‌ای مشخصات کارفرما، اطلاعات فنی و شناسه‌های حقوقی"
      subtitleEn="Step-by-step registration of client profile, technical specs, and legal IDs"
      steps={STEPS}
      activeStep={step}
      onStepChange={setStep}
      onCancel={onCancel}
      onSubmit={handleSubmit}
      submitLabelFa="ثبت نهایی کلاینت"
      submitLabelEn="Save Client"
      isSubmitting={isSubmitting}
    >
      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام فارسی شرکت *" : "Company Name (FA) *"}</Label>
            <Input
              value={persianTitle}
              onChange={(e) => setPersianTitle(e.target.value)}
              placeholder={isRtl ? "نام شرکت یا مجتمع..." : "Persian name"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام انگلیسی" : "Company Name (EN)"}</Label>
            <Input
              value={companyNameEn}
              onChange={(e) => setCompanyNameEn(e.target.value)}
              placeholder="Company English Name"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام اختصاری" : "Abbreviation"}</Label>
            <Input
              value={abbrv}
              onChange={(e) => setAbbrv(e.target.value)}
              placeholder="e.g. BIPC"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "حوزه صنعت" : "Industry"}</Label>
            <Input
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder={isRtl ? "پتروشیمی، پالایشگاهی، فولاد..." : "Petrochemical, Refinery..."}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شهر" : "City"}</Label>
            <Input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={isRtl ? "نام شهر..." : "City"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "تلفن" : "Phone"}</Label>
            <Input
              value={tel1}
              onChange={(e) => setTel1(e.target.value)}
              placeholder="021-..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وب‌سایت" : "Website"}</Label>
            <Input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://..."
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
                title={isRtl ? "آپلود لوگو" : "Upload logo"}
              >
                {isUploadingLogo ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نشانی" : "Address"}</Label>
            <Input
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              placeholder={isRtl ? "آدرس دفتر یا مجتمع..." : "Address..."}
            />
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "هلدینگ بالادستی" : "Parent Holding"}</Label>
            <Select value={holdingId} onValueChange={setHoldingId}>
              <SelectTrigger className="w-full h-9 text-xs">
                <SelectValue placeholder={isRtl ? "انتخاب هلدینگ (اختیاری)" : "Select holding (optional)"} />
              </SelectTrigger>
              <SelectContent>
                {IRANIAN_HOLDINGS.map((h) => (
                  <SelectItem key={h.id} value={h.id} className="text-xs">
                    {h.nameFa}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نوع فرآیند" : "Process Type"}</Label>
            <Select value={processType} onValueChange={setProcessType}>
              <SelectTrigger className="w-full h-9 text-xs">
                <SelectValue placeholder={isRtl ? "انتخاب نوع فرآیند (اختیاری)" : "Select process type (optional)"} />
              </SelectTrigger>
              <SelectContent>
                {PROCESS_OPTIONS.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs">
                    {isRtl ? p.labelFa : p.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نوع واحد" : "Unit Type"}</Label>
            <Input
              value={unitTypeFa}
              onChange={(e) => setUnitTypeFa(e.target.value)}
              placeholder={isRtl ? "مثال: واحد متانول" : "Unit type"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "ظرفیت اسمی" : "Nominal Capacity"}</Label>
            <Input
              value={nominalCapacityFa}
              onChange={(e) => setNominalCapacityFa(e.target.value)}
              placeholder={isRtl ? "مثال: ۱ میلیون تن در سال" : "e.g. 1M tons/yr"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "لایسنسورها (با ویرگول)" : "Licensors (comma-separated)"}</Label>
            <Input
              value={licensorsText}
              onChange={(e) => setLicensorsText(e.target.value)}
              placeholder="Technip, Linde..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شرکت‌های مهندسی (با ویرگول)" : "Engineering (comma-separated)"}</Label>
            <Input
              value={engineeringText}
              onChange={(e) => setEngineeringText(e.target.value)}
              placeholder="PIDEC, Sazeh..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium">{isRtl ? "محصولات اصلی (با ویرگول)" : "Main Products (comma-separated)"}</Label>
            <Input
              value={productsText}
              onChange={(e) => setProductsText(e.target.value)}
              placeholder={isRtl ? "اتیلن، پروپیلن، متانول..." : "Ethylene, Methanol..."}
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شناسه ملی" : "National ID"}</Label>
            <Input
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="10..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد اقتصادی" : "Economic Code"}</Label>
            <Input
              value={economicCode}
              onChange={(e) => setEconomicCode(e.target.value)}
              placeholder="411..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شماره ثبت" : "Registration No."}</Label>
            <Input
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
              placeholder="12345"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد پستی" : "Postal Code"}</Label>
            <Input
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="199..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نماد بورسی (TSE)" : "TSE Symbol"}</Label>
            <Input
              value={tseSymbol}
              onChange={(e) => setTseSymbol(e.target.value)}
              placeholder={isRtl ? "نماد..." : "Symbol"}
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
        </div>
      )}
    </AtlasCreateWizardShell>
  );
}

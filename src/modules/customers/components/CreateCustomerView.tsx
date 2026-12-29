// src/modules/customers/components/CreateCustomerView.tsx
"use client";

import React, { useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Buildings as Building2, Factory, ShieldCheck, CloudArrowUp as UploadCloud, SpinnerGap as Loader2 } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { toast } from "sonner";
import { customersService } from "../services/customers.service";
import { useSyncedHoldings, toHoldingComboboxOptions } from "../hooks/useSyncedHoldings";
import { storeCustomPlant, customerToPlantFacility } from "../utils/petro-unifier";
import { AtlasCreateWizardShell, type WizardStepDef } from "./AtlasCreateWizardShell";
import type { Customer, CustomerCreateInput } from "../types/customers.types";
import type { PlantProcessType } from "../types/plants.types";

interface CreateCustomerViewProps {
  onCustomerCreated: (customer: Customer) => void;
  onCancel: () => void;
  headerActions?: React.ReactNode;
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
  headerActions,
}: CreateCustomerViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { holdings } = useSyncedHoldings();
  const holdingOptions = useMemo(
    () => toHoldingComboboxOptions(holdings, isRtl, true),
    [holdings, isRtl]
  );

  // Step 1: General & Contact (no pre-filled defaults)
  const [persianTitle, setPersianTitle] = useState("");
  const [companyNameEn, setCompanyNameEn] = useState("");
  const [abbrv, setAbbrv] = useState("");
  const [industry, setIndustry] = useState("");
  const [city, setCity] = useState("");
  const [tel1, setTel1] = useState("");
  const [tel2, setTel2] = useState("");
  const [website, setWebsite] = useState("");
  const [officeAddress, setOfficeAddress] = useState("");
  const [officeAddressEn, setOfficeAddressEn] = useState("");
  const [plantAddress, setPlantAddress] = useState("");
  const [plantAddressEn, setPlantAddressEn] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  // Step 2: Technical & Holding (all empty, manual entry)
  const [holdingId, setHoldingId] = useState("");
  const [processType, setProcessType] = useState<string>("");
  const [plantCode, setPlantCode] = useState("");
  const [complexNameFa, setComplexNameFa] = useState("");
  const [owner1Fa, setOwner1Fa] = useState("");
  const [unitTypeFa, setUnitTypeFa] = useState("");
  const [nominalCapacityFa, setNominalCapacityFa] = useState("");
  const [capacityTonsPerYear, setCapacityTonsPerYear] = useState<number | "">("");
  const [feedstockFa, setFeedstockFa] = useState("");
  const [locationZone, setLocationZone] = useState<string>("");
  const [status, setStatus] = useState<string>("operational");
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
      const selectedHolding = holdings.find((h) => h.id === holdingId);
      const resolvedHoldingNameFa =
        selectedHolding?.nameFa ||
        (holdingId === "private" ? "بخش خصوصی" : holdingId === "governmental" ? "بخش دولتی" : undefined);
      const hasProcess = Boolean(processType);

      const payload: CustomerCreateInput = {
        persian_title_fa: persianTitle.trim() || companyNameEn.trim(),
        company_name_en: companyNameEn.trim(),
        company_abbrv: abbrv.trim() || undefined,
        industry: industry.trim() || undefined,
        city: city.trim() || undefined,
        website: website.trim() || undefined,
        tel_code1: tel1.trim() || undefined,
        tel_code2: tel2.trim() || undefined,
        office_address_fa: officeAddress.trim() || undefined,
        office_address_en: officeAddressEn.trim() || undefined,
        plant_address_fa: plantAddress.trim() || undefined,
        plant_address_en: plantAddressEn.trim() || undefined,
        logo_url: logoUrl.trim() || undefined,
        is_petrochemical: hasProcess || industry.trim().toLowerCase().includes("petro"),
        process_type: hasProcess ? (processType as PlantProcessType) : undefined,
        plant_code: plantCode.trim() || undefined,
        complex_name_fa: complexNameFa.trim() || undefined,
        owner1_fa: owner1Fa.trim() || undefined,
        unit_type_fa: unitTypeFa.trim() || undefined,
        holding_id: holdingId || undefined,
        holding_name_fa: resolvedHoldingNameFa,
        nominal_capacity_fa: nominalCapacityFa.trim() || undefined,
        capacity_tons_per_year: typeof capacityTonsPerYear === "number" ? capacityTonsPerYear : undefined,
        feedstock_fa: feedstockFa.trim() || undefined,
        location_zone: locationZone || undefined,
        status: status || undefined,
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
      headerActions={headerActions}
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
            <Label className="text-xs font-medium">{isRtl ? "تلفن دفتر" : "Office Phone"}</Label>
            <Input
              format="phone"
              value={tel1}
              onChange={(e) => setTel1(e.target.value)}
              placeholder="021-..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "تلفن کارخانه / فکس" : "Plant Phone / Fax"}</Label>
            <Input
              format="fax"
              value={tel2}
              onChange={(e) => setTel2(e.target.value)}
              placeholder="077-..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وب‌سایت" : "Website"}</Label>
            <Input
              format="url"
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
            <Label className="text-xs font-medium">{isRtl ? "نشانی دفتر (فارسی)" : "Office Address (FA)"}</Label>
            <Input
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              placeholder={isRtl ? "آدرس دفتر مرکزی..." : "Office address (FA)..."}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نشانی دفتر (انگلیسی)" : "Office Address (EN)"}</Label>
            <Input
              value={officeAddressEn}
              onChange={(e) => setOfficeAddressEn(e.target.value)}
              placeholder="Office address in English..."
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نشانی کارخانه / سایت (فارسی)" : "Plant Address (FA)"}</Label>
            <Input
              value={plantAddress}
              onChange={(e) => setPlantAddress(e.target.value)}
              placeholder={isRtl ? "آدرس مجتمع یا کارخانه..." : "Plant address (FA)..."}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نشانی کارخانه / سایت (انگلیسی)" : "Plant Address (EN)"}</Label>
            <Input
              value={plantAddressEn}
              onChange={(e) => setPlantAddressEn(e.target.value)}
              placeholder="Plant address in English..."
              dir="ltr"
            />
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "هلدینگ بالادستی / مادر" : "Parent Holding"}</Label>
            <Combobox
              value={holdingId}
              onChange={(val) => {
                setHoldingId(val);
                const selected = holdings.find((h) => h.id === val);
                if (selected && !industry.trim()) {
                  const text = `${selected.nameEn} ${(selected.tags || []).join(" ")}`.toLowerCase();
                  if (text.includes("petro") || text.includes("پتروشیمی")) {
                    setIndustry("Petrochemical");
                  }
                }
              }}
              placeholder={isRtl ? "انتخاب هلدینگ (اختیاری)" : "Select holding (optional)"}
              searchPlaceholder={isRtl ? "جستجوی هلدینگ..." : "Search holding..."}
              size="md"
              options={holdingOptions}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد پلنت" : "Plant Code"}</Label>
            <Input
              value={plantCode}
              onChange={(e) => setPlantCode(e.target.value.toUpperCase())}
              placeholder="OLEFIN-10"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام مجتمع" : "Complex Name"}</Label>
            <Input
              value={complexNameFa}
              onChange={(e) => setComplexNameFa(e.target.value)}
              placeholder={isRtl ? "نام مجتمع صنعتی..." : "Complex name"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "مالک / بهره‌بردار" : "Owner / Operator"}</Label>
            <Input
              value={owner1Fa}
              onChange={(e) => setOwner1Fa(e.target.value)}
              placeholder={isRtl ? "نام مالک یا سهامدار اصلی" : "Primary owner"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نوع فرآیند" : "Process Type"}</Label>
            <Combobox
              value={processType}
              onChange={setProcessType}
              placeholder={isRtl ? "انتخاب نوع فرآیند (اختیاری)" : "Select process type (optional)"}
              size="md"
              options={PROCESS_OPTIONS.map((p) => ({
                value: p.id,
                label: isRtl ? p.labelFa : p.labelEn,
              }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "منطقه جغرافیایی" : "Location Zone"}</Label>
            <Combobox
              value={locationZone}
              onChange={setLocationZone}
              placeholder={isRtl ? "انتخاب منطقه (اختیاری)" : "Select zone (optional)"}
              size="md"
              options={[
                { value: "assaluyeh", label: isRtl ? "عسلویه (پارس جنوبی)" : "Assaluyeh" },
                { value: "mahshahr", label: isRtl ? "ماهشهر (بندر امام)" : "Mahshahr" },
                { value: "other_provinces", label: isRtl ? "سایر استان‌ها" : "Other Provinces" },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وضعیت بهره‌برداری" : "Operational Status"}</Label>
            <Combobox
              value={status}
              onChange={setStatus}
              size="md"
              options={[
                { value: "operational", label: isRtl ? "در حال بهره‌برداری" : "Operational" },
                { value: "expansion", label: isRtl ? "طرح توسعه" : "Expansion" },
                { value: "under_construction", label: isRtl ? "در حال ساخت" : "Under Construction" },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "ظرفیت عددی (تن/سال)" : "Capacity (Tons/Yr)"}</Label>
            <Input
              type="number"
              value={capacityTonsPerYear}
              onChange={(e) => setCapacityTonsPerYear(e.target.value ? Number(e.target.value) : "")}
              placeholder="1320000"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "خوراک اصلی" : "Feedstock"}</Label>
            <Input
              value={feedstockFa}
              onChange={(e) => setFeedstockFa(e.target.value)}
              placeholder={isRtl ? "گاز طبیعی، اتان، نفتا..." : "Natural gas, Ethane..."}
            />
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

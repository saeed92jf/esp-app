// src/modules/customers/components/CreateLicensorView.tsx
"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { Medal as Award, Globe, BookOpen } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { AtlasCreateWizardShell, type WizardStepDef } from "./AtlasCreateWizardShell";
import type { Licensor } from "../types/licensors.types";

interface CreateLicensorViewProps {
  onLicensorCreated: (licensor: Licensor) => void;
  onCancel: () => void;
}

const STEPS: WizardStepDef[] = [
  { id: "identity", labelFa: "هویت و وضعیت لایسنسور", labelEn: "Identity & Status", icon: Award },
  { id: "contact", labelFa: "کشور و اطلاعات تماس", labelEn: "Location & Contact", icon: Globe },
  { id: "history", labelFa: "سوابق و دانش فنی", labelEn: "Technical History", icon: BookOpen },
];

export function CreateLicensorView({ onLicensorCreated, onCancel }: CreateLicensorViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";

  const [step, setStep] = useState(0);
  const [nameEn, setNameEn] = useState("");
  const [nameFa, setNameFa] = useState("");
  const [licenseId, setLicenseId] = useState("");
  const [currentSituation, setCurrentSituation] = useState("Active");
  const [logoUrl, setLogoUrl] = useState("");

  const [countryFa, setCountryFa] = useState("");
  const [countryEn, setCountryEn] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [locationEn, setLocationEn] = useState("");
  const [telNo, setTelNo] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [mobileContactPerson, setMobileContactPerson] = useState("");

  const [historyFa, setHistoryFa] = useState("");
  const [historyEn, setHistoryEn] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const en = nameEn.trim() || nameFa.trim();
    if (!en) {
      setStep(0);
      toast.error(isRtl ? "نام لایسنسور الزامی است." : "Licensor name is required.");
      return;
    }

    const parsedLicenseId = Number(licenseId);
    const created: Licensor = {
      id: `licensor-${Date.now()}`,
      licenseId: Number.isFinite(parsedLicenseId) && parsedLicenseId > 0 ? parsedLicenseId : Date.now(),
      nameEn: en,
      nameFa: nameFa.trim() || en,
      currentSituationEn: currentSituation.trim() || "Active",
      logoUrl: logoUrl.trim() || undefined,
      countryFa: countryFa.trim() || "نامشخص",
      countryEn: countryEn.trim() || "Unknown",
      countryCode: countryCode.trim().toUpperCase() || "INTL",
      headquartersFa: locationEn.trim() || "-",
      headquartersEn: locationEn.trim() || "-",
      establishedYear: new Date().getFullYear(),
      locationEn: locationEn.trim() || "-",
      addressEn: locationEn.trim() || "-",
      telNo: telNo.trim() || undefined,
      email: email.trim() || undefined,
      website: website.trim() || "",
      contactPerson: contactPerson.trim() || undefined,
      mobileContactPerson: mobileContactPerson.trim() || undefined,
      processCategories: ["general_epc"],
      keyTechnologies: [],
      descriptionFa: historyFa.trim() || nameFa.trim() || en,
      descriptionEn: historyEn.trim() || undefined,
      licensedPlants: [],
      espRelevanceFa: "",
      sources: [],
      historyFa: historyFa.trim() || undefined,
      historyEn: historyEn.trim() || undefined,
    };

    try {
      const existing = JSON.parse(localStorage.getItem("esp_custom_licensors_v1") || "[]") as Licensor[];
      localStorage.setItem("esp_custom_licensors_v1", JSON.stringify([created, ...existing]));
    } catch {}

    toast.success(isRtl ? "لایسنسور جدید با موفقیت ثبت شد." : "New licensor created successfully.");
    onLicensorCreated(created);
  };

  return (
    <AtlasCreateWizardShell
      isRtl={isRtl}
      icon={Award}
      titleFa="ساخت لایسنسور فرآیندی جدید"
      titleEn="Create New Process Licensor"
      subtitleFa="ثبت مرحله‌ای لایسنسور، موقعیت جغرافیایی، رابط و سوابق فناوری"
      subtitleEn="Step-by-step registration of process licensor, contact info, and history"
      steps={STEPS}
      activeStep={step}
      onStepChange={setStep}
      onCancel={onCancel}
      onSubmit={handleSubmit}
      submitLabelFa="ثبت نهایی لایسنسور"
      submitLabelEn="Save Licensor"
    >
      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام انگلیسی لایسنسور *" : "Licensor Name (EN) *"}</Label>
            <Input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Haldor Topsoe"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام فارسی لایسنسور" : "Licensor Name (FA)"}</Label>
            <Input
              value={nameFa}
              onChange={(e) => setNameFa(e.target.value)}
              placeholder={isRtl ? "مثال: هالدور تاپسو" : "Persian name"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شناسه لایسنس" : "License ID"}</Label>
            <Input
              value={licenseId}
              onChange={(e) => setLicenseId(e.target.value)}
              placeholder="1042"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وضعیت فعلی" : "Current Status"}</Label>
            <Input
              value={currentSituation}
              onChange={(e) => setCurrentSituation(e.target.value)}
              placeholder="Active"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium">{isRtl ? "لینک لوگو (اختیاری)" : "Logo URL (Optional)"}</Label>
            <Input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              dir="ltr"
            />
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کشور (فارسی)" : "Country (FA)"}</Label>
            <Input value={countryFa} onChange={(e) => setCountryFa(e.target.value)} placeholder={isRtl ? "دانمارک" : "Denmark"} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کشور (انگلیسی)" : "Country (EN)"}</Label>
            <Input value={countryEn} onChange={(e) => setCountryEn(e.target.value)} placeholder="Denmark" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "کد کشور" : "Country Code"}</Label>
            <Input value={countryCode} onChange={(e) => setCountryCode(e.target.value)} placeholder="DK" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شهر / موقعیت" : "City / Location"}</Label>
            <Input value={locationEn} onChange={(e) => setLocationEn(e.target.value)} placeholder="Copenhagen" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "تلفن" : "Telephone"}</Label>
            <Input format="phone" value={telNo} onChange={(e) => setTelNo(e.target.value)} placeholder="+45 ..." dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "ایمیل" : "Email"}</Label>
            <Input format="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="info@company.com" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "وب‌سایت" : "Website"}</Label>
            <Input format="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام رابط" : "Contact Person"}</Label>
            <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="John Doe" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "موبایل رابط" : "Contact Mobile"}</Label>
            <Input format="phone" value={mobileContactPerson} onChange={(e) => setMobileContactPerson(e.target.value)} placeholder="+45 ..." dir="ltr" />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "توضیحات و سوابق فنی (فارسی)" : "Technical History (FA)"}</Label>
            <Textarea
              value={historyFa}
              onChange={(e) => setHistoryFa(e.target.value)}
              rows={4}
              placeholder={isRtl ? "معرفی فناوری‌ها و لایسنس‌های ارائه‌شده..." : "Persian summary..."}
              className="resize-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "توضیحات و سوابق فنی (انگلیسی)" : "Technical History (EN)"}</Label>
            <Textarea
              value={historyEn}
              onChange={(e) => setHistoryEn(e.target.value)}
              rows={4}
              placeholder="Process technologies, catalysts, and global references..."
              dir="ltr"
              className="resize-none"
            />
          </div>
        </div>
      )}
    </AtlasCreateWizardShell>
  );
}

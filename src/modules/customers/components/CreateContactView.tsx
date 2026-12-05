// src/modules/customers/components/CreateContactView.tsx
"use client";

import React, { useState } from "react";
import { useLocale } from "next-intl";
import { UserPlus, Phone, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { contactsService } from "../services/contacts.service";
import { AtlasCreateWizardShell, type WizardStepDef } from "./AtlasCreateWizardShell";
import type {
  CompanyContact,
  ContactCreateInput,
  ContactDepartment,
  ContactIndustry,
} from "../types/contacts.types";

interface CreateContactViewProps {
  onContactCreated: (contact: CompanyContact) => void;
  onCancel: () => void;
}

const STEPS: WizardStepDef[] = [
  { id: "identity", labelFa: "هویت و جایگاه سازمانی", labelEn: "Identity & Role", icon: UserPlus },
  { id: "contact", labelFa: "اطلاعات تماس", labelEn: "Contact Info", icon: Phone },
  { id: "notes", labelFa: "یادداشت و تایید", labelEn: "Notes & Confirm", icon: FileText },
];

const DEPARTMENTS: { id: ContactDepartment; labelFa: string; labelEn: string }[] = [
  { id: "management", labelFa: "مدیریت ارشد", labelEn: "Management" },
  { id: "commercial", labelFa: "بازرگانی و قراردادها", labelEn: "Commercial" },
  { id: "procurement", labelFa: "تدارکات و خرید", labelEn: "Procurement" },
  { id: "technical", labelFa: "فنی و مهندسی", labelEn: "Technical" },
  { id: "engineering", labelFa: "مهندسی فرآیند", labelEn: "Engineering" },
  { id: "maintenance", labelFa: "تعمیرات و نگهداری", labelEn: "Maintenance" },
  { id: "operations", labelFa: "بهره‌برداری", labelEn: "Operations" },
  { id: "other", labelFa: "سایر واحدها", labelEn: "Other" },
];

const INDUSTRIES: { id: ContactIndustry; labelFa: string; labelEn: string }[] = [
  { id: "petrochemical", labelFa: "پتروشیمی", labelEn: "Petrochemical" },
  { id: "refinery", labelFa: "پالایشگاه", labelEn: "Refinery" },
  { id: "gas", labelFa: "گاز", labelEn: "Gas" },
  { id: "steel", labelFa: "فولاد", labelEn: "Steel" },
  { id: "licensor", labelFa: "لایسنسور", labelEn: "Licensor" },
  { id: "other", labelFa: "سایر صنایع", labelEn: "Other" },
];

export function CreateContactView({ onContactCreated, onCancel }: CreateContactViewProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const { user } = useAuth();

  const [step, setStep] = useState(0);
  const [fullNameFa, setFullNameFa] = useState("");
  const [fullNameEn, setFullNameEn] = useState("");
  const [companyNameFa, setCompanyNameFa] = useState("");
  const [industry, setIndustry] = useState<ContactIndustry>("petrochemical");
  const [department, setDepartment] = useState<ContactDepartment>("commercial");
  const [jobTitleFa, setJobTitleFa] = useState("");
  const [jobTitleEn, setJobTitleEn] = useState("");

  const [phoneDirect, setPhoneDirect] = useState("");
  const [phoneExtension, setPhoneExtension] = useState("");
  const [mobilePhone, setMobilePhone] = useState("");
  const [email, setEmail] = useState("");
  const [locationFa, setLocationFa] = useState("");

  const [notesFa, setNotesFa] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullNameFa.trim() || !companyNameFa.trim()) {
      setStep(0);
      toast.error(isRtl ? "نام مخاطب و نام شرکت الزامی است." : "Contact name and company are required.");
      return;
    }

    const deptObj = DEPARTMENTS.find((d) => d.id === department);
    const input: ContactCreateInput = {
      fullNameFa: fullNameFa.trim(),
      fullNameEn: fullNameEn.trim() || undefined,
      companyNameFa: companyNameFa.trim(),
      industry,
      department,
      departmentTitleFa: deptObj?.labelFa || "سایر واحدها",
      jobTitleFa: jobTitleFa.trim() || "کارشناس",
      jobTitleEn: jobTitleEn.trim() || undefined,
      phoneDirect: phoneDirect.trim() || undefined,
      phoneExtension: phoneExtension.trim() || undefined,
      mobilePhone: mobilePhone.trim() || undefined,
      email: email.trim() || undefined,
      locationFa: locationFa.trim() || undefined,
      notesFa: notesFa.trim() || undefined,
      createdByUserId: user?.id,
      createdByUserName: user?.fullName || user?.email,
      createdByUserAvatar: user?.avatar,
    };

    const created = contactsService.addContact(input);
    toast.success(isRtl ? "مخاطب جدید با موفقیت در دفترچه تلفن ثبت شد." : "Contact added to phonebook.");
    onContactCreated(created);
  };

  return (
    <AtlasCreateWizardShell
      isRtl={isRtl}
      icon={UserPlus}
      titleFa="ساخت مخاطب جدید در دفترچه تلفن"
      titleEn="Create New Phonebook Contact"
      subtitleFa="ثبت مرحله‌ای مشخصات فردی، جایگاه سازمانی و راه‌های ارتباطی"
      subtitleEn="Step-by-step registration of contact profile, role, and communication details"
      steps={STEPS}
      activeStep={step}
      onStepChange={setStep}
      onCancel={onCancel}
      onSubmit={handleSubmit}
      submitLabelFa="ثبت نهایی مخاطب"
      submitLabelEn="Save Contact"
    >
      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام و نام خانوادگی (فارسی) *" : "Full Name (FA) *"}</Label>
            <Input
              value={fullNameFa}
              onChange={(e) => setFullNameFa(e.target.value)}
              placeholder={isRtl ? "مثال: مهندس علی رضایی" : "Persian full name"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "نام انگلیسی" : "Full Name (EN)"}</Label>
            <Input
              value={fullNameEn}
              onChange={(e) => setFullNameEn(e.target.value)}
              placeholder="Ali Rezaei"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "شرکت / مجتمع *" : "Company / Plant *"}</Label>
            <Input
              value={companyNameFa}
              onChange={(e) => setCompanyNameFa(e.target.value)}
              placeholder={isRtl ? "مثال: پتروشیمی بندر امام" : "Company name"}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "حوزه صنعت" : "Industry"}</Label>
            <Select value={industry} onValueChange={(v) => setIndustry(v as ContactIndustry)}>
              <SelectTrigger className="w-full h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INDUSTRIES.map((ind) => (
                  <SelectItem key={ind.id} value={ind.id} className="text-xs">
                    {isRtl ? ind.labelFa : ind.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "واحد سازمانی" : "Department"}</Label>
            <Select value={department} onValueChange={(v) => setDepartment(v as ContactDepartment)}>
              <SelectTrigger className="w-full h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id} className="text-xs">
                    {isRtl ? dept.labelFa : dept.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "عنوان شغلی (فارسی)" : "Job Title (FA)"}</Label>
            <Input
              value={jobTitleFa}
              onChange={(e) => setJobTitleFa(e.target.value)}
              placeholder={isRtl ? "مدیر بازرگانی" : "Job title"}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium">{isRtl ? "عنوان شغلی (انگلیسی)" : "Job Title (EN)"}</Label>
            <Input
              value={jobTitleEn}
              onChange={(e) => setJobTitleEn(e.target.value)}
              placeholder="Commercial Manager"
              dir="ltr"
            />
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "تلفن مستقیم" : "Direct Phone"}</Label>
            <Input value={phoneDirect} onChange={(e) => setPhoneDirect(e.target.value)} placeholder="021-88880000" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "داخلی" : "Extension"}</Label>
            <Input value={phoneExtension} onChange={(e) => setPhoneExtension(e.target.value)} placeholder="215" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "تلفن همراه" : "Mobile Phone"}</Label>
            <Input value={mobilePhone} onChange={(e) => setMobilePhone(e.target.value)} placeholder="09120000000" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "ایمیل" : "Email"}</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" dir="ltr" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-medium">{isRtl ? "موقعیت / دفتر" : "Location / Office"}</Label>
            <Input
              value={locationFa}
              onChange={(e) => setLocationFa(e.target.value)}
              placeholder={isRtl ? "دفتر مرکزی تهران / عسلویه" : "Tehran HQ"}
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{isRtl ? "یادداشت و توضیحات تکمیلی" : "Notes"}</Label>
            <Textarea
              value={notesFa}
              onChange={(e) => setNotesFa(e.target.value)}
              rows={4}
              placeholder={isRtl ? "ساعات پاسخگویی، پروژه‌های مرتبط یا توضیحات..." : "Notes..."}
              className="resize-none"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {isRtl
              ? `این مخاطب با نام «${user?.fullName || user?.email || "کاربر"}» در دفترچه تلفن ثبت خواهد شد.`
              : `This contact will be saved under "${user?.fullName || user?.email || "User"}".`}
          </p>
        </div>
      )}
    </AtlasCreateWizardShell>
  );
}

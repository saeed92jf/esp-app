// src/modules/customers/components/PhonebookDirectoryView.tsx
"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { MagnifyingGlass as Search, DotsThreeVertical as MoreVertical, CaretLeft as ChevronLeft, CaretDown as ChevronDown, User, UserPlus, UserCheck, Phone, Envelope as Mail, Buildings as Building2, Camera, Copy, Check, Trash as Trash2, PencilSimple as Pencil, X, ChatCircle as MessageCircle, Briefcase, Stack as Layers, Cpu, Wrench, Factory, ShieldCheck, ArrowUpRight, Flame, Medal as Award, Bank as Landmark, Funnel, WarningCircle, DeviceMobile, Star, SidebarSimple, ArrowCounterClockwise } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { SpotlightCard } from "@/components/ui/interactions/SpotlightCard";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { formatLocaleNumber } from "@/lib/format-number";
import { cn } from "@/lib/utils";
import { useAuth } from "@/modules/auth/hooks/use-auth";
import { IRANIAN_HOLDINGS } from "../data/holdings.data";
import { IRANIAN_PLANTS } from "../data/plants.data";
import { IRANIAN_LICENSORS } from "../data/licensors.data";
import { contactsService, inferContactIndustry } from "../services/contacts.service";
import { customersService } from "../services/customers.service";
import { buildSearchVariants, smartMatch, highlightText } from "../utils/smart-search";
import type { Customer } from "../types/customers.types";
import type { CompanyContact, ContactDepartment, ContactCreateInput, ContactIndustry } from "../types/contacts.types";

const DEPARTMENT_CONFIG: Record<
  ContactDepartment,
  { labelFa: string; labelEn: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  management: {
    labelFa: "مدیریت ارشد",
    labelEn: "Management",
    icon: ShieldCheck,
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
  },
  commercial: {
    labelFa: "بازرگانی و قراردادها",
    labelEn: "Commercial",
    icon: Briefcase,
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30",
  },
  procurement: {
    labelFa: "تدارکات و خرید کالا",
    labelEn: "Procurement",
    icon: Layers,
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  },
  technical: {
    labelFa: "فنی و مهندسی",
    labelEn: "Technical",
    icon: Cpu,
    color: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/30",
  },
  maintenance: {
    labelFa: "تعمیرات و اورهال",
    labelEn: "Maintenance",
    icon: Wrench,
    color: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30",
  },
  operations: {
    labelFa: "بهره‌برداری و تولید",
    labelEn: "Operations",
    icon: Factory,
    color: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/30",
  },
  engineering: {
    labelFa: "مهندسی و توسعه",
    labelEn: "Engineering",
    icon: ShieldCheck,
    color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/30",
  },
  other: {
    labelFa: "سایر واحدها",
    labelEn: "Other",
    icon: User,
    color: "bg-muted text-muted-foreground border-border",
  },
};

const INDUSTRY_FILTERS: {
  id: "all" | ContactIndustry;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", labelFa: "همه صنایع", labelEn: "All Industries", icon: Building2 },
  { id: "petrochemical", labelFa: "پتروشیمی و پلیمر", labelEn: "Petrochemical", icon: Factory },
  { id: "steel", labelFa: "فولاد و فلزات", labelEn: "Steel & Metallurgy", icon: Layers },
  { id: "refinery", labelFa: "پالایشگاه و نفت", labelEn: "Refinery & Oil", icon: Flame },
  { id: "gas", labelFa: "گاز و انرژی", labelEn: "Gas & Energy", icon: Cpu },
  { id: "licensor", labelFa: "لایسنسورها", labelEn: "Licensors", icon: Award },
  { id: "other", labelFa: "سایر / بدون شرکت", labelEn: "Other / Independent", icon: Briefcase },
];

export const INDUSTRY_TAGS: {
  id: ContactIndustry;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "petrochemical", labelFa: "پتروشیمی و پلیمر", labelEn: "Petrochemical", icon: Factory },
  { id: "steel", labelFa: "فولاد و فلزات", labelEn: "Steel & Metallurgy", icon: Layers },
  { id: "refinery", labelFa: "پالایشگاه و نفت", labelEn: "Refinery & Oil", icon: Flame },
  { id: "gas", labelFa: "گاز و انرژی", labelEn: "Gas & Energy", icon: Cpu },
  { id: "licensor", labelFa: "لایسنسور و تکنولوژی", labelEn: "Licensor & Tech", icon: Award },
  { id: "other", labelFa: "سایر / بدون شرکت", labelEn: "Other / Independent", icon: Briefcase },
];

const AVATAR_PALETTES = [
  "from-emerald-500/20 to-emerald-600/30 text-emerald-800 dark:text-emerald-200 border-emerald-500/30",
  "from-amber-500/20 to-amber-600/30 text-amber-800 dark:text-amber-200 border-amber-500/30",
  "from-blue-500/20 to-blue-600/30 text-blue-800 dark:text-blue-200 border-blue-500/30",
  "from-purple-500/20 to-purple-600/30 text-purple-800 dark:text-purple-200 border-purple-500/30",
  "from-rose-500/20 to-rose-600/30 text-rose-800 dark:text-rose-200 border-rose-500/30",
  "from-teal-500/20 to-teal-600/30 text-teal-800 dark:text-teal-200 border-teal-500/30",
  "from-indigo-500/20 to-indigo-600/30 text-indigo-800 dark:text-indigo-200 border-indigo-500/30",
  "from-cyan-500/20 to-cyan-600/30 text-cyan-800 dark:text-cyan-200 border-cyan-500/30",
];

type ContactQuickFilter =
  | "all"
  | "has_mobile"
  | "has_phone"
  | "has_email"
  | "unnamed"
  | "missing_contact"
  | "key_contacts";

const HONORIFIC_PATTERN =
  /^(?:سرکار\s+خانو?م|جناب\s+آقای|جناب\s+آقا|مهندس\s+ارشد|سرکار|جناب|مهندس|دکتر|آقای|آقا|خانوم|خانم|استاد|حاج|mr\.?|mrs\.?|ms\.?|miss|dr\.?|eng\.?|prof\.?)\s+/i;

const EXACT_HONORIFIC_PATTERN =
  /^(?:سرکار\s+خانو?م|جناب\s+آقای|جناب\s+آقا|مهندس\s+ارشد|سرکار|جناب|مهندس|دکتر|آقای|آقا|خانوم|خانم|استاد|حاج|mr\.?|mrs\.?|ms\.?|miss|dr\.?|eng\.?|prof\.?)$/i;

const UNNAMED_PLACEHOLDERS = new Set([
  "",
  "-",
  "--",
  "---",
  "—",
  "–",
  ".",
  "?",
  "n/a",
  "na",
  "none",
  "null",
  "undefined",
  "unnamed",
  "unknown",
  "نامشخص",
  "بدون نام",
  "بی نام",
  "بی‌نام",
]);

function stripHonorifics(raw?: string): string {
  if (!raw) return "";
  let s = raw.replace(/\u200c/g, "\u200c").replace(/\s+/g, " ").trim();
  // Repeatedly strip leading honorifics (e.g. "جناب آقای دکتر علی رضایی")
  let prev = "";
  while (s && s !== prev) {
    prev = s;
    s = s.replace(HONORIFIC_PATTERN, "").trim();
  }
  if (EXACT_HONORIFIC_PATTERN.test(s)) {
    return "";
  }
  return s;
}

function isUnnamedContact(c: CompanyContact): boolean {
  const cleanFa = stripHonorifics(c.fullNameFa).toLowerCase();
  const cleanEn = stripHonorifics(c.fullNameEn).toLowerCase();
  const faEmpty = UNNAMED_PLACEHOLDERS.has(cleanFa);
  const enEmpty = UNNAMED_PLACEHOLDERS.has(cleanEn);
  return faEmpty && enEmpty;
}

function getContactDisplayName(c: CompanyContact, isRtl: boolean): string {
  const primary = isRtl ? c.fullNameFa : c.fullNameEn || c.fullNameFa;
  const fallback = isRtl ? c.fullNameEn : c.fullNameFa;
  const cleanPrimary = stripHonorifics(primary);
  if (cleanPrimary && !UNNAMED_PLACEHOLDERS.has(cleanPrimary.toLowerCase())) {
    return cleanPrimary;
  }
  const cleanFallback = stripHonorifics(fallback);
  if (cleanFallback && !UNNAMED_PLACEHOLDERS.has(cleanFallback.toLowerCase())) {
    return cleanFallback;
  }
  const job = isRtl ? c.jobTitleFa : c.jobTitleEn || c.jobTitleFa;
  if (job && !UNNAMED_PLACEHOLDERS.has(job.trim().toLowerCase())) {
    return job.trim();
  }
  return isRtl ? "بدون نام (نیازمند تکمیل)" : "Unnamed Contact";
}

function getContactAvatarInitial(c: CompanyContact, isRtl: boolean): string {
  const primary = isRtl ? c.fullNameFa : c.fullNameEn || c.fullNameFa;
  const fallback = isRtl ? c.fullNameEn : c.fullNameFa;
  const cleanPrimary = stripHonorifics(primary);
  if (cleanPrimary && !UNNAMED_PLACEHOLDERS.has(cleanPrimary.toLowerCase())) {
    return cleanPrimary[0].toUpperCase();
  }
  const cleanFallback = stripHonorifics(fallback);
  if (cleanFallback && !UNNAMED_PLACEHOLDERS.has(cleanFallback.toLowerCase())) {
    return cleanFallback[0].toUpperCase();
  }
  return "";
}

interface AvatarTheme {
  palette: string;
  heroBg: string;
  avatarRing: string;
  miniAvatar: string;
  spotlightRgb: string;
}

const AVATAR_THEMES: AvatarTheme[] = [
  {
    palette: AVATAR_PALETTES[0],
    heroBg: "from-emerald-600 via-emerald-700 to-teal-800",
    avatarRing: "bg-emerald-500/25 border-emerald-200/80 text-white",
    miniAvatar: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    spotlightRgb: "16, 185, 129",
  },
  {
    palette: AVATAR_PALETTES[1],
    heroBg: "from-amber-500 via-amber-600 to-orange-700",
    avatarRing: "bg-amber-400/25 border-amber-200/80 text-white",
    miniAvatar: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    spotlightRgb: "245, 158, 11",
  },
  {
    palette: AVATAR_PALETTES[2],
    heroBg: "from-sky-600 via-blue-600 to-indigo-700",
    avatarRing: "bg-sky-400/25 border-sky-200/80 text-white",
    miniAvatar: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
    spotlightRgb: "2, 132, 199",
  },
  {
    palette: AVATAR_PALETTES[3],
    heroBg: "from-violet-600 via-purple-600 to-fuchsia-700",
    avatarRing: "bg-purple-400/25 border-purple-200/80 text-white",
    miniAvatar: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
    spotlightRgb: "139, 92, 246",
  },
  {
    palette: AVATAR_PALETTES[4],
    heroBg: "from-rose-500 via-rose-600 to-pink-700",
    avatarRing: "bg-rose-400/25 border-rose-200/80 text-white",
    miniAvatar: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    spotlightRgb: "244, 63, 94",
  },
  {
    palette: AVATAR_PALETTES[5],
    heroBg: "from-teal-600 via-teal-700 to-cyan-800",
    avatarRing: "bg-teal-400/25 border-teal-200/80 text-white",
    miniAvatar: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
    spotlightRgb: "20, 184, 166",
  },
  {
    palette: AVATAR_PALETTES[6],
    heroBg: "from-indigo-600 via-indigo-700 to-slate-800",
    avatarRing: "bg-indigo-400/25 border-indigo-200/80 text-white",
    miniAvatar: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
    spotlightRgb: "99, 102, 241",
  },
  {
    palette: AVATAR_PALETTES[7],
    heroBg: "from-cyan-600 via-sky-700 to-blue-800",
    avatarRing: "bg-cyan-400/25 border-cyan-200/80 text-white",
    miniAvatar: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
    spotlightRgb: "6, 182, 212",
  },
];

const UNNAMED_AVATAR_THEME: AvatarTheme = {
  palette: "from-amber-500/15 to-amber-600/25 text-amber-700 dark:text-amber-300 border-amber-500/35",
  heroBg: "from-amber-600 via-amber-700 to-orange-800",
  avatarRing: "bg-amber-400/25 border-amber-200/80 text-white",
  miniAvatar: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
  spotlightRgb: "245, 158, 11",
};

function getAvatarTheme(str: string, unnamed = false): AvatarTheme {
  if (unnamed) return UNNAMED_AVATAR_THEME;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % AVATAR_THEMES.length;
  return AVATAR_THEMES[idx];
}

function getAvatarPalette(str: string) {
  return getAvatarTheme(str).palette;
}

const OVERLAY_SCROLLBAR_CLASS =
  "overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin] [scrollbar-color:rgba(100,116,139,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-track-piece]:bg-transparent [&::-webkit-scrollbar-corner]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-400/30 hover:[&::-webkit-scrollbar-thumb]:bg-slate-500/55";

const HIDDEN_NATIVE_SCROLLBAR_CLASS =
  "overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function mapCustomerIndustryToContactIndustry(
  industry?: string | null,
  tags?: string[] | null,
  name?: string | null
): ContactIndustry {
  const raw = `${industry || ""} ${(tags || []).join(" ")} ${name || ""}`.toLowerCase();
  if (raw.includes("petrochem") || raw.includes("polymer") || raw.includes("پتروشیمی") || raw.includes("پلیمر")) {
    return "petrochemical";
  }
  if (raw.includes("steel") || raw.includes("metal") || raw.includes("فولاد") || raw.includes("ذوب") || raw.includes("مس")) {
    return "steel";
  }
  if (raw.includes("refiner") || raw.includes("oil") || raw.includes("پالایش") || raw.includes("نفت")) {
    return "refinery";
  }
  if (raw.includes("gas") || raw.includes("energy") || raw.includes("گاز") || raw.includes("انرژی")) {
    return "gas";
  }
  if (raw.includes("licensor") || raw.includes("لایسنسور") || raw.includes("technology")) {
    return "licensor";
  }
  return "other";
}

function FloatingOverlayScrollbar({
  scrollRef,
  insetClass = "top-[22px] bottom-[22px]",
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  insetClass?: string;
}) {
  const thumbRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const update = () => {
      const { scrollHeight, clientHeight, scrollTop } = el;
      const canScroll = scrollHeight > clientHeight + 2;
      setVisible(canScroll);
      if (!canScroll || !thumbRef.current || !trackRef.current) return;
      const trackHeight = trackRef.current.clientHeight;
      if (trackHeight <= 0) return;
      const thumbHeight = Math.max(28, Math.round((clientHeight / scrollHeight) * trackHeight));
      const maxTop = Math.max(0, trackHeight - thumbHeight);
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      const top = Math.min(maxTop, Math.max(0, (scrollTop / maxScroll) * maxTop));
      thumbRef.current.style.height = `${thumbHeight}px`;
      thumbRef.current.style.transform = `translate3d(0, ${top}px, 0)`;
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) {
      ro.observe(el.firstElementChild);
    }
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [scrollRef]);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute end-1.5 w-1.5 z-40 transition-opacity duration-150",
        insetClass,
        visible ? "opacity-100" : "opacity-0"
      )}
    >
      <div
        ref={thumbRef}
        className="w-full rounded-full bg-slate-900/25 dark:bg-white/30 ring-1 ring-white/25 backdrop-blur-xs will-change-transform"
      />
    </div>
  );
}

export interface PhonebookDirectoryViewProps {
  isAdmin?: boolean;
}

export function PhonebookDirectoryView({ isAdmin: propIsAdmin }: PhonebookDirectoryViewProps = {}) {
  const { user } = useAuth();
  const isAdmin = propIsAdmin ?? (user?.role === "superadmin" || user?.role === "admin");

  const locale = useLocale();
  const isRtl = locale === "fa";
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialCompany = searchParams.get("company") || "all";
  const initialSearch = searchParams.get("q") || "";
  const actionQuery = searchParams.get("action");

  const [search, setSearch] = useState(initialSearch);
  const [selectedIndustry, setSelectedIndustry] = useState<"all" | ContactIndustry>("all");
  const [selectedCompany, setSelectedCompany] = useState<string>(initialCompany);
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [quickFilter, setQuickFilter] = useState<ContactQuickFilter>("all");
  const [groupBy, setGroupBy] = useState<"name" | "company">("name");
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(true);
  const [rawContacts, setRawContacts] = useState<CompanyContact[]>([]);
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Admin Delete Confirmation State
  const [contactToDelete, setContactToDelete] = useState<{ id: string; name: string } | null>(null);

  // Responsive device check: True only for screen width < 1024px
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Active Selected Contact / Company (Display-Only Preview)
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [selectedCompanyKey, setSelectedCompanyKey] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const { scrollY: previewScrollY } = useScroll({ container: previewScrollRef });
  const heroOpacity = useTransform(previewScrollY, [0, 95], [1, 0]);
  const heroScale = useTransform(previewScrollY, [0, 95], [1, 0.94]);
  const heroY = useTransform(previewScrollY, [0, 95], [0, -14]);
  const headerBgOpacity = useTransform(previewScrollY, [55, 125], [0, 1]);
  const headerContentOpacity = useTransform(previewScrollY, [70, 130], [0, 1]);
  const headerContentY = useTransform(previewScrollY, [70, 130], [6, 0]);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: listScrollProgress } = useScroll({ container: listScrollRef });
  const smoothListProgress = useSpring(listScrollProgress, {
    stiffness: 340,
    damping: 32,
    mass: 0.4,
    restDelta: 0.001,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isMoreFieldsOpen, setIsMoreFieldsOpen] = useState(false);

  // Form State
  const [formFirstName, setFormFirstName] = useState("");
  const [formLastName, setFormLastName] = useState("");
  const [formFullNameEn, setFormFullNameEn] = useState("");
  const [formCompanyName, setFormCompanyName] = useState("");
  const [formIndustry, setFormIndustry] = useState<ContactIndustry>("petrochemical");
  const [formJobTitle, setFormJobTitle] = useState("");
  const [formJobTitleEn, setFormJobTitleEn] = useState("");
  const [formDept, setFormDept] = useState<ContactDepartment>("commercial");
  const [formPhone, setFormPhone] = useState("");
  const [formExtension, setFormExtension] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formAvatarUrl, setFormAvatarUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Company options for Combobox (including holdings, plants, licensors, and custom/no company)
  const companyOptions = useMemo<ComboboxOption[]>(() => {
    const list: ComboboxOption[] = [];

    // Option for independent / without company
    list.push({
      value: "NONE",
      label: isRtl ? "بدون شرکت (مستقل / مشاور)" : "No Company (Independent)",
      triggerLabel: isRtl ? "بدون شرکت (مستقل)" : "No Company (Independent)",
      hint: isRtl ? "مستقل" : "Independent",
      icon: <User className="size-3.5 text-muted-foreground" />,
    });

    const seenNames = new Set<string>();

    // 1. Iranian Holdings
    IRANIAN_HOLDINGS.forEach((h) => {
      if (!seenNames.has(h.nameFa)) {
        seenNames.add(h.nameFa);
        list.push({
          value: h.nameFa,
          label: h.nameFa,
          hint: isRtl ? "هلدینگ" : "Holding",
          icon: <Landmark className="size-3.5 text-primary" />,
          searchTerms: [h.nameFa, h.nameEn || "", h.companyAbbrv || "", h.tseSymbol || ""].filter(Boolean),
        });
      }
    });

    // 2. Plants / Complexes
    IRANIAN_PLANTS.forEach((p) => {
      if (!seenNames.has(p.nameFa)) {
        seenNames.add(p.nameFa);
        list.push({
          value: p.nameFa,
          label: p.nameFa,
          hint: isRtl ? "مجتمع" : "Plant",
          icon: <Factory className="size-3.5 text-emerald-600" />,
          searchTerms: [p.nameFa, p.nameEn || "", p.code || "", p.tseSymbol || ""].filter(Boolean),
        });
      }
    });

    // 3. Licensors
    IRANIAN_LICENSORS.forEach((l) => {
      if (!seenNames.has(l.nameFa)) {
        seenNames.add(l.nameFa);
        list.push({
          value: l.nameFa,
          label: l.nameFa,
          hint: isRtl ? "لایسنسور" : "Licensor",
          icon: <Award className="size-3.5 text-blue-600" />,
          searchTerms: [l.nameFa, l.nameEn || ""],
        });
      }
    });

    // 4. Other Companies from Contacts list
    rawContacts.forEach((c) => {
      if (
        c.companyNameFa &&
        !c.companyNameFa.includes("بدون شرکت") &&
        !c.companyNameFa.includes("مستقل") &&
        !seenNames.has(c.companyNameFa)
      ) {
        seenNames.add(c.companyNameFa);
        list.push({
          value: c.companyNameFa,
          label: c.companyNameFa,
          hint: isRtl ? "شرکت" : "Company",
          icon: <Building2 className="size-3.5 text-muted-foreground" />,
          searchTerms: [c.companyNameFa, c.companyNameEn || ""],
        });
      }
    });

    return list;
  }, [rawContacts, isRtl]);

  const handleCompanyChange = (val: string) => {
    if (!val || val === "NONE") {
      setFormCompanyName("");
      setFormIndustry("other");
      return;
    }
    setFormCompanyName(val);
    const inferred = inferContactIndustry({ companyNameFa: val } as CompanyContact);
    if (inferred && inferred !== "other") {
      setFormIndustry(inferred);
    }
  };

  // Load contacts based on core filters
  const refreshContacts = () => {
    const list = contactsService.getContacts({
      search,
      company: selectedCompany,
      department: selectedDept,
      industry: selectedIndustry,
    });
    setRawContacts(list);
  };

  // All contacts matching search only (for sidebar filter counts & company filter list)
  const searchMatchedContacts = useMemo(() => {
    return contactsService.getContacts({ search });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, rawContacts]);

  const contacts = useMemo(() => {
    if (quickFilter === "all") return rawContacts;
    return rawContacts.filter((c) => {
      switch (quickFilter) {
        case "has_mobile":
          return Boolean(c.mobilePhone && c.mobilePhone.trim() && c.mobilePhone.trim() !== "-");
        case "has_phone":
          return Boolean(c.phoneDirect && c.phoneDirect.trim() && c.phoneDirect.trim() !== "-");
        case "has_email":
          return Boolean(c.email && c.email.trim() && c.email.trim() !== "-");
        case "unnamed":
          return isUnnamedContact(c);
        case "missing_contact":
          return (
            (!c.mobilePhone || !c.mobilePhone.trim() || c.mobilePhone.trim() === "-") &&
            (!c.phoneDirect || !c.phoneDirect.trim() || c.phoneDirect.trim() === "-") &&
            (!c.email || !c.email.trim() || c.email.trim() === "-")
          );
        case "key_contacts":
          return Boolean(c.isKeyContact);
        default:
          return true;
      }
    });
  }, [rawContacts, quickFilter]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (selectedIndustry !== "all") n++;
    if (selectedDept !== "all") n++;
    if (selectedCompany !== "all") n++;
    if (quickFilter !== "all") n++;
    return n;
  }, [selectedIndustry, selectedDept, selectedCompany, quickFilter]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCompany("all");
    setSelectedDept("all");
    setSelectedIndustry("all");
    setQuickFilter("all");
  };

  useEffect(() => {
    refreshContacts();
  }, [search, selectedCompany, selectedDept, selectedIndustry]);

  useEffect(() => {
    let active = true;
    const loadCustomers = (forceRefresh = false) => {
      customersService
        .getCustomers({ limit: 3000, offset: 0 }, forceRefresh)
        .then((res) => {
          if (active && Array.isArray(res?.items)) {
            setAllCustomers(res.items);
          }
        })
        .catch(() => {});
    };

    contactsService.syncFromBackend(Boolean(user?.id)).then(() => {
      if (active) {
        refreshContacts();
      }
    });
    loadCustomers(false);

    const handleCustomersUpdated = () => loadCustomers(true);
    window.addEventListener("esp_customers_updated", handleCustomersUpdated);
    return () => {
      active = false;
      window.removeEventListener("esp_customers_updated", handleCustomersUpdated);
    };
  }, [user?.id]);

  useEffect(() => {
    const companyParam = searchParams.get("company");
    if (companyParam) {
      setSelectedCompany(companyParam);
    }
  }, [searchParams]);

  // Ensure preview always has an active contact on desktop
  useEffect(() => {
    if (!selectedContactId && contacts.length > 0) {
      setSelectedContactId(contacts[0].id);
    } else if (selectedContactId) {
      const exists = contacts.some((c) => c.id === selectedContactId);
      if (!exists && contacts.length > 0) {
        setSelectedContactId(contacts[0].id);
      } else if (!exists) {
        setSelectedContactId(null);
      }
    }
  }, [contacts, selectedContactId]);

  useEffect(() => {
    if (previewScrollRef.current) {
      previewScrollRef.current.scrollTop = 0;
    }
  }, [selectedContactId, selectedCompanyKey, groupBy]);

  const selectedContact = useMemo(() => {
    return contacts.find((c) => c.id === selectedContactId) || null;
  }, [contacts, selectedContactId]);

  // Calculate counts per industry (respecting search, company, department)
  const industryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: 0,
      petrochemical: 0,
      steel: 0,
      refinery: 0,
      gas: 0,
      licensor: 0,
      other: 0,
    };
    const allFiltered = contactsService.getContacts({ search, company: selectedCompany, department: selectedDept });
    counts.all = allFiltered.length;
    for (const c of allFiltered) {
      const ind = inferContactIndustry(c);
      counts[ind] = (counts[ind] || 0) + 1;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedCompany, selectedDept, rawContacts]);

  // Calculate counts per department (for Combobox labels)
  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    const allFiltered = contactsService.getContacts({ search, company: selectedCompany, industry: selectedIndustry });
    counts.all = allFiltered.length;
    for (const c of allFiltered) {
      counts[c.department] = (counts[c.department] || 0) + 1;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedCompany, selectedIndustry, rawContacts]);

  const industryFormOptions = useMemo<ComboboxOption[]>(() => {
    return INDUSTRY_TAGS.map((tag) => {
      const Icon = tag.icon;
      return {
        value: tag.id,
        label: isRtl ? tag.labelFa : tag.labelEn,
        icon: <Icon className="size-3.5 text-primary" />,
        searchTerms: [tag.labelFa, tag.labelEn, tag.id],
      };
    });
  }, [isRtl]);

  const deptFormOptions = useMemo<ComboboxOption[]>(() => {
    return (Object.keys(DEPARTMENT_CONFIG) as ContactDepartment[]).map((dKey) => {
      const conf = DEPARTMENT_CONFIG[dKey];
      const Icon = conf.icon;
      return {
        value: dKey,
        label: isRtl ? conf.labelFa : conf.labelEn,
        icon: <Icon className="size-3.5 text-primary" />,
        searchTerms: [conf.labelFa, conf.labelEn, dKey],
      };
    });
  }, [isRtl]);

  const deptFilterOptions = useMemo<ComboboxOption[]>(() => {
    const list: ComboboxOption[] = [
      {
        value: "all",
        label: isRtl ? "همه واحدهای سازمانی" : "All Departments",
        hint: formatLocaleNumber(deptCounts.all || 0, isRtl),
        icon: <Layers className="size-3.5 text-muted-foreground" />,
      },
    ];
    (Object.keys(DEPARTMENT_CONFIG) as ContactDepartment[]).forEach((dKey) => {
      const conf = DEPARTMENT_CONFIG[dKey];
      const Icon = conf.icon;
      list.push({
        value: dKey,
        label: isRtl ? conf.labelFa : conf.labelEn,
        hint: formatLocaleNumber(deptCounts[dKey] || 0, isRtl),
        icon: <Icon className="size-3.5 text-primary" />,
        searchTerms: [conf.labelFa, conf.labelEn],
      });
    });
    return list;
  }, [deptCounts, isRtl]);

  const companyFilterOptions = useMemo<ComboboxOption[]>(() => {
    const map = new Map<string, { count: number; en?: string }>();
    for (const c of searchMatchedContacts) {
      const name = (c.companyNameFa || "").trim();
      if (!name) continue;
      const existing = map.get(name);
      if (existing) {
        existing.count++;
      } else {
        map.set(name, { count: 1, en: c.companyNameEn });
      }
    }
    const sorted = Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count);
    const list: ComboboxOption[] = [
      {
        value: "all",
        label: isRtl ? "همه شرکت‌ها و مجتمع‌ها" : "All Companies",
        hint: formatLocaleNumber(searchMatchedContacts.length, isRtl),
        icon: <Building2 className="size-3.5 text-muted-foreground" />,
      },
    ];
    for (const [name, meta] of sorted) {
      list.push({
        value: name,
        label: name,
        hint: formatLocaleNumber(meta.count, isRtl),
        icon: <Building2 className="size-3.5 text-muted-foreground" />,
        searchTerms: [name, meta.en || ""].filter(Boolean),
      });
    }
    return list;
  }, [searchMatchedContacts, isRtl]);

  const quickCounts = useMemo(() => {
    let hasMobile = 0;
    let hasPhone = 0;
    let hasEmail = 0;
    let unnamed = 0;
    let missingContact = 0;
    let keyContacts = 0;
    for (const c of rawContacts) {
      const hm = Boolean(c.mobilePhone && c.mobilePhone.trim() && c.mobilePhone.trim() !== "-");
      const hp = Boolean(c.phoneDirect && c.phoneDirect.trim() && c.phoneDirect.trim() !== "-");
      const he = Boolean(c.email && c.email.trim() && c.email.trim() !== "-");
      if (hm) hasMobile++;
      if (hp) hasPhone++;
      if (he) hasEmail++;
      if (isUnnamedContact(c)) unnamed++;
      if (!hm && !hp && !he) missingContact++;
      if (c.isKeyContact) keyContacts++;
    }
    return {
      all: rawContacts.length,
      has_mobile: hasMobile,
      has_phone: hasPhone,
      has_email: hasEmail,
      unnamed,
      missing_contact: missingContact,
      key_contacts: keyContacts,
    };
  }, [rawContacts]);

  // Alphabetical Grouping (stripping honorifics; unnamed contacts grouped at the end under "#")
  const alphabeticalGroups = useMemo(() => {
    const groups: Record<string, CompanyContact[]> = {};

    for (const contact of contacts) {
      const unnamed = isUnnamedContact(contact);
      let letter = "#";

      if (!unnamed) {
        const clean = stripHonorifics(isRtl ? contact.fullNameFa : contact.fullNameEn || contact.fullNameFa);
        letter = clean[0] || "#";
        if (letter === "آ" || letter === "ا" || letter === "أ" || letter === "إ") {
          letter = isRtl ? "الف" : "A";
        } else {
          letter = letter.toUpperCase();
        }
      }

      if (!groups[letter]) {
        groups[letter] = [];
      }
      groups[letter].push(contact);
    }

    const sortedLetters = Object.keys(groups).sort((a, b) => {
      if (a === "#") return 1;
      if (b === "#") return -1;
      return a.localeCompare(b, isRtl ? "fa" : "en");
    });

    return sortedLetters.map((letter) => ({
      letter,
      label: letter === "#" ? (isRtl ? "بدون نام" : "Unnamed") : letter,
      contacts: groups[letter].sort((a, b) =>
        getContactDisplayName(a, isRtl).localeCompare(getContactDisplayName(b, isRtl), isRtl ? "fa" : "en")
      ),
    }));
  }, [contacts, isRtl]);

  // Company Grouping built from FULL Customer Database (allCustomers) + any extra companies in contacts
  const companyGroups = useMemo(() => {
    const byKey = new Map<
      string,
      {
        letter: string;
        key: string;
        label: string;
        nameEn?: string;
        logoUrl?: string;
        logoDarkBg: boolean;
        industry: ContactIndustry;
        isCompany: true;
        customerId?: string;
        contacts: CompanyContact[];
      }
    >();
    const idToKey = new Map<string, string>();
    const nameToKey = new Map<string, string>();

    const normalizeKey = (s?: string | null) =>
      (s || "").replace(/[\u200c\s]+/g, " ").replace(/ي/g, "ی").replace(/ك/g, "ک").trim().toLowerCase();

    // 1. Seed ALL companies from crm.customers
    for (const cu of allCustomers) {
      const label = (cu.persian_title_fa || cu.company_name_en || "").trim();
      if (!label || label === "-") continue;
      const key = `cust:${cu.id}`;
      byKey.set(key, {
        letter: key,
        key,
        label,
        nameEn: cu.company_name_en || undefined,
        logoUrl: cu.logo_url || undefined,
        logoDarkBg: Boolean(cu.logo_dark_bg),
        industry: mapCustomerIndustryToContactIndustry(cu.industry, cu.tags, `${label} ${cu.company_name_en || ""}`),
        isCompany: true,
        customerId: cu.id,
        contacts: [],
      });
      idToKey.set(String(cu.id), key);
      if (cu.persian_title_fa) nameToKey.set(normalizeKey(cu.persian_title_fa), key);
      if (cu.company_name_en) nameToKey.set(normalizeKey(cu.company_name_en), key);
    }

    // 2. Attach contacts to matching Customer company OR create entry if missing in customers
    for (const contact of contacts) {
      let targetKey: string | undefined;
      if (contact.companyId && idToKey.has(String(contact.companyId))) {
        targetKey = idToKey.get(String(contact.companyId));
      }
      if (!targetKey && contact.companyNameFa) {
        targetKey = nameToKey.get(normalizeKey(contact.companyNameFa));
      }
      if (!targetKey && contact.companyNameEn) {
        targetKey = nameToKey.get(normalizeKey(contact.companyNameEn));
      }

      if (!targetKey) {
        const comp = (contact.companyNameFa || "").trim();
        const isNone = !comp || comp === "-" || comp.includes("بدون شرکت") || comp.includes("مستقل");
        targetKey = isNone ? "__NONE__" : `extra:${comp}`;
        if (!byKey.has(targetKey)) {
          byKey.set(targetKey, {
            letter: targetKey,
            key: targetKey,
            label: isNone ? (isRtl ? "بدون شرکت (مستقل)" : "Independent") : comp,
            nameEn: isNone ? "Independent" : contact.companyNameEn,
            logoUrl: contact.companyLogoUrl,
            logoDarkBg: Boolean(contact.companyLogoDarkBg),
            industry: contact.industry || inferContactIndustry(contact),
            isCompany: true,
            contacts: [],
          });
        }
      }
      byKey.get(targetKey)!.contacts.push(contact);
    }

    // 3. Apply active smart bilingual filters cleanly for Company list
    const variants = buildSearchVariants(search);
    const hasContactOnlyFilter = selectedDept !== "all" || quickFilter !== "all";
    const list = Array.from(byKey.values()).filter((g) => {
      if (selectedIndustry !== "all" && g.industry !== selectedIndustry) {
        if (g.contacts.length === 0) return false;
      }
      if (selectedCompany !== "all") {
        const normSel = normalizeKey(selectedCompany);
        const matchesName =
          normalizeKey(g.label) === normSel ||
          normalizeKey(g.nameEn) === normSel ||
          g.contacts.length > 0;
        if (!matchesName) return false;
      }
      if (hasContactOnlyFilter && g.contacts.length === 0) {
        return false;
      }
      if (variants.normalized) {
        const indMeta = INDUSTRY_TAGS.find((t) => t.id === g.industry);
        const hay = `${g.label} ${g.nameEn || ""} ${g.industry} ${indMeta?.labelFa || ""} ${indMeta?.labelEn || ""}`;
        if (!smartMatch(hay, variants).matched && g.contacts.length === 0) return false;
      }
      return true;
    });

    // Sort contacts inside each company
    for (const g of list) {
      g.contacts.sort((a, b) =>
        getContactDisplayName(a, isRtl).localeCompare(getContactDisplayName(b, isRtl), isRtl ? "fa" : "en")
      );
    }

    // Sort companies: those with contacts first (highest count -> alphabetical), then 0-contact companies alphabetically, independent last
    list.sort((a, b) => {
      if (a.key === "__NONE__") return 1;
      if (b.key === "__NONE__") return -1;
      if (a.contacts.length > 0 && b.contacts.length === 0) return -1;
      if (a.contacts.length === 0 && b.contacts.length > 0) return 1;
      return a.label.localeCompare(b.label, isRtl ? "fa" : "en");
    });

    return list;
  }, [allCustomers, contacts, search, selectedIndustry, selectedCompany, selectedDept, quickFilter, isRtl]);

  // Ensure a valid company is selected when in company mode
  useEffect(() => {
    if (groupBy !== "company") return;
    if (companyGroups.length === 0) {
      setSelectedCompanyKey(null);
      return;
    }
    const exists = selectedCompanyKey && companyGroups.some((g) => g.key === selectedCompanyKey);
    if (!exists) {
      setSelectedCompanyKey(companyGroups[0].key);
    }
  }, [groupBy, companyGroups, selectedCompanyKey]);

  const selectedCompanyGroup = useMemo(() => {
    if (!selectedCompanyKey) return null;
    return companyGroups.find((g) => g.key === selectedCompanyKey) || null;
  }, [companyGroups, selectedCompanyKey]);

  const handleCopy = (text: string, fieldId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    } else if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      document.body.removeChild(ta);
    }
    setCopiedField(fieldId);
    toast.success(isRtl ? "در حافظه کپی شد." : "Copied to clipboard.");
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const handleSelectContact = (id: string) => {
    setSelectedContactId(id);
    setIsCreatingNew(false);
    setIsEditing(false);
    if (isMobile) {
      setIsMobileModalOpen(true);
    }
  };

  const goToCreateContact = () => {
    router.push("/esp-bank/phonebook?action=new");
  };

  const handleStartCreateNew = () => {
    setIsCreatingNew(true);
    setIsEditing(false);
    setSelectedContactId(null);
    setFormFirstName("");
    setFormLastName("");
    setFormFullNameEn("");
    setFormCompanyName(selectedCompany !== "all" ? selectedCompany : "");
    setFormIndustry(selectedIndustry !== "all" ? selectedIndustry : "petrochemical");
    setFormJobTitle("");
    setFormJobTitleEn("");
    setFormDept("commercial");
    setFormPhone("");
    setFormExtension("");
    setFormMobile("");
    setFormEmail("");
    setFormLocation("");
    setFormNotes("");
    setFormAvatarUrl("");
    setIsMoreFieldsOpen(false);
    if (isMobile) {
      setIsMobileModalOpen(true);
    }
  };

  useEffect(() => {
    if (actionQuery === "new") {
      handleStartCreateNew();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionQuery]);

  const handleStartEdit = (contact: CompanyContact) => {
    setSelectedContactId(contact.id);
    setIsEditing(true);
    setIsCreatingNew(true);
    const cleanedName = stripHonorifics(contact.fullNameFa);
    const isPlaceholder = UNNAMED_PLACEHOLDERS.has(cleanedName.toLowerCase());
    const parts = isPlaceholder ? [] : cleanedName.split(" ");
    setFormFirstName(parts[0] || "");
    setFormLastName(parts.slice(1).join(" ") || "");
    const cleanedEn = stripHonorifics(contact.fullNameEn);
    setFormFullNameEn(UNNAMED_PLACEHOLDERS.has(cleanedEn.toLowerCase()) ? "" : cleanedEn);
    setFormCompanyName(
      contact.companyNameFa === "بدون شرکت (مستقل)" || contact.companyNameFa === "مستقل"
        ? ""
        : contact.companyNameFa
    );
    setFormIndustry(contact.industry || inferContactIndustry(contact) || "other");
    setFormJobTitle(contact.jobTitleFa === "-" ? "" : contact.jobTitleFa);
    setFormJobTitleEn(contact.jobTitleEn === "-" ? "" : contact.jobTitleEn || "");
    setFormDept(contact.department);
    setFormPhone(contact.phoneDirect || "");
    setFormExtension(contact.phoneExtension || "");
    setFormMobile(contact.mobilePhone || "");
    setFormEmail(contact.email || "");
    setFormLocation(contact.locationFa || "");
    setFormNotes(contact.notesFa || "");
    setFormAvatarUrl(contact.avatarUrl || "");
    setIsMoreFieldsOpen(true);
    if (isMobile) {
      setIsMobileModalOpen(true);
    }
  };

  useEffect(() => {
    if (actionQuery === "new") {
      handleStartCreateNew();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionQuery]);

  const handleSaveContact = (e?: React.FormEvent) => {
    e?.preventDefault();
    const fullName = `${formFirstName} ${formLastName}`.trim();
    if (!fullName) {
      toast.error(isRtl ? "لطفاً نام مخاطب را وارد کنید." : "Please enter contact name.");
      return;
    }

    const companyName = formCompanyName.trim() || (isRtl ? "بدون شرکت (مستقل)" : "Independent");

    setIsSaving(true);
    try {
      const deptConf = DEPARTMENT_CONFIG[formDept] || DEPARTMENT_CONFIG.other;
      const currentUserName = user?.fullNameFa || user?.fullName || user?.name || (isRtl ? "کاربر جاری" : "Current User");
      const currentUserId = user?.id || "usr-current";
      const currentUserAvatar = user?.avatar || user?.imageUrl;

      if (isEditing && selectedContactId) {
        contactsService.updateContact(selectedContactId, {
          fullNameFa: fullName,
          fullNameEn: formFullNameEn.trim() || undefined,
          companyNameFa: companyName,
          industry: formIndustry,
          jobTitleFa: formJobTitle.trim() || (isRtl ? "کارشناس" : "Specialist"),
          jobTitleEn: formJobTitleEn.trim() || undefined,
          department: formDept,
          departmentTitleFa: deptConf.labelFa,
          phoneDirect: formPhone.trim() || undefined,
          phoneExtension: formExtension.trim() || undefined,
          mobilePhone: formMobile.trim() || undefined,
          email: formEmail.trim() || undefined,
          locationFa: formLocation.trim() || undefined,
          notesFa: formNotes.trim() || undefined,
          avatarUrl: formAvatarUrl || undefined,
        });
        toast.success(isRtl ? "اطلاعات مخاطب به‌روزرسانی شد." : "Contact updated successfully.");
      } else {
        const input: ContactCreateInput = {
          fullNameFa: fullName,
          fullNameEn: formFullNameEn.trim() || undefined,
          companyNameFa: companyName,
          industry: formIndustry,
          jobTitleFa: formJobTitle.trim() || (isRtl ? "کارشناس" : "Specialist"),
          jobTitleEn: formJobTitleEn.trim() || undefined,
          department: formDept,
          departmentTitleFa: deptConf.labelFa,
          phoneDirect: formPhone.trim() || undefined,
          phoneExtension: formExtension.trim() || undefined,
          mobilePhone: formMobile.trim() || undefined,
          email: formEmail.trim() || undefined,
          locationFa: formLocation.trim() || undefined,
          notesFa: formNotes.trim() || undefined,
          createdByUserId: currentUserId,
          createdByUserName: currentUserName,
          createdByUserAvatar: currentUserAvatar,
        };

        const created = contactsService.addContact(input);
        setSelectedContactId(created.id);
        toast.success(
          isRtl
            ? `مخاطب به نام شما («${currentUserName}») با موفقیت ذخیره و تأیید شد.`
            : `Contact saved and approved under your name («${currentUserName}»).`
        );
      }

      setIsCreatingNew(false);
      setIsEditing(false);
      setIsMobileModalOpen(false);
      refreshContacts();
      if (actionQuery === "new") {
        router.replace("/esp-bank/phonebook");
      }
    } catch {
      toast.error(isRtl ? "خطا در ذخیره مخاطب" : "Failed to save contact");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePromptDelete = (id: string, name: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isAdmin) {
      toast.error(isRtl ? "تنها مدیران سیستم مجاز به حذف مخاطب هستند." : "Only administrators can delete contacts.");
      return;
    }
    setContactToDelete({ id, name });
  };

  const handleConfirmDelete = () => {
    if (!contactToDelete) return;
    contactsService.deleteContact(contactToDelete.id);
    toast.success(isRtl ? "مخاطب با موفقیت حذف شد." : "Contact deleted.");
    if (selectedContactId === contactToDelete.id) {
      setSelectedContactId(null);
    }
    setIsMobileModalOpen(false);
    setContactToDelete(null);
    refreshContacts();
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setFormAvatarUrl(ev.target.result as string);
          toast.success(isRtl ? "تصویر با موفقیت انتخاب شد." : "Avatar photo selected.");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // ── Render Right Panel Content (Form or Selected Contact) ──
  const renderRightPanelContent = () => {
    if (isCreatingNew) {
      return (
        <div className="w-full h-full flex flex-col max-h-[85dvh] lg:max-h-full bg-card rounded-[24px] border border-border/80 shadow-md overflow-hidden animate-in fade-in duration-150">
          {/* Top Bar - pinned */}
          <div className="px-4 py-3 bg-background/95 backdrop-blur-sm border-b border-border/60 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  setIsCreatingNew(false);
                  setIsEditing(false);
                  setIsMobileModalOpen(false);
                  if (contacts.length > 0) {
                    setSelectedContactId(contacts[0].id);
                  }
                  if (actionQuery === "new") {
                    router.replace("/esp-bank/phonebook");
                  }
                }}
                className="text-muted-foreground hover:text-foreground rounded-lg cursor-pointer"
                title={isRtl ? "بازگشت" : "Back"}
              >
                <ChevronLeft className={cn("size-4", isRtl && "rotate-180")} />
              </Button>

              <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                {isEditing
                  ? isRtl
                    ? "ویرایش اطلاعات مخاطب"
                    : "Edit contact"
                  : isRtl
                  ? "ایجاد مخاطب جدید"
                  : "Create new contact"}
              </span>
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={handleSaveContact}
              disabled={isSaving}
              className="text-primary hover:text-primary/80 font-bold text-xs sm:text-sm h-8 px-2 cursor-pointer hover:bg-transparent"
            >
              {isSaving ? (isRtl ? "در حال ذخیره..." : "saving...") : isRtl ? "ذخیره" : "save"}
            </Button>
          </div>

          {/* Scrollable Content Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden my-1 me-1 p-0 space-y-0 scrollbar-thin">
            <form onSubmit={handleSaveContact} className="p-0 pb-4 space-y-0">
              {/* Primary Hero Banner with Avatar */}
              <div className="bg-primary text-primary-foreground p-5 pb-10 flex flex-col items-center justify-center relative shadow-inner">
                <div className="relative group">
                  <div className="size-20 sm:size-22 rounded-full border-3 border-white/80 flex items-center justify-center bg-white/10 text-white shadow-md overflow-hidden">
                    {formAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={formAvatarUrl} alt="Avatar" className="size-full object-cover" />
                    ) : (
                      <User className="size-12 text-white/90" strokeWidth={1.5} />
                    )}
                  </div>

                  {/* Camera upload button */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    onClick={() => fileInputRef.current?.click()}
                    className="size-7 rounded-full bg-white dark:bg-card text-foreground shadow-md absolute bottom-0 end-0 p-0 border border-border/80 hover:bg-muted cursor-pointer hover:scale-105 transition-transform"
                    title={isRtl ? "بارگذاری عکس مخاطب" : "Upload photo"}
                  >
                    <Camera className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>

              {/* Floating Card 1: Company Selector & Industry Tag */}
              <div className="-mt-6 mx-3.5 sm:mx-4 rounded-2xl bg-card border border-border/80 shadow-xs p-3.5 sm:p-4 space-y-3 relative z-10">
                {/* Creator Attribution Notice */}
                {!isEditing && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-300">
                    <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-bold block text-[11px] sm:text-xs">
                        {isRtl ? "ثبت رسمی به نام شما:" : "Registered under your name:"}
                      </span>
                      <span className="text-[10.5px] opacity-90 block mt-0.5 leading-relaxed">
                        {isRtl
                          ? `این مخاطب پس از ذخیره، با نام شما («${user?.fullNameFa || user?.fullName || user?.name || "کاربر جاری"}») به عنوان ثبت‌کننده تأیید و برچسب‌گذاری می‌شود.`
                          : `This contact will be saved, verified, and tagged as created by «${user?.fullNameFa || user?.fullName || user?.name || "Current User"}».`}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Building2 className="size-5" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] sm:text-[11px] text-muted-foreground font-semibold uppercase tracking-wider block">
                        {isRtl ? "شرکت یا مجتمع صنعتی:" : "Company / Complex:"}
                      </span>
                      {formCompanyName && (
                        <button
                          type="button"
                          onClick={() => handleCompanyChange("NONE")}
                          className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                        >
                          {isRtl ? "ثبت بدون شرکت" : "Clear (No Company)"}
                        </button>
                      )}
                    </div>

                    <Combobox
                      options={companyOptions}
                      value={formCompanyName || "NONE"}
                      onChange={handleCompanyChange}
                      placeholder={isRtl ? "انتخاب یا تایپ شرکت جدید..." : "Select or type new company..."}
                      searchPlaceholder={isRtl ? "جستجو یا تایپ شرکت جدید..." : "Search or type new..."}
                      emptyText={isRtl ? "شرکتی یافت نشد. برای ثبت تایپ کنید." : "No company found. Type to create."}
                      creatable={true}
                      allowClear={true}
                      size="sm"
                      className="w-full text-xs sm:text-sm font-semibold rounded-xl bg-background border-border/70 shadow-none focus:border-primary h-9"
                    />
                  </div>
                </div>

                {/* Industry Combobox Selector */}
                <div className="pt-2.5 border-t border-border/40 space-y-1.5">
                  <Label className="text-[10.5px] sm:text-[11px] font-semibold text-muted-foreground block">
                    {isRtl ? "نوع صنعت / دسته‌بندی:" : "Industry Category:"}
                  </Label>
                  <Combobox
                    options={industryFormOptions}
                    value={formIndustry}
                    onChange={(val) => {
                      if (val) setFormIndustry(val as ContactIndustry);
                    }}
                    placeholder={isRtl ? "انتخاب نوع صنعت..." : "Select Industry..."}
                    searchPlaceholder={isRtl ? "جستجوی صنعت..." : "Search industry..."}
                    emptyText={isRtl ? "صنعتی یافت نشد." : "No industry found."}
                    size="sm"
                    className="w-full text-xs sm:text-sm font-medium rounded-xl bg-background border-border/70 shadow-none focus:border-primary h-9"
                  />
                </div>
              </div>

              {/* Floating Card 2: Contact Form Inputs */}
              <div className="mt-3 mx-3.5 sm:mx-4 mb-4 rounded-2xl bg-card border border-border/80 shadow-xs p-3.5 sm:p-4 space-y-4">
                {/* Person Section */}
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <User className="size-5" />
                  </div>
                  <div className="flex-1 space-y-3 min-w-0">
                    {/* Persian Name */}
                    <div className="space-y-1.5">
                      <Label className="text-[10.5px] sm:text-xs font-semibold text-foreground">
                        {isRtl ? "نام و نام خانوادگی به فارسی:" : "Name in Persian:"}
                      </Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          value={formFirstName}
                          onChange={(e) => setFormFirstName(e.target.value)}
                          placeholder={isRtl ? "نام کوچک (فارسی)" : "First name"}
                          className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 focus-visible:border-primary"
                          required
                        />
                        <Input
                          value={formLastName}
                          onChange={(e) => setFormLastName(e.target.value)}
                          placeholder={isRtl ? "نام خانوادگی (فارسی)" : "Last name"}
                          className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 focus-visible:border-primary"
                        />
                      </div>
                    </div>

                    {/* English Name */}
                    <div className="space-y-1.5">
                      <Label className="text-[10.5px] sm:text-xs font-semibold text-foreground">
                        {isRtl ? "نام و نام خانوادگی به انگلیسی (English Full Name):" : "Full Name in English:"}
                      </Label>
                      <Input
                        value={formFullNameEn}
                        onChange={(e) => setFormFullNameEn(e.target.value)}
                        placeholder="e.g. Dr. Reza Alizadeh"
                        dir="ltr"
                        className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 font-sans focus-visible:border-primary"
                      />
                    </div>

                    {/* Job Title */}
                    <div className="space-y-1.5">
                      <Label className="text-[10.5px] sm:text-xs font-semibold text-foreground">
                        {isRtl ? "سمت سازمانی:" : "Job Title:"}
                      </Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          value={formJobTitle}
                          onChange={(e) => setFormJobTitle(e.target.value)}
                          placeholder={isRtl ? "سمت به فارسی" : "Job title (Fa)"}
                          className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 focus-visible:border-primary"
                        />
                        <Input
                          value={formJobTitleEn}
                          onChange={(e) => setFormJobTitleEn(e.target.value)}
                          placeholder={isRtl ? "سمت به انگلیسی" : "Job title (En)"}
                          dir="ltr"
                          className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 font-sans focus-visible:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Phone Section */}
                <div className="flex items-start gap-3 pt-2.5 border-t border-border/40">
                  <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Phone className="size-5" />
                  </div>
                  <div className="flex-1 space-y-2.5 min-w-0">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                          {isRtl ? "تلفن مستقیم:" : "Direct Phone:"}
                        </Label>
                        <Input
                          value={formPhone}
                          onChange={(e) => setFormPhone(e.target.value)}
                          placeholder="021-88880000"
                          dir="ltr"
                          className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 font-mono focus-visible:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                          {isRtl ? "داخلی:" : "Ext:"}
                        </Label>
                        <Input
                          value={formExtension}
                          onChange={(e) => setFormExtension(e.target.value)}
                          placeholder="123"
                          dir="ltr"
                          className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 font-mono focus-visible:border-primary"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                        {isRtl ? "شماره همراه (موبایل):" : "Mobile Phone:"}
                      </Label>
                      <Input
                        value={formMobile}
                        onChange={(e) => setFormMobile(e.target.value)}
                        placeholder="09121234567"
                        dir="ltr"
                        className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 font-mono focus-visible:border-primary"
                      />
                    </div>
                  </div>
                </div>

                {/* Mail & Office Location Section */}
                <div className="flex items-start gap-3 pt-2.5 border-t border-border/40">
                  <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="size-5" />
                  </div>
                  <div className="flex-1 space-y-2.5 min-w-0">
                    <div className="space-y-1">
                      <Label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                        {isRtl ? "پست الکترونیکی:" : "Email Address:"}
                      </Label>
                      <Input
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="name@company.ir"
                        dir="ltr"
                        type="email"
                        className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 font-sans focus-visible:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                        {isRtl ? "موقعیت / دفتر کار:" : "Office / Site Location:"}
                      </Label>
                      <Input
                        value={formLocation}
                        onChange={(e) => setFormLocation(e.target.value)}
                        placeholder={isRtl ? "مثلاً: تهران، دفتر مرکزی" : "e.g. Tehran, Central Office"}
                        className="h-9 text-xs sm:text-sm rounded-xl bg-background border-border/70 focus-visible:border-primary"
                      />
                    </div>
                  </div>
                </div>

                {/* MORE FIELDS Button & Accordion */}
                <div className="pt-2 border-t border-border/40">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsMoreFieldsOpen(!isMoreFieldsOpen)}
                    className="w-full text-primary hover:text-primary/80 font-bold text-xs uppercase tracking-wider hover:bg-muted/40 h-8 gap-1 cursor-pointer rounded-xl"
                  >
                    <span>{isRtl ? "فیلدهای بیشتر و واحد سازمانی" : "MORE FIELDS"}</span>
                    <ChevronDown className={cn("size-3.5 transition-transform", isMoreFieldsOpen && "rotate-180")} />
                  </Button>

                  {isMoreFieldsOpen && (
                    <div className="mt-2.5 p-3 sm:p-3.5 rounded-xl bg-muted/20 border border-border/70 space-y-3 animate-in fade-in duration-150">
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold">{isRtl ? "واحد / دپارتمان سازمانی:" : "Department:"}</Label>
                        <Combobox
                          options={deptFormOptions}
                          value={formDept}
                          onChange={(val) => {
                            if (val) setFormDept(val as ContactDepartment);
                          }}
                          placeholder={isRtl ? "انتخاب واحد سازمانی..." : "Select Department..."}
                          searchPlaceholder={isRtl ? "جستجوی واحد..." : "Search department..."}
                          emptyText={isRtl ? "واحدی یافت نشد." : "No department found."}
                          size="sm"
                          className="w-full h-9 text-xs rounded-xl bg-background border-border/70"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold">{isRtl ? "توضیحات و سوابق همکاری:" : "Notes:"}</Label>
                        <Textarea
                          value={formNotes}
                          onChange={(e) => setFormNotes(e.target.value)}
                          placeholder={isRtl ? "یادداشت‌های مرتبط با پروژه‌ها و پیگیری‌ها..." : "Project notes..."}
                          className="text-xs min-h-[70px] rounded-xl"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </form>
          </div>

          {/* Pinned Bottom Action Bar */}
          <div className="px-4 py-3 bg-background/95 backdrop-blur-sm border-t border-border/60 flex items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsCreatingNew(false);
                setIsEditing(false);
                setIsMobileModalOpen(false);
                if (contacts.length > 0 && !selectedContactId) {
                  setSelectedContactId(contacts[0].id);
                }
                if (actionQuery === "new") {
                  router.replace("/esp-bank/phonebook");
                }
              }}
              className="rounded-xl text-xs cursor-pointer px-4"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveContact}
              disabled={isSaving}
              className="rounded-xl text-xs font-bold cursor-pointer px-5 gap-1.5"
            >
              <Check className="size-3.5" />
              <span>{isSaving ? (isRtl ? "در حال ذخیره..." : "Saving...") : isRtl ? "ذخیره تغییرات" : "Save Changes"}</span>
            </Button>
          </div>
        </div>
      );
    }

    if (groupBy === "company" && selectedCompanyGroup) {
      const compTheme = getAvatarTheme(selectedCompanyGroup.key, false);
      const indMeta = INDUSTRY_TAGS.find((t) => t.id === selectedCompanyGroup.industry);
      const isIndependent = selectedCompanyGroup.key === "__NONE__";

      return (
        <SpotlightCard
          intensity="medium"
          radius={320}
          spotlightRgb={compTheme.spotlightRgb}
          className="w-full h-full max-h-[85dvh] lg:max-h-full bg-card rounded-[24px] border border-border/80 shadow-md overflow-hidden relative animate-in fade-in duration-150"
        >
          <div className="w-full h-full min-h-0 flex flex-col relative">
            {/* GPU-composited Sticky Header (zero lag, zero re-render on scroll) */}
            <div className="absolute top-0 inset-x-0 z-30 h-[52px] px-4 pe-11 lg:pe-4 flex items-center justify-between gap-2 rounded-t-[24px] pointer-events-none">
              <motion.div
                style={{ opacity: headerBgOpacity }}
                className="absolute inset-0 bg-background/95 backdrop-blur-md border-b border-border/60 rounded-t-[24px]"
              />
              <motion.div
                style={{ opacity: headerContentOpacity, y: headerContentY }}
                className="relative z-10 flex items-center gap-2 min-w-0"
              >
                <div
                  className={cn(
                    "size-7 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden p-0.5",
                    selectedCompanyGroup.logoUrl
                      ? selectedCompanyGroup.logoDarkBg
                        ? "bg-slate-900 border-slate-700"
                        : "bg-white border-border/70"
                      : "bg-primary/10 border-primary/20 text-primary"
                  )}
                >
                  {selectedCompanyGroup.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedCompanyGroup.logoUrl}
                      alt={selectedCompanyGroup.label}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <Building2 className="size-3.5" />
                  )}
                </div>
                <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                  {selectedCompanyGroup.label}
                </span>
              </motion.div>

              <div className="relative z-10 flex items-center gap-1 shrink-0 pointer-events-auto">
                {!isIndependent && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    asChild
                    className="rounded-lg cursor-pointer bg-black/15 hover:bg-black/25 text-white backdrop-blur-xs"
                    title={isRtl ? "مشاهده پرونده شرکت" : "View Company"}
                  >
                    <Link href={`/esp-bank/customer?search=${encodeURIComponent(selectedCompanyGroup.label)}`}>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            {/* Scrollable Body (native scrollbar hidden; gradient hero bleeds 100% edge-to-edge) */}
            <div
              ref={previewScrollRef}
              className={cn("flex-1 min-h-0 pb-4 p-0 space-y-0 rounded-[inherit]", HIDDEN_NATIVE_SCROLLBAR_CLASS)}
            >
              {/* Company Hero Banner */}
              <div className={cn("bg-gradient-to-br text-white pt-10 pb-11 px-6 flex flex-col items-center justify-center relative shadow-inner text-center overflow-hidden", compTheme.heroBg)}>
                <div className="pointer-events-none absolute -top-12 -end-12 size-44 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-14 -start-10 size-40 rounded-full bg-black/10 blur-2xl" />

                <motion.div
                  style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
                  className="relative z-10 flex flex-col items-center will-change-transform"
                >
                  <div
                    className={cn(
                      "size-20 sm:size-24 rounded-2xl border-2 border-white/60 ring-4 ring-white/20 flex items-center justify-center shadow-lg overflow-hidden p-2.5",
                      selectedCompanyGroup.logoUrl
                        ? selectedCompanyGroup.logoDarkBg
                          ? "bg-slate-900"
                          : "bg-white"
                        : "bg-white/15 backdrop-blur-xs text-white"
                    )}
                  >
                    {selectedCompanyGroup.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedCompanyGroup.logoUrl}
                        alt={selectedCompanyGroup.label}
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <Building2 className="size-10 text-white/95" />
                    )}
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-white mt-3.5 leading-snug drop-shadow-xs">
                    {selectedCompanyGroup.label}
                  </h3>
                  {selectedCompanyGroup.nameEn && selectedCompanyGroup.nameEn !== selectedCompanyGroup.label && (
                    <p dir="ltr" className="text-xs font-semibold text-white/85 font-sans mt-0.5">
                      {selectedCompanyGroup.nameEn}
                    </p>
                  )}

                  <div className="flex items-center justify-center flex-wrap gap-1.5 mt-3">
                    {indMeta && (
                      <Badge className="bg-white/20 text-white border border-white/30 text-[10.5px] rounded-full backdrop-blur-xs">
                        {isRtl ? indMeta.labelFa : indMeta.labelEn}
                      </Badge>
                    )}
                    <Badge className="bg-black/20 text-white border border-white/25 text-[10.5px] rounded-full tabular-nums backdrop-blur-xs">
                      {isRtl
                        ? `${formatLocaleNumber(selectedCompanyGroup.contacts.length, true)} مخاطب`
                        : `${formatLocaleNumber(selectedCompanyGroup.contacts.length, false)} Contacts`}
                    </Badge>
                    {!isIndependent && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        asChild
                        className="h-6 px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[10.5px] font-semibold gap-1 backdrop-blur-xs"
                      >
                        <Link href={`/esp-bank/customer?search=${encodeURIComponent(selectedCompanyGroup.label)}`}>
                          <ArrowUpRight className="size-3" />
                          <span>{isRtl ? "پرونده شرکت" : "Company Profile"}</span>
                        </Link>
                      </Button>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Company Contacts List */}
              <div className="-mt-6 mx-3.5 sm:mx-4 space-y-2.5 relative z-10">
                {selectedCompanyGroup.contacts.length === 0 ? (
                  <div className="rounded-2xl bg-card border border-dashed border-border/90 shadow-xs p-6 text-center space-y-3">
                    <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                      <UserPlus className="size-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs sm:text-sm font-bold text-foreground">
                        {isRtl ? "هنوز مخاطبی برای این شرکت ثبت نشده است" : "No Contacts Registered Yet"}
                      </h4>
                      <p className="text-[11px] text-muted-foreground max-w-[260px] mx-auto">
                        {isRtl
                          ? "می‌توانید اولین مخاطب این شرکت را همین‌جا اضافه کنید."
                          : "You can add the first contact for this company right here."}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setFormFirstName("");
                        setFormLastName("");
                        setFormFullNameEn("");
                        setFormCompanyName(isIndependent ? "" : selectedCompanyGroup.label);
                        setFormIndustry(selectedCompanyGroup.industry);
                        setFormJobTitle("");
                        setFormJobTitleEn("");
                        setFormDept("commercial");
                        setFormPhone("");
                        setFormExtension("");
                        setFormMobile("");
                        setFormEmail("");
                        setFormLocation("");
                        setFormNotes("");
                        setFormAvatarUrl("");
                        setIsEditing(false);
                        setIsCreatingNew(true);
                        setSelectedContactId(null);
                      }}
                      className="rounded-xl text-xs gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="size-3.5" />
                      <span>{isRtl ? "افزودن مخاطب برای این شرکت" : "Add Contact for This Company"}</span>
                    </Button>
                  </div>
                ) : selectedCompanyGroup.contacts.map((member) => {
                  const mUnnamed = isUnnamedContact(member);
                  const mName = mUnnamed
                    ? getContactDisplayName(member, isRtl)
                    : stripHonorifics(member.fullNameFa) || getContactDisplayName(member, isRtl);
                  const mEn = stripHonorifics(member.fullNameEn);
                  const mShowEn = !mUnnamed && mEn && !UNNAMED_PLACEHOLDERS.has(mEn.toLowerCase()) && mEn !== mName;
                  const mInitial = getContactAvatarInitial(member, isRtl);
                  const mPalette = mUnnamed
                    ? "from-amber-500/15 to-amber-600/25 text-amber-700 dark:text-amber-300 border-amber-500/35"
                    : getAvatarPalette(member.id);
                  const mDept = DEPARTMENT_CONFIG[member.department] || DEPARTMENT_CONFIG.other;

                  return (
                    <div
                      key={member.id}
                      className="rounded-2xl bg-card border border-border/80 shadow-xs p-3 space-y-2.5 hover:border-primary/35 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className={cn("size-10 rounded-full bg-gradient-to-br border flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden", mPalette)}>
                            {member.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={member.avatarUrl} alt={mName} className="size-full object-cover" />
                            ) : mInitial ? (
                              mInitial
                            ) : (
                              <User className="size-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div dir="rtl" className="flex items-center gap-1.5 min-w-0">
                              <h4 className={cn("text-xs sm:text-sm font-bold truncate", mUnnamed ? "text-amber-700 dark:text-amber-300" : "text-foreground")}>
                                {mName}
                              </h4>
                              {mUnnamed && (
                                <Badge variant="outline" className="text-[9.5px] py-0 px-1.5 border-amber-500/35 text-amber-700 dark:text-amber-400 bg-amber-500/10 rounded-md shrink-0">
                                  {isRtl ? "بدون نام" : "No Name"}
                                </Badge>
                              )}
                            </div>
                            <p dir="rtl" className="text-[10.5px] text-muted-foreground truncate text-right">
                              {member.jobTitleFa && member.jobTitleFa !== "-" ? member.jobTitleFa : (isRtl ? "سمت ثبت نشده" : "No Title")}
                            </p>
                            {mShowEn && (
                              <p dir="ltr" className="text-[10.5px] text-muted-foreground/85 font-sans font-medium truncate text-left">
                                {mEn}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <Badge variant="outline" className={cn("text-[9.5px] py-0 px-1.5 rounded-md hidden sm:inline-flex border", mDept.color)}>
                            {isRtl ? mDept.labelFa : mDept.labelEn}
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleStartEdit(member)}
                            className="size-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 cursor-pointer"
                            title={isRtl ? "ویرایش مخاطب" : "Edit Contact"}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          {isAdmin && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handlePromptDelete(member.id, mName)}
                              className="size-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                              title={isRtl ? "حذف مخاطب" : "Delete Contact"}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Contact Channels Row */}
                      {(member.phoneDirect || member.mobilePhone || member.email) && (
                        <div className="pt-2 border-t border-border/50 flex flex-wrap items-center gap-1.5">
                          {member.phoneDirect && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              asChild
                              className="h-6.5 px-2 rounded-lg text-[10.5px] font-mono gap-1"
                            >
                              <a href={`tel:${member.phoneDirect}`} dir="ltr">
                                <Phone className="size-3 text-primary" />
                                <span>{member.phoneDirect}{member.phoneExtension ? ` (${member.phoneExtension})` : ""}</span>
                              </a>
                            </Button>
                          )}
                          {member.mobilePhone && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              asChild
                              className="h-6.5 px-2 rounded-lg text-[10.5px] font-mono gap-1 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <a
                                href={`https://wa.me/${member.mobilePhone.replace(/[^0-9]/g, "").replace(/^0/, "98")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                dir="ltr"
                              >
                                <MessageCircle className="size-3 text-emerald-600" />
                                <span>{member.mobilePhone}</span>
                              </a>
                            </Button>
                          )}
                          {member.email && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={(e) => handleCopy(member.email || "", `cm-${member.id}`, e)}
                              className="h-6.5 px-2 rounded-lg text-[10.5px] font-sans gap-1 cursor-pointer max-w-full"
                              title={isRtl ? "کپی ایمیل" : "Copy Email"}
                            >
                              {copiedField === `cm-${member.id}` ? (
                                <Check className="size-3 text-emerald-500 shrink-0" />
                              ) : (
                                <Mail className="size-3 text-primary shrink-0" />
                              )}
                              <span dir="ltr" className="truncate">{member.email}</span>
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <FloatingOverlayScrollbar scrollRef={previewScrollRef} />
          </div>
        </SpotlightCard>
      );
    }

    if (selectedContact) {
      const deptConf = DEPARTMENT_CONFIG[selectedContact.department] || DEPARTMENT_CONFIG.other;
      const DeptIcon = deptConf.icon;
      const unnamed = isUnnamedContact(selectedContact);
      const displayName = getContactDisplayName(selectedContact, isRtl);
      const avatarInitial = getContactAvatarInitial(selectedContact, isRtl);
      const avatarTheme = getAvatarTheme(selectedContact.id, unnamed);

      return (
        <SpotlightCard
          intensity="medium"
          radius={320}
          spotlightRgb={avatarTheme.spotlightRgb}
          className="w-full h-full max-h-[85dvh] lg:max-h-full bg-card rounded-[24px] border border-border/80 shadow-md overflow-hidden relative animate-in fade-in duration-150"
        >
          <div className="w-full h-full min-h-0 flex flex-col relative">
          {/* GPU-composited Sticky Top Bar (zero lag, zero re-render on scroll) */}
          <div className="absolute top-0 inset-x-0 z-30 h-[50px] px-4 pe-11 lg:pe-4 flex items-center justify-between gap-2 rounded-t-[24px] pointer-events-none">
            <motion.div
              style={{ opacity: headerBgOpacity }}
              className="absolute inset-0 bg-background/95 backdrop-blur-md border-b border-border/60 rounded-t-[24px]"
            />
            <motion.div
              style={{ opacity: headerContentOpacity, y: headerContentY }}
              className="relative z-10 flex items-center gap-2 min-w-0"
            >
              <div className={cn("size-7 rounded-full border flex items-center justify-center shrink-0 overflow-hidden text-xs font-bold", avatarTheme.miniAvatar)}>
                {selectedContact.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selectedContact.avatarUrl} alt={displayName} className="size-full object-cover" />
                ) : avatarInitial ? (
                  avatarInitial
                ) : (
                  <User className="size-3.5" />
                )}
              </div>
              <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                {displayName}
              </span>
            </motion.div>

            <div className="relative z-10 flex items-center gap-1 shrink-0 pointer-events-auto">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => handleStartEdit(selectedContact)}
                className="rounded-lg cursor-pointer bg-black/15 hover:bg-black/25 text-white backdrop-blur-xs"
                title={isRtl ? "ویرایش اطلاعات مخاطب" : "Edit Contact"}
              >
                <Pencil className="size-3.5" />
              </Button>
              {isAdmin && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => handlePromptDelete(selectedContact.id, displayName)}
                  className="rounded-lg cursor-pointer bg-black/15 hover:bg-destructive text-white backdrop-blur-xs"
                  title={isRtl ? "حذف مخاطب (مخصوص ادمین)" : "Delete contact (Admin only)"}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          {/* Scrollable Content Body (native scrollbar hidden; gradient hero bleeds 100% edge-to-edge) */}
          <div
            ref={previewScrollRef}
            className={cn("flex-1 min-h-0 pb-3 p-0 space-y-0 rounded-[inherit]", HIDDEN_NATIVE_SCROLLBAR_CLASS)}
          >
            {/* Primary Hero Banner with Color-Matched Gradient & Large Avatar */}
            <div className={cn("bg-gradient-to-br text-white pt-11 pb-11 px-6 flex flex-col items-center justify-center relative shadow-inner text-center overflow-hidden", avatarTheme.heroBg)}>
              {/* Subtle ambient light orbs */}
              <div className="pointer-events-none absolute -top-12 -end-12 size-44 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-14 -start-10 size-40 rounded-full bg-black/10 blur-2xl" />

              <motion.div
                style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
                className="relative z-10 flex flex-col items-center will-change-transform"
              >
                <div className={cn("size-20 sm:size-24 rounded-full border-3 ring-4 ring-white/20 flex items-center justify-center shadow-lg overflow-hidden backdrop-blur-xs", avatarTheme.avatarRing)}>
                  {selectedContact.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selectedContact.avatarUrl} alt={displayName} className="size-full object-cover" />
                  ) : avatarInitial ? (
                    <div className="text-3xl sm:text-4xl font-bold font-sans drop-shadow-xs">
                      {avatarInitial}
                    </div>
                  ) : (
                    <User className="size-10 text-white/95" />
                  )}
                </div>

                <h3 className="text-lg sm:text-xl font-bold text-white mt-3.5 leading-snug drop-shadow-xs">
                  {unnamed
                    ? displayName
                    : stripHonorifics(selectedContact.fullNameFa) || displayName}
                </h3>
                {!unnamed && (() => {
                  const cleanFa = stripHonorifics(selectedContact.fullNameFa);
                  const cleanEn = stripHonorifics(selectedContact.fullNameEn);
                  const showEn = cleanEn && !UNNAMED_PLACEHOLDERS.has(cleanEn.toLowerCase()) && cleanEn !== cleanFa;
                  return showEn ? (
                    <p className="text-xs sm:text-sm font-semibold text-white/90 font-sans tracking-wide mt-0.5" dir="ltr">
                      {cleanEn}
                    </p>
                  ) : null;
                })()}
                {unnamed && (
                  <Badge className="mt-1.5 bg-white/20 text-white border border-white/35 text-[11px] gap-1 rounded-full backdrop-blur-xs">
                    <WarningCircle className="size-3" />
                    <span>{isRtl ? "نام ثبت نشده • نیازمند تکمیل" : "Missing Name • Needs Update"}</span>
                  </Badge>
                )}
                <p className="text-xs sm:text-sm text-white/85 font-medium mt-1">
                  {selectedContact.jobTitleFa && selectedContact.jobTitleFa !== "-" ? selectedContact.jobTitleFa : (isRtl ? "سمت ثبت نشده" : "No Job Title")}
                  {selectedContact.jobTitleEn && selectedContact.jobTitleEn !== "-" ? ` • ${selectedContact.jobTitleEn}` : ""}
                </p>

                {/* Quick Action Pills */}
                <div className="flex items-center justify-center flex-wrap gap-1.5 mt-3.5">
                  {(selectedContact.mobilePhone || selectedContact.phoneDirect) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      asChild
                      className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-semibold gap-1.5 backdrop-blur-xs"
                    >
                      <a href={`tel:${selectedContact.mobilePhone || selectedContact.phoneDirect}`}>
                        <Phone className="size-3" />
                        <span>{isRtl ? "تماس" : "Call"}</span>
                      </a>
                    </Button>
                  )}
                  {selectedContact.mobilePhone && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      asChild
                      className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-semibold gap-1.5 backdrop-blur-xs"
                    >
                      <a
                        href={`https://wa.me/${selectedContact.mobilePhone.replace(/[^0-9]/g, "").replace(/^0/, "98")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-3" />
                        <span>{isRtl ? "واتس‌اپ" : "WhatsApp"}</span>
                      </a>
                    </Button>
                  )}
                  {selectedContact.email && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      asChild
                      className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-semibold gap-1.5 backdrop-blur-xs"
                    >
                      <a href={`mailto:${selectedContact.email}`}>
                        <Mail className="size-3" />
                        <span>{isRtl ? "ایمیل" : "Email"}</span>
                      </a>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => handleStartEdit(selectedContact)}
                    className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-semibold gap-1.5 backdrop-blur-xs cursor-pointer"
                  >
                    <Pencil className="size-3" />
                    <span>{isRtl ? "ویرایش" : "Edit"}</span>
                  </Button>
                </div>
              </motion.div>
            </div>

            {/* Floating Card 1: Company Profile with Link & Industry Tag */}
            <div className="-mt-6 mx-3.5 sm:mx-4 rounded-2xl bg-card border border-border/80 shadow-xs p-3.5 sm:p-4 space-y-3 relative z-10">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "size-16 sm:size-18 rounded-2xl border flex items-center justify-center shrink-0 overflow-hidden p-2 shadow-xs",
                      selectedContact.companyLogoUrl
                        ? selectedContact.companyLogoDarkBg
                          ? "bg-slate-900 border-slate-700"
                          : "bg-white border-border/70"
                        : "bg-primary/10 border-primary/15 text-primary"
                    )}
                  >
                    {selectedContact.companyLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedContact.companyLogoUrl}
                        alt={selectedContact.companyNameFa || "Company Logo"}
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <Building2 className="size-7" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-[11px] text-muted-foreground font-semibold uppercase tracking-wider block">
                      {isRtl ? "شرکت و مجتمع تابعه:" : "Company / Complex"}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-foreground truncate block">
                      {selectedContact.companyNameFa || (isRtl ? "بدون شرکت (مستقل)" : "Independent")}
                    </span>
                    {selectedContact.companyNameEn && selectedContact.companyNameEn !== selectedContact.companyNameFa && (
                      <span className="text-[11px] text-muted-foreground font-sans truncate block">
                        {selectedContact.companyNameEn}
                      </span>
                    )}
                  </div>
                </div>

                {selectedContact.companyNameFa &&
                  !selectedContact.companyNameFa.includes("بدون شرکت") &&
                  !selectedContact.companyNameFa.includes("مستقل") && (
                    <Link
                      href={`/esp-bank/customer?search=${encodeURIComponent(selectedContact.companyNameFa)}`}
                      className="p-1.5 rounded-xl text-muted-foreground hover:text-primary hover:bg-muted/50 transition-colors shrink-0"
                      title={isRtl ? "مشاهده پرونده شرکت در بخش کارفرمایان" : "View Company"}
                    >
                      <ArrowUpRight className="size-4" />
                    </Link>
                  )}
              </div>

              {/* Industry Tag & Department Badges */}
              <div className="pt-2.5 border-t border-border/40 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] sm:text-[11px] text-muted-foreground font-medium">{isRtl ? "صنعت:" : "Industry:"}</span>
                  <Badge variant="outline" className="text-xs py-0.5 px-3 rounded-full border-primary/30 text-primary font-semibold">
                    {INDUSTRY_TAGS.find((t) => t.id === (selectedContact.industry || inferContactIndustry(selectedContact)))?.labelFa || (isRtl ? "سایر" : "Other")}
                  </Badge>
                </div>

                <Badge variant="secondary" className="text-xs py-0.5 px-3 rounded-full font-medium gap-1.5">
                  <DeptIcon className="size-3 text-primary" />
                  <span>{isRtl ? deptConf.labelFa : deptConf.labelEn}</span>
                </Badge>
              </div>

              {/* Creator Attribution Tag */}
              {selectedContact.createdByUserName && (
                <div className="pt-2.5 border-t border-border/40 flex items-center justify-between text-xs">
                  <span className="text-[10.5px] text-muted-foreground font-medium flex items-center gap-1.5">
                    <UserCheck className="size-3.5 text-emerald-500" />
                    <span>{isRtl ? "ثبت و تأییدکننده اطلاعات:" : "Added & Verified by:"}</span>
                  </span>
                  <Badge variant="secondary" className="text-xs py-0.5 px-2.5 font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 gap-1 rounded-full">
                    <Check className="size-3 text-emerald-600" />
                    <span>{selectedContact.createdByUserName}</span>
                  </Badge>
                </div>
              )}
            </div>

            {/* Floating Card 2: Contact Information Details */}
            {unnamed && (
              <div className="mt-3 mx-3.5 sm:mx-4 rounded-2xl bg-amber-50 dark:bg-amber-950/75 backdrop-blur-md border border-amber-500/35 shadow-xs p-3 flex items-center justify-between gap-2.5 relative z-10">
                <div className="flex items-start gap-2 min-w-0">
                  <WarningCircle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] sm:text-xs text-amber-950 dark:text-amber-100 leading-relaxed font-medium">
                    {isRtl
                      ? "این مخاطب بدون نام ثبت شده است. لطفاً نام و مشخصات آن را تکمیل کنید."
                      : "This contact has no name. Please edit to complete the record."}
                  </p>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => handleStartEdit(selectedContact)}
                  className="shrink-0 h-7 px-2.5 rounded-lg border-amber-500/45 bg-white dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900 gap-1 cursor-pointer text-[11px] font-semibold"
                >
                  <Pencil className="size-3" />
                  <span>{isRtl ? "ویرایش" : "Edit"}</span>
                </Button>
              </div>
            )}

            <div className="mt-3 mx-3.5 sm:mx-4 mb-4 rounded-2xl bg-card border border-border/80 shadow-xs p-3.5 sm:p-4 space-y-3.5">
              {/* Direct Phone */}
              {selectedContact.phoneDirect && (
                <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-muted/20 border border-border/50 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Phone className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-[11px] text-muted-foreground font-medium block">{isRtl ? "تلفن مستقیم" : "Direct Phone"}</span>
                      <a
                        href={`tel:${selectedContact.phoneDirect}`}
                        dir="ltr"
                        className="text-xs sm:text-sm font-semibold text-foreground hover:text-primary font-mono truncate block"
                      >
                        {selectedContact.phoneDirect}
                        {selectedContact.phoneExtension ? ` (${selectedContact.phoneExtension})` : ""}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={(e) => handleCopy(selectedContact.phoneDirect || "", "p-dir", e)}
                      className="size-7 text-muted-foreground hover:text-foreground rounded-lg"
                      title={isRtl ? "کپی شماره" : "Copy"}
                    >
                      {copiedField === "p-dir" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      asChild
                      className="h-7 px-2 text-xs gap-1 border-border/60 hover:bg-primary/10 hover:text-primary rounded-lg"
                    >
                      <a href={`tel:${selectedContact.phoneDirect}`}>
                        <Phone className="size-3" />
                        <span>{isRtl ? "تماس" : "Call"}</span>
                      </a>
                    </Button>
                  </div>
                </div>
              )}

              {/* Mobile Phone */}
              {selectedContact.mobilePhone && (
                <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-muted/20 border border-border/50 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <MessageCircle className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-[11px] text-muted-foreground font-medium block">{isRtl ? "شماره همراه (موبایل)" : "Mobile"}</span>
                      <a
                        href={`tel:${selectedContact.mobilePhone}`}
                        dir="ltr"
                        className="text-xs sm:text-sm font-semibold text-foreground hover:text-primary font-mono truncate block"
                      >
                        {selectedContact.mobilePhone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={(e) => handleCopy(selectedContact.mobilePhone || "", "p-mob", e)}
                      className="size-7 text-muted-foreground hover:text-foreground rounded-lg"
                      title={isRtl ? "کپی شماره" : "Copy"}
                    >
                      {copiedField === "p-mob" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      asChild
                      className="h-7 px-2 text-xs gap-1 border-border/60 hover:bg-emerald-500/10 hover:text-emerald-600 rounded-lg"
                    >
                      <a
                        href={`https://wa.me/${selectedContact.mobilePhone.replace(/[^0-9]/g, "").replace(/^0/, "98")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-3" />
                        <span>{isRtl ? "واتس‌اپ" : "WhatsApp"}</span>
                      </a>
                    </Button>
                  </div>
                </div>
              )}

              {/* Email */}
              {selectedContact.email && (
                <div className="flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-muted/20 border border-border/50 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Mail className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-[11px] text-muted-foreground font-medium block">{isRtl ? "ایمیل سازمانی" : "Email"}</span>
                      <a
                        href={`mailto:${selectedContact.email}`}
                        dir="ltr"
                        className="text-xs sm:text-sm font-semibold text-foreground hover:text-primary truncate block font-sans"
                      >
                        {selectedContact.email}
                      </a>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={(e) => handleCopy(selectedContact.email || "", "p-mail", e)}
                    className="size-7 text-muted-foreground hover:text-foreground shrink-0 rounded-lg"
                    title={isRtl ? "کپی ایمیل" : "Copy"}
                  >
                    {copiedField === "p-mail" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                  </Button>
                </div>
              )}

              {/* Department & Location */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div className="p-2.5 rounded-xl bg-muted/15 border border-border/40">
                  <span className="text-[10px] sm:text-[11px] text-muted-foreground block font-medium">{isRtl ? "دپارتمان:" : "Department:"}</span>
                  <Badge variant="outline" className={cn("text-xs mt-1 gap-1 border py-0.5 px-2 rounded-lg", deptConf.color)}>
                    <DeptIcon className="size-3" />
                    <span className="truncate">{isRtl ? deptConf.labelFa : deptConf.labelEn}</span>
                  </Badge>
                </div>

                <div className="p-2.5 rounded-xl bg-muted/15 border border-border/40">
                  <span className="text-[10px] sm:text-[11px] text-muted-foreground block font-medium">{isRtl ? "موقعیت:" : "Location:"}</span>
                  <span className="text-xs sm:text-sm font-medium text-foreground truncate block mt-1">
                    {selectedContact.locationFa || (isRtl ? "دفتر مرکزی" : "Headquarters")}
                  </span>
                </div>
              </div>

              {/* Notes */}
              {selectedContact.notesFa && (
                <div className="p-3 rounded-xl bg-muted/15 border border-border/40 space-y-1.5">
                  <span className="text-[10px] sm:text-[11px] text-muted-foreground font-semibold block">{isRtl ? "یادداشت‌ها و سوابق:" : "Notes:"}</span>
                  <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {selectedContact.notesFa}
                  </p>
                </div>
              )}
            </div>
          </div>
          <FloatingOverlayScrollbar scrollRef={previewScrollRef} />
          </div>
        </SpotlightCard>
      );
    }

    return (
      <SpotlightCard
        intensity="subtle"
        radius={260}
        className="w-full h-80 rounded-[24px] border border-dashed border-border bg-card flex flex-col items-center justify-center p-6 text-center text-muted-foreground gap-3 animate-in fade-in duration-150"
      >
        <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
          <UserPlus className="size-7" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-foreground">
            {isRtl ? "مخاطبی انتخاب نشده است" : "No Contact Selected"}
          </h4>
          <p className="text-xs text-muted-foreground max-w-[240px]">
            {isRtl ? "برای مشاهده جزئیات، یک مخاطب را از لیست سمت راست انتخاب کنید." : "Select a contact from the list to view details."}
          </p>
        </div>
      </SpotlightCard>
    );
  };

  // ── Render Collapsible Filter Sidebar ──
  const renderFilterSidebar = () => {
    const quickFilterItems: {
      id: ContactQuickFilter;
      labelFa: string;
      labelEn: string;
      icon: React.ComponentType<{ className?: string }>;
      count: number;
      accent?: "amber" | "default";
    }[] = [
      { id: "all", labelFa: "همه مخاطبین", labelEn: "All Contacts", icon: User, count: quickCounts.all },
      { id: "has_mobile", labelFa: "دارای شماره همراه", labelEn: "Has Mobile", icon: DeviceMobile, count: quickCounts.has_mobile },
      { id: "has_phone", labelFa: "دارای تلفن ثابت", labelEn: "Has Phone", icon: Phone, count: quickCounts.has_phone },
      { id: "has_email", labelFa: "دارای ایمیل", labelEn: "Has Email", icon: Mail, count: quickCounts.has_email },
      { id: "key_contacts", labelFa: "مخاطبین کلیدی", labelEn: "Key Contacts", icon: Star, count: quickCounts.key_contacts },
      {
        id: "unnamed",
        labelFa: "بدون نام (نیازمند تکمیل)",
        labelEn: "Unnamed / Incomplete",
        icon: WarningCircle,
        count: quickCounts.unnamed,
        accent: "amber",
      },
      {
        id: "missing_contact",
        labelFa: "بدون راه تماس",
        labelEn: "Missing Phone & Email",
        icon: WarningCircle,
        count: quickCounts.missing_contact,
      },
    ];

    return (
      <aside className="w-full lg:w-[285px] xl:w-[315px] 2xl:w-[335px] shrink-0 lg:h-full flex flex-col bg-card rounded-2xl border border-border/80 shadow-sm overflow-hidden animate-in fade-in duration-150">
        {/* Sidebar Header */}
        <div className="px-3.5 py-3 border-b border-border/60 flex items-center justify-between gap-2 shrink-0 bg-muted/20">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Funnel className="size-3.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-foreground truncate">
                {isRtl ? "فیلترهای دفترچه تلفن" : "Phonebook Filters"}
              </h3>
              <p className="text-[10.5px] text-muted-foreground tabular-nums">
                {isRtl
                  ? `${formatLocaleNumber(contacts.length, true)} نتیجه`
                  : `${formatLocaleNumber(contacts.length, false)} results`}
              </p>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleResetFilters}
              className="h-6.5 px-2 text-[10.5px] text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg gap-1 cursor-pointer shrink-0"
              title={isRtl ? "پاک‌سازی همه فیلترها" : "Reset All Filters"}
            >
              <ArrowCounterClockwise className="size-3" />
              <span>{isRtl ? "پاک‌سازی" : "Reset"}</span>
            </Button>
          )}
        </div>

        {/* Scrollable Filter Sections */}
        <div className={cn("flex-1 min-h-0 my-1.5 me-1 ps-3 pe-2 py-2 space-y-4", OVERLAY_SCROLLBAR_CLASS)}>
          {/* 0. Display / Grouping Mode (Name vs Company) */}
          <div className="space-y-1.5">
            <div className="px-1.5">
              <span className="text-[10.5px] font-bold text-muted-foreground uppercase tracking-wider">
                {isRtl ? "نحوه نمایش لیست" : "Group By"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-muted/50 border border-border/60">
              <button
                type="button"
                onClick={() => setGroupBy("name")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  groupBy === "name"
                    ? "bg-card text-primary shadow-xs border border-border/70"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                )}
              >
                <User className="size-3.5 shrink-0" />
                <span className="truncate">{isRtl ? "بر اساس نام" : "Name"}</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupBy("company")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  groupBy === "company"
                    ? "bg-card text-primary shadow-xs border border-border/70"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                )}
              >
                <Building2 className="size-3.5 shrink-0" />
                <span className="truncate">{isRtl ? "بر اساس شرکت" : "Company"}</span>
              </button>
            </div>
          </div>

          {/* 1. Industry Filter List */}
          <div className="space-y-1.5 pt-3 border-t border-border/50">
            <div className="px-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-muted-foreground uppercase tracking-wider">
                {isRtl ? "حوزه صنعت" : "Industry"}
              </span>
              {selectedIndustry !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedIndustry("all")}
                  className="text-[10px] text-primary hover:underline cursor-pointer"
                >
                  {isRtl ? "همه" : "All"}
                </button>
              )}
            </div>
            <div className="space-y-1">
              {INDUSTRY_FILTERS.map((ind) => {
                const isSelected = selectedIndustry === ind.id;
                const Icon = ind.icon;
                const count = industryCounts[ind.id] || 0;
                return (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => setSelectedIndustry(ind.id)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer text-start border",
                      isSelected
                        ? "bg-primary/10 text-primary border-primary/25 font-bold"
                        : "bg-transparent border-transparent text-foreground/85 hover:bg-muted/60 hover:text-foreground font-medium"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className={cn("size-3.5 shrink-0", isSelected ? "text-primary" : "text-muted-foreground")} />
                      <span className="truncate">{isRtl ? ind.labelFa : ind.labelEn}</span>
                    </span>
                    <span
                      className={cn(
                        "text-[10.5px] tabular-nums px-1.5 py-0.5 rounded-full shrink-0",
                        isSelected
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {formatLocaleNumber(count, isRtl)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Department Combobox */}
          <div className="space-y-1.5 pt-3 border-t border-border/50">
            <div className="px-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-muted-foreground uppercase tracking-wider">
                {isRtl ? "واحد سازمانی" : "Department"}
              </span>
              {selectedDept !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedDept("all")}
                  className="text-[10px] text-primary hover:underline cursor-pointer"
                >
                  {isRtl ? "همه" : "All"}
                </button>
              )}
            </div>
            <Combobox
              options={deptFilterOptions}
              value={selectedDept}
              onChange={(val) => setSelectedDept(val || "all")}
              placeholder={isRtl ? "انتخاب واحد سازمانی..." : "Select Department..."}
              searchPlaceholder={isRtl ? "جستجوی واحد..." : "Search department..."}
              emptyText={isRtl ? "واحدی یافت نشد." : "No department found."}
              size="sm"
              className="w-full h-8.5 text-xs rounded-xl"
            />
          </div>

          {/* 3. Company Combobox */}
          <div className="space-y-1.5 pt-3 border-t border-border/50">
            <div className="px-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-muted-foreground uppercase tracking-wider">
                {isRtl ? "شرکت / مجتمع" : "Company"}
              </span>
              {selectedCompany !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedCompany("all")}
                  className="text-[10px] text-primary hover:underline cursor-pointer"
                >
                  {isRtl ? "همه" : "All"}
                </button>
              )}
            </div>
            <Combobox
              options={companyFilterOptions}
              value={selectedCompany}
              onChange={(val) => setSelectedCompany(val || "all")}
              placeholder={isRtl ? "انتخاب شرکت..." : "Select Company..."}
              searchPlaceholder={isRtl ? "جستجوی شرکت..." : "Search company..."}
              emptyText={isRtl ? "شرکتی یافت نشد." : "No company found."}
              size="sm"
              className="w-full h-8.5 text-xs rounded-xl"
            />
          </div>

          {/* 4. Data Quality & Quick Filters */}
          <div className="space-y-1.5 pt-3 border-t border-border/50">
            <div className="px-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-muted-foreground uppercase tracking-wider">
                {isRtl ? "وضعیت و تکمیل اطلاعات" : "Data Completeness"}
              </span>
              {quickFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setQuickFilter("all")}
                  className="text-[10px] text-primary hover:underline cursor-pointer"
                >
                  {isRtl ? "همه" : "All"}
                </button>
              )}
            </div>
            <div className="space-y-1">
              {quickFilterItems.map((item) => {
                const isSelected = quickFilter === item.id;
                const Icon = item.icon;
                const isAmber = item.accent === "amber" && item.count > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQuickFilter(item.id)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer text-start border",
                      isSelected
                        ? isAmber
                          ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35 font-bold"
                          : "bg-primary/10 text-primary border-primary/25 font-bold"
                        : isAmber
                        ? "bg-amber-500/5 border-amber-500/20 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 font-medium"
                        : "bg-transparent border-transparent text-foreground/85 hover:bg-muted/60 hover:text-foreground font-medium"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={cn(
                          "size-3.5 shrink-0",
                          isAmber
                            ? "text-amber-600 dark:text-amber-400"
                            : isSelected
                            ? "text-primary"
                            : "text-muted-foreground"
                        )}
                      />
                      <span className="truncate">{isRtl ? item.labelFa : item.labelEn}</span>
                    </span>
                    <span
                      className={cn(
                        "text-[10.5px] tabular-nums px-1.5 py-0.5 rounded-full shrink-0",
                        isSelected
                          ? isAmber
                            ? "bg-amber-600 text-white font-semibold"
                            : "bg-primary text-primary-foreground font-semibold"
                          : isAmber
                          ? "bg-amber-500/20 text-amber-800 dark:text-amber-200 font-semibold"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {formatLocaleNumber(item.count, isRtl)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Reset Button */}
        {(activeFilterCount > 0 || search) && (
          <div className="p-2.5 border-t border-border/60 bg-muted/10 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="w-full h-8 rounded-xl text-xs gap-1.5 cursor-pointer"
            >
              <ArrowCounterClockwise className="size-3.5" />
              <span>{isRtl ? "پاک‌سازی همه فیلترها" : "Clear All Filters"}</span>
            </Button>
          </div>
        )}
      </aside>
    );
  };

  return (
    <div className="w-full max-w-full p-1">
      {/* ── Main Three-Column Layout: Filter Sidebar | Contact List | Detail Preview ── */}
      <div className="flex flex-col lg:flex-row items-stretch gap-4 w-full min-w-0 lg:h-[calc(100dvh-var(--header-height,64px)-var(--footer-height,48px)-4rem)] lg:min-h-0">
        {/* ── FILTER SIDEBAR (Collapsible) ── */}
        {isFilterSidebarOpen && renderFilterSidebar()}

        {/* ── MIDDLE COLUMN: Contact List ── */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-3 lg:h-full lg:min-h-0">
          {/* 1. Clean Top Search Bar + Filter Sidebar Toggle */}
          <div className="flex items-center gap-2 p-1.5 ps-3 pe-2 rounded-2xl bg-white dark:bg-card border border-border/80 shadow-xs shrink-0">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? "جستجوی مخاطبین (نام، شرکت، سمت، تلفن، ایمیل)..." : "Search contacts..."}
              className="flex-1 bg-transparent border-0 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-0 shadow-none h-8 px-1"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setSearch("")}
                className="size-7 text-muted-foreground hover:text-foreground rounded-full cursor-pointer"
                title={isRtl ? "پاک کردن جستجو" : "Clear Search"}
              >
                <X className="size-3.5" />
              </Button>
            )}

            <div className="h-5 w-px bg-border/70 shrink-0" />

            <Button
              type="button"
              variant={isFilterSidebarOpen ? "secondary" : "outline"}
              size="xs"
              onClick={() => setIsFilterSidebarOpen((prev) => !prev)}
              className="h-8 px-2.5 rounded-xl text-xs gap-1.5 cursor-pointer shrink-0 font-semibold"
              title={isRtl ? "نمایش یا مخفی‌سازی فیلترها" : "Toggle Filters"}
            >
              <SidebarSimple className="size-3.5" />
              <span className="hidden sm:inline">{isRtl ? "فیلترها" : "Filters"}</span>
              {activeFilterCount > 0 && (
                <span className="size-4.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {formatLocaleNumber(activeFilterCount, isRtl)}
                </span>
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="size-8 text-muted-foreground hover:text-foreground rounded-xl cursor-pointer shrink-0"
                  title={isRtl ? "عملیات بیشتر" : "More Actions"}
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
                <DropdownMenuItem
                  onClick={goToCreateContact}
                  className="text-xs cursor-pointer gap-2 font-medium"
                >
                  <UserPlus className="size-3.5 text-primary" />
                  <span>{isRtl ? "ایجاد مخاطب جدید" : "Create New Contact"}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setIsFilterSidebarOpen(true);
                    setQuickFilter("unnamed");
                  }}
                  className="text-xs cursor-pointer gap-2"
                >
                  <WarningCircle className="size-3.5 text-amber-600" />
                  <span>{isRtl ? "نمایش مخاطبین بدون نام" : "Show Unnamed Contacts"}</span>
                  {quickCounts.unnamed > 0 && (
                    <Badge variant="outline" className="ms-auto text-[10px] py-0 px-1.5 border-amber-500/30 text-amber-700 dark:text-amber-400">
                      {formatLocaleNumber(quickCounts.unnamed, isRtl)}
                    </Badge>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleResetFilters}
                  className="text-xs cursor-pointer text-muted-foreground gap-2"
                >
                  <ArrowCounterClockwise className="size-3.5" />
                  <span>{isRtl ? "پاک‌سازی همه فیلترها" : "Clear All Filters"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Smart Search Keyboard Hint Pill */}
          {(() => {
            const v = buildSearchVariants(search);
            if (!v.keyboardHint || v.keyboardHint === v.normalized) return null;
            return (
              <div className="flex items-center gap-1.5 px-3 text-[11px] text-muted-foreground -mt-1">
                <span>{isRtl ? "جستجوی هوشمند دوزبانه (اصلاح کیبورد):" : "Smart keyboard match:"}</span>
                <button
                  type="button"
                  onClick={() => setSearch(v.keyboardHint || "")}
                  className="px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-semibold hover:bg-amber-500/20 cursor-pointer"
                >
                  {v.keyboardHint}
                </button>
              </div>
            );
          })()}

          {/* 2. Boxed Alphabetical Contact List with Fade Masks & Spring Scroll Indicator */}
          {contacts.length === 0 ? (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-10 text-center rounded-2xl border border-dashed border-border bg-card space-y-3 shadow-xs">
              <User className="size-10 mx-auto text-muted-foreground/40" />
              <h3 className="text-xs sm:text-sm font-bold text-foreground">
                {isRtl ? "مخاطبی با این فیلترها یافت نشد" : "No Contacts Found"}
              </h3>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                {isRtl
                  ? "فیلترها را تغییر دهید یا از دکمه‌های زیر برای پاک‌سازی فیلتر یا ایجاد مخاطب جدید استفاده کنید."
                  : "Try adjusting your filters, clearing them, or creating a new contact."}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {activeFilterCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="rounded-xl text-xs gap-1.5 cursor-pointer"
                  >
                    <ArrowCounterClockwise className="size-3.5" />
                    <span>{isRtl ? "پاک‌سازی فیلترها" : "Reset Filters"}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={goToCreateContact}
                  className="rounded-xl text-xs gap-1.5 cursor-pointer"
                >
                  <UserPlus className="size-3.5" />
                  <span>{isRtl ? "ایجاد مخاطب جدید" : "Create New Contact"}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col bg-card rounded-2xl border border-border/80 shadow-sm overflow-hidden relative">
              {/* Spring-driven scroll progress accent bar */}
              <motion.div
                style={{ scaleX: smoothListProgress, transformOrigin: isRtl ? "right" : "left" }}
                className="h-[2.5px] w-full bg-gradient-to-r from-primary/60 via-primary to-sky-400 shrink-0 z-20"
              />
              {/* Soft top & bottom fade masks so items never abruptly cut off */}
              <div className="pointer-events-none absolute top-[2.5px] inset-x-0 h-5 bg-gradient-to-b from-card to-transparent z-10" />
              <div className="pointer-events-none absolute bottom-0 inset-x-0 h-6 bg-gradient-to-t from-card to-transparent z-10" />

              <div
                ref={listScrollRef}
                className={cn("space-y-2.5 flex-1 min-h-0 px-3.5 py-4 my-1 me-1", OVERLAY_SCROLLBAR_CLASS)}
              >
              {groupBy === "company" ? (
                <div className="space-y-2">
                  {companyGroups.map((cg) => {
                    const isSelected = selectedCompanyKey === cg.key && !isCreatingNew;
                    const indMeta = INDUSTRY_TAGS.find((t) => t.id === cg.industry);
                    return (
                      <div
                        key={cg.key}
                        onClick={() => {
                          setSelectedCompanyKey(cg.key);
                          setIsCreatingNew(false);
                          setIsEditing(false);
                          if (isMobile) setIsMobileModalOpen(true);
                        }}
                        className={cn(
                          "flex items-center gap-3 p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer bg-card group",
                          isSelected
                            ? "border-primary ring-2 ring-primary/25 bg-primary/5 shadow-xs"
                            : "border-border/60 hover:border-border hover:bg-muted/20"
                        )}
                      >
                        <div
                          className={cn(
                            "size-11 sm:size-12 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden p-1.5",
                            cg.logoUrl
                              ? cg.logoDarkBg
                                ? "bg-slate-900 border-slate-700"
                                : "bg-white border-border/70"
                              : "bg-primary/10 border-primary/15 text-primary"
                          )}
                        >
                          {cg.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cg.logoUrl}
                              alt={cg.label}
                              loading="lazy"
                              className="max-w-full max-h-full object-contain"
                            />
                          ) : (
                            <Building2 className="size-5" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div dir="rtl" className="flex items-center justify-between gap-2 min-w-0">
                            <h4
                              className={cn(
                                "text-xs sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate",
                                !/[\u0600-\u06FF]/.test(cg.label) && "text-muted-foreground/70 font-medium text-[11px]"
                              )}
                            >
                              {/[\u0600-\u06FF]/.test(cg.label)
                                ? highlightText(cg.label, search)
                                : isRtl
                                ? "نام فارسی ثبت نشده"
                                : "No Persian Name"}
                            </h4>
                            <span className="text-[10.5px] tabular-nums px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold shrink-0">
                              {isRtl
                                ? `${formatLocaleNumber(cg.contacts.length, true)} مخاطب`
                                : `${formatLocaleNumber(cg.contacts.length, false)}`}
                            </span>
                          </div>
                          {indMeta && (
                            <p dir="rtl" className="text-[10.5px] text-muted-foreground truncate text-right">
                              {isRtl ? indMeta.labelFa : indMeta.labelEn}
                            </p>
                          )}
                          {(cg.nameEn || !/[\u0600-\u06FF]/.test(cg.label)) && (
                            <p dir="ltr" className="text-[10.5px] text-foreground/80 font-sans font-medium truncate text-left">
                              {highlightText(cg.nameEn || cg.label, search)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
              alphabeticalGroups.map((group) => (
                <div
                  key={group.letter}
                  className="flex items-start gap-2.5 sm:gap-3"
                >
                  {/* Side Alphabet Letter */}
                  <div className={cn("pt-2 text-start shrink-0", group.letter === "#" ? "w-14" : "w-5 sm:w-6")}>
                    {group.letter === "#" ? (
                      <Badge variant="outline" className="text-[10px] py-0.5 px-1.5 border-amber-500/35 text-amber-700 dark:text-amber-400 bg-amber-500/5 font-bold whitespace-nowrap">
                        {group.label}
                      </Badge>
                    ) : (
                      <span className="text-sm font-bold text-muted-foreground/75 font-sans sticky top-2">
                        {group.label}
                      </span>
                    )}
                  </div>

                  {/* Contacts under this group */}
                  <div className="flex-1 space-y-1.5 min-w-0">
                    {group.contacts.map((c) => {
                      const unnamed = isUnnamedContact(c);
                      const displayName = getContactDisplayName(c, isRtl);
                      const avatarInitial = getContactAvatarInitial(c, isRtl);
                      const palette = unnamed
                        ? "from-amber-500/15 to-amber-600/25 text-amber-700 dark:text-amber-300 border-amber-500/35"
                        : getAvatarPalette(c.id);
                      const isSelected = selectedContactId === c.id && !isCreatingNew;

                      return (
                        <div
                          key={c.id}
                          onClick={() => handleSelectContact(c.id)}
                          className={cn(
                            "flex items-center justify-between gap-2.5 p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer bg-card group",
                            isSelected
                              ? "border-primary ring-2 ring-primary/25 bg-primary/5 shadow-xs"
                              : unnamed
                              ? "border-amber-500/25 hover:border-amber-500/50 hover:bg-amber-500/5"
                              : "border-border/60 hover:border-border hover:bg-muted/20"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {/* Circular Avatar */}
                            <div
                              className={cn(
                                "size-9 sm:size-10 rounded-full bg-gradient-to-br flex items-center justify-center font-bold text-xs sm:text-sm border shrink-0 shadow-2xs overflow-hidden",
                                palette
                              )}
                            >
                              {c.avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={c.avatarUrl} alt={displayName} className="size-full rounded-full object-cover" />
                              ) : avatarInitial ? (
                                avatarInitial
                              ) : (
                                <User className="size-4" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              {/* Line 1: Persian Name (right) + Unnamed Badge */}
                              <div dir="rtl" className="flex items-center justify-start gap-1.5 min-w-0">
                                <h4
                                  className={cn(
                                    "text-xs sm:text-sm font-bold transition-colors truncate",
                                    unnamed
                                      ? "text-amber-800 dark:text-amber-300"
                                      : "text-foreground group-hover:text-primary"
                                  )}
                                >
                                  {highlightText(
                                    unnamed
                                      ? displayName
                                      : stripHonorifics(c.fullNameFa) || displayName,
                                    search
                                  )}
                                </h4>
                                {unnamed && (
                                  <Badge
                                    variant="outline"
                                    className="text-[9.5px] py-0 px-1.5 gap-1 border-amber-500/35 text-amber-700 dark:text-amber-400 bg-amber-500/10 font-medium rounded-md shrink-0"
                                  >
                                    <WarningCircle className="size-2.5" />
                                    <span>{isRtl ? "نیازمند تکمیل نام" : "Needs Name"}</span>
                                  </Badge>
                                )}
                              </div>
                              {/* Line 2: Persian Company & Job Title (right) */}
                              <div dir="rtl" className="flex items-center justify-start gap-1.5 min-w-0">
                                <p className="text-[10.5px] text-muted-foreground truncate text-right">
                                  {highlightText(c.companyNameFa, search)}{" "}
                                  {c.jobTitleFa && c.jobTitleFa !== "-" ? (
                                    <>
                                      • {highlightText(c.jobTitleFa, search)}
                                    </>
                                  ) : (
                                    ""
                                  )}
                                </p>
                                {c.createdByUserName && (
                                  <Badge
                                    variant="outline"
                                    className="text-[9.5px] py-0 px-1.5 gap-1 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-medium rounded-md bg-emerald-500/5 shrink-0"
                                  >
                                    <UserCheck className="size-2.5" />
                                    <span>{isRtl ? `ثبت: ${c.createdByUserName}` : `By: ${c.createdByUserName}`}</span>
                                  </Badge>
                                )}
                              </div>
                              {/* Line 3: English Name (left) */}
                              {!unnamed && (() => {
                                const cleanFa = stripHonorifics(c.fullNameFa);
                                const cleanEn = stripHonorifics(c.fullNameEn);
                                const showEn = cleanEn && !UNNAMED_PLACEHOLDERS.has(cleanEn.toLowerCase()) && cleanEn !== cleanFa;
                                return showEn ? (
                                  <p
                                    dir="ltr"
                                    className="text-[10.5px] text-muted-foreground/85 font-sans font-medium truncate text-left"
                                  >
                                    {highlightText(cleanEn, search)}
                                  </p>
                                ) : null;
                              })()}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
              )}
              </div>
            </div>
          )}

        </div>

        {/* ── RIGHT COLUMN (Desktop): Contact Detail Preview Card (Fixed Height, No Page Scroll) ── */}
        <div className="hidden lg:block w-[370px] xl:w-[420px] 2xl:w-[460px] shrink-0 lg:h-full lg:min-h-0 max-w-full z-20">
          {renderRightPanelContent()}
        </div>
      </div>

      {/* ── Mobile Modal Dialog (ONLY rendered and mounted on small screens < 1024px) ── */}
      {isMobile && (
        <Dialog open={isMobileModalOpen} onOpenChange={setIsMobileModalOpen}>
          <DialogContent className="p-0 max-w-[480px] w-[95vw] max-h-[90vh] rounded-[24px] overflow-hidden flex flex-col border border-border/80">
            <DialogHeader className="sr-only">
              <DialogTitle>
                {isCreatingNew ? (isRtl ? "ثبت مخاطب جدید" : "Create new contact") : selectedContact?.fullNameFa || "Contact"}
              </DialogTitle>
            </DialogHeader>
            {renderRightPanelContent()}
          </DialogContent>
        </Dialog>
      )}

      {/* ── Admin Delete Confirmation Dialog ── */}
      <Dialog open={Boolean(contactToDelete)} onOpenChange={(open) => !open && setContactToDelete(null)}>
        <DialogContent className="max-w-md rounded-2xl p-5 border border-border/80 shadow-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <div className="size-8 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <Trash2 className="size-4" />
              </div>
              <span>{isRtl ? "تأیید حذف مخاطب" : "Confirm Contact Deletion"}</span>
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mt-2">
            {isRtl
              ? `آیا از حذف مخاطب «${contactToDelete?.name}» از دفترچه تلفن اطمینان دارید؟ این عملیات قابل بازگشت نیست.`
              : `Are you sure you want to delete "${contactToDelete?.name}" from the phonebook? This action cannot be undone.`}
          </p>
          <div className="flex items-center justify-end gap-2.5 mt-5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setContactToDelete(null)}
              className="rounded-xl text-xs cursor-pointer"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              className="rounded-xl text-xs gap-1.5 cursor-pointer shadow-xs"
            >
              <Trash2 className="size-3.5" />
              <span>{isRtl ? "حذف مخاطب" : "Delete"}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

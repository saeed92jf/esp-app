// src/modules/customers/services/contacts.service.ts

import { INITIAL_COMPANY_CONTACTS } from "../data/contacts.data";
import { normalizeTitle } from "../utils/petro-unifier";
import { buildSearchVariants, smartMatch } from "../utils/smart-search";
import { getAuthToken, getCookie, setAuthToken } from "@/lib/auth/token-storage";
import type { CompanyContact, ContactCreateInput, ContactDepartment, ContactIndustry } from "../types/contacts.types";

const CONTACTS_STORAGE_KEY = "esp_petro_company_contacts_v2";

export function inferContactIndustry(c: CompanyContact): ContactIndustry {
  if (c.industry) return c.industry;
  const name = (c.companyNameFa || "").toLowerCase();
  if (
    name.includes("پتروشیمی") ||
    name.includes("پلیمر") ||
    name.includes("pgpic") ||
    name.includes("تاپیکو") ||
    name.includes("آریاساسول")
  ) {
    return "petrochemical";
  }
  if (
    name.includes("فولاد") ||
    name.includes("ذوب") ||
    name.includes("مس") ||
    name.includes("آلیاژ") ||
    name.includes("نورد")
  ) {
    return "steel";
  }
  if (
    name.includes("پالایشگاه نفت") ||
    name.includes("پالایش نفت") ||
    name.includes("نفت") ||
    name.includes("ستاره خلیج فارس")
  ) {
    return "refinery";
  }
  if (
    name.includes("گاز") ||
    name.includes("بیدبلند") ||
    name.includes("انرژی") ||
    name.includes("پارس جنوبی") ||
    name.includes("spgc")
  ) {
    return "gas";
  }
  if (
    name.includes("لایسنسور") ||
    name.includes("تکنولوژی") ||
    name.includes("topsoe") ||
    name.includes("uhde") ||
    name.includes("basf") ||
    name.includes("lurgi") ||
    name.includes("kbr") ||
    name.includes("linde")
  ) {
    return "licensor";
  }
  return "other";
}

function inferDepartmentFromTitle(title: string): {
  department: ContactDepartment;
  departmentTitleFa: string;
} {
  const t = (title || "").toLowerCase();
  if (t.includes("مدیرعامل") || t.includes("مدیر عامل") || t.includes("رئیس هیئت") || t.includes("ceo") || t.includes("director")) {
    return { department: "management", departmentTitleFa: "مدیریت ارشد" };
  }
  if (t.includes("بازرگانی") || t.includes("فروش") || t.includes("قرارداد") || t.includes("commercial") || t.includes("sales")) {
    return { department: "commercial", departmentTitleFa: "بازرگانی و قراردادها" };
  }
  if (t.includes("خرید") || t.includes("تدارکات") || t.includes("کالا") || t.includes("procurement") || t.includes("purchas")) {
    return { department: "procurement", departmentTitleFa: "تدارکات و خرید کالا" };
  }
  if (t.includes("تعمیرات") || t.includes("نگهداری") || t.includes("اورهال") || t.includes("maintenance")) {
    return { department: "maintenance", departmentTitleFa: "تعمیرات و اورهال" };
  }
  if (t.includes("بهره برداری") || t.includes("بهره‌برداری") || t.includes("تولید") || t.includes("operations") || t.includes("plant")) {
    return { department: "operations", departmentTitleFa: "بهره‌برداری و تولید" };
  }
  if (t.includes("مهندسی") || t.includes("طراحی") || t.includes("engineering")) {
    return { department: "engineering", departmentTitleFa: "مهندسی و توسعه" };
  }
  if (t.includes("فنی") || t.includes("بازرسی") || t.includes("technical") || t.includes("inspection")) {
    return { department: "technical", departmentTitleFa: "فنی و مهندسی" };
  }
  return { department: "other", departmentTitleFa: "سایر واحدها" };
}

class ContactsService {
  private contacts: CompanyContact[] = [];
  private isLoaded = false;
  private isBackendSynced = false;
  private syncPromise: Promise<CompanyContact[]> | null = null;

  private load(): void {
    if (this.isLoaded) return;
    if (typeof window === "undefined") {
      this.contacts = [...INITIAL_COMPANY_CONTACTS];
      this.isLoaded = true;
      return;
    }

    try {
      // Purge legacy mock contacts storage
      localStorage.removeItem("esp_petro_company_contacts_v1");

      const stored = localStorage.getItem(CONTACTS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.contacts = parsed;
          this.isLoaded = true;
          return;
        }
      }
    } catch (err) {
      console.error("Failed to load contacts from localStorage:", err);
    }

    this.contacts = [...INITIAL_COMPANY_CONTACTS];
    this.save();
    this.isLoaded = true;
  }

  private save(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(this.contacts));
    } catch (err) {
      console.error("Failed to save contacts to localStorage:", err);
    }
  }

  public getContacts(filters?: {
    search?: string;
    company?: string;
    department?: string;
    industry?: string;
  }): CompanyContact[] {
    this.load();
    let list = [...this.contacts];

    if (filters?.industry && filters.industry !== "all") {
      list = list.filter((c) => inferContactIndustry(c) === filters.industry);
    }

    if (filters?.company && filters.company !== "all") {
      const targetNorm = normalizeTitle(filters.company);
      list = list.filter((c) => {
        const cNorm = normalizeTitle(c.companyNameFa);
        return (
          cNorm === targetNorm ||
          cNorm.includes(targetNorm) ||
          targetNorm.includes(cNorm)
        );
      });
    }

    if (filters?.department && filters.department !== "all") {
      list = list.filter((c) => c.department === filters.department);
    }

    if (filters?.search && filters.search.trim()) {
      const variants = buildSearchVariants(filters.search);
      list = list.filter((c) => {
        const haystack = [
          c.fullNameFa,
          c.fullNameEn,
          c.companyNameFa,
          c.companyNameEn,
          c.jobTitleFa,
          c.jobTitleEn,
          c.departmentTitleFa,
          c.department,
          c.phoneDirect,
          c.phoneExtension,
          c.mobilePhone,
          c.email,
          c.locationFa,
          c.notesFa,
        ]
          .filter(Boolean)
          .join(" ");
        return smartMatch(haystack, variants).matched;
      });
    }

    return list;
  }

  public getContactsForCompany(companyNameOrId: string): CompanyContact[] {
    if (!companyNameOrId) return [];
    this.load();
    const targetNorm = normalizeTitle(companyNameOrId);
    return this.contacts.filter((c) => {
      if (c.companyId === companyNameOrId) return true;
      const cNorm = normalizeTitle(c.companyNameFa);
      return (
        cNorm === targetNorm ||
        cNorm.includes(targetNorm) ||
        targetNorm.includes(cNorm)
      );
    });
  }

  public addContact(input: ContactCreateInput): CompanyContact {
    this.load();
    const newContact: CompanyContact = {
      id: `cnt-custom-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ...input,
      createdAt: new Date().toISOString(),
    };

    this.contacts.unshift(newContact);
    this.save();
    return newContact;
  }

  public deleteContact(id: string): boolean {
    this.load();
    const beforeLen = this.contacts.length;
    this.contacts = this.contacts.filter((c) => c.id !== id);
    if (this.contacts.length !== beforeLen) {
      this.save();
      return true;
    }
    return false;
  }

  public toggleKeyContact(id: string): boolean {
    this.load();
    const contact = this.contacts.find((c) => c.id === id);
    if (contact) {
      contact.isKeyContact = !contact.isKeyContact;
      this.save();
      return contact.isKeyContact;
    }
    return false;
  }

  public updateContact(id: string, updates: Partial<CompanyContact>): CompanyContact | null {
    this.load();
    const index = this.contacts.findIndex((c) => c.id === id);
    if (index !== -1) {
      this.contacts[index] = {
        ...this.contacts[index],
        ...updates,
      };
      this.save();
      return this.contacts[index];
    }
    return null;
  }

  public getCompaniesWithContacts(): { nameFa: string; count: number }[] {
    this.load();
    const map = new Map<string, number>();
    for (const c of this.contacts) {
      const name = c.companyNameFa;
      map.set(name, (map.get(name) || 0) + 1);
    }
    return Array.from(map.entries()).map(([nameFa, count]) => ({
      nameFa,
      count,
    }));
  }

  public async syncFromBackend(force = false): Promise<CompanyContact[]> {
    if (typeof window === "undefined") return this.contacts;
    if (this.isBackendSynced && !force) return this.contacts;
    if (this.syncPromise && !force) return this.syncPromise;

    this.syncPromise = (async () => {
      try {
        this.load();
        const fetchContacts = async (tok: string | null) =>
          fetch("/api/directory/contacts?limit=5000", {
            headers: {
              Accept: "application/json",
              ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
            },
            cache: "no-store",
          });

        let token = getAuthToken();
        let res = await fetchContacts(token);

        if (res.status === 401) {
          const refreshToken =
            localStorage.getItem("esp-refresh-token") || getCookie("esp-refresh-token");
          if (refreshToken) {
            const refRes = await fetch("/api/real/auth/refresh", {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ refresh_token: refreshToken }),
            });
            if (refRes.ok) {
              const refData = await refRes.json();
              if (refData?.access_token) {
                setAuthToken(refData.access_token, refData.refresh_token);
                token = refData.access_token;
                res = await fetchContacts(token);
              }
            }
          }
        }

        if (!res.ok) return this.contacts;
        const json = await res.json();
        const rows = Array.isArray(json?.items) ? json.items : [];
        if (rows.length === 0) return this.contacts;

        const mapped: CompanyContact[] = rows.map((r: Record<string, unknown>) => {
          const fullNameFa = String(r.full_name || `${r.first_name || ""} ${r.last_name || ""}`).trim();
          const fullNameEn = r.full_name_en ? String(r.full_name_en).trim() : undefined;
          const compFa = String(r.company_name_fa || r.company_name_en || "-").trim();
          const compEn = r.company_name_en ? String(r.company_name_en).trim() : undefined;
          const jobTitle = String(r.job_title || "").trim();
          const jobTitleEn = r.job_title_en ? String(r.job_title_en).trim() : undefined;
          const dept = inferDepartmentFromTitle(jobTitle);
          const phone = r.phone ? String(r.phone).trim() : undefined;
          const ext = r.extension ? String(r.extension).trim() : undefined;
          const mobile = r.mobile ? String(r.mobile).trim() : undefined;
          const email = r.email ? String(r.email).trim() : undefined;
          const notes = r.notes ? String(r.notes).trim() : undefined;
          const companyLogoUrl = r.company_logo_url ? String(r.company_logo_url).trim() : undefined;
          const companyLogoDarkBg = Boolean(r.company_logo_dark_bg);

          const item: CompanyContact = {
            id: String(r.id),
            fullNameFa: fullNameFa || "",
            fullNameEn,
            companyId: r.customer_id ? String(r.customer_id) : undefined,
            companyNameFa: compFa,
            companyNameEn: compEn,
            companyLogoUrl,
            companyLogoDarkBg,
            department: dept.department,
            departmentTitleFa: dept.departmentTitleFa,
            jobTitleFa: jobTitle || "-",
            jobTitleEn: jobTitleEn || undefined,
            phoneDirect: phone,
            phoneExtension: ext,
            mobilePhone: mobile,
            email,
            notesFa: notes,
          };
          item.industry = inferContactIndustry(item);
          return item;
        });

        const backendIds = new Set(mapped.map((m) => m.id));
        const customLocal = this.contacts.filter(
          (c) => !backendIds.has(c.id) && String(c.id).startsWith("cnt_")
        );
        this.contacts = [...mapped, ...customLocal];
        this.isBackendSynced = true;
        this.isLoaded = true;
        return this.contacts;
      } catch (err) {
        console.error("Failed to sync contacts from backend:", err);
        return this.contacts;
      } finally {
        this.syncPromise = null;
      }
    })();

    return this.syncPromise;
  }

  public clearAll(): void {
    this.contacts = [];
    this.save();
  }
}

export const contactsService = new ContactsService();


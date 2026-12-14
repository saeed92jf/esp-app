// src/core/search/search-registry.ts
// ─────────────────────────────────────────────────────────────────────────────
// Centralized Extensible Search Registry for ESP CORE Modules

import type { SearchCategory } from "@/modules/search/types/search.types";
import type { SearchRegistryEntry } from "./search-types";

const DEFAULT_REGISTRY: SearchRegistryEntry[] = [
  {
    id: "modules",
    entityType: "modules",
    displayNameEn: "Modules & Tools",
    displayNameFa: "ماژول‌ها و ابزارها",
    searchableFields: ["title", "titleEn", "keywords", "snippet"],
    fieldPriorities: { title: 10, titleEn: 10, keywords: 7, snippet: 4 },
    routePrefix: "/",
    iconName: "squares-four",
    availableFilters: ["category", "module"],
    enabled: true,
  },
  {
    id: "projects",
    entityType: "projects",
    displayNameEn: "Projects",
    displayNameFa: "پروژه‌ها",
    searchableFields: ["title", "code", "client", "snippet"],
    fieldPriorities: { code: 12, title: 10, client: 7, snippet: 4 },
    routePrefix: "/projects",
    iconName: "kanban",
    requiredModuleKey: "projects",
    availableFilters: ["status", "client", "created"],
    enabled: true,
  },
  {
    id: "tasks",
    entityType: "tasks",
    displayNameEn: "Tasks",
    displayNameFa: "وظایف",
    searchableFields: ["title", "assignee", "status", "snippet"],
    fieldPriorities: { title: 10, assignee: 7, status: 5, snippet: 4 },
    routePrefix: "/tasks",
    iconName: "list-checks",
    requiredModuleKey: "tasks",
    availableFilters: ["status", "assignee", "priority"],
    enabled: true,
  },
  {
    id: "customers",
    entityType: "customers",
    displayNameEn: "Customers & Partners",
    displayNameFa: "مشتریان و کارفرمایان",
    searchableFields: ["title", "titleEn", "industry", "city", "snippet"],
    fieldPriorities: { title: 10, titleEn: 10, industry: 6, city: 5, snippet: 3 },
    routePrefix: "/esp-bank/customer",
    iconName: "buildings",
    availableFilters: ["category", "industry"],
    enabled: true,
  },
  {
    id: "assets",
    entityType: "assets",
    displayNameEn: "Assets & Equipment",
    displayNameFa: "تجهیزات و دارایی‌ها",
    searchableFields: ["title", "code", "serial", "snippet"],
    fieldPriorities: { code: 12, serial: 11, title: 10, snippet: 4 },
    routePrefix: "/assets",
    iconName: "factory",
    requiredModuleKey: "assets",
    availableFilters: ["department", "status"],
    enabled: true,
  },
  {
    id: "warehouse",
    entityType: "warehouse",
    displayNameEn: "Warehouse & Inventory",
    displayNameFa: "انبار و موجودی",
    searchableFields: ["title", "sku", "grade", "snippet"],
    fieldPriorities: { sku: 12, title: 10, grade: 7, snippet: 4 },
    routePrefix: "/warehouse",
    iconName: "package",
    requiredModuleKey: "warehouse",
    availableFilters: ["category", "status"],
    enabled: true,
  },
  {
    id: "coding",
    entityType: "coding",
    displayNameEn: "ESP Coding & Materials",
    displayNameFa: "کدینگ و متریال",
    searchableFields: ["code", "title", "grade", "snippet"],
    fieldPriorities: { code: 12, title: 10, grade: 7, snippet: 4 },
    routePrefix: "/engineering/esp-coding",
    iconName: "barcode",
    availableFilters: ["type", "grade"],
    enabled: true,
  },
  {
    id: "personnel",
    entityType: "personnel",
    displayNameEn: "Employees & Directory",
    displayNameFa: "پرسنل و دفترچه تلفن",
    searchableFields: ["title", "department", "extension", "email", "snippet"],
    fieldPriorities: { title: 10, extension: 11, department: 7, email: 8, snippet: 3 },
    routePrefix: "/directory",
    iconName: "users",
    availableFilters: ["department"],
    enabled: true,
  },
  {
    id: "community",
    entityType: "community",
    displayNameEn: "Community",
    displayNameFa: "جامعه و گفتگو",
    searchableFields: ["title", "snippet"],
    fieldPriorities: { title: 10, snippet: 5 },
    routePrefix: "/community",
    iconName: "chats",
    availableFilters: ["category"],
    enabled: true,
  },
  {
    id: "dictionary",
    entityType: "dictionary",
    displayNameEn: "Engineering Dictionary",
    displayNameFa: "واژه‌نامه مهندسی",
    searchableFields: ["title", "titleEn", "snippet"],
    fieldPriorities: { title: 10, titleEn: 10, snippet: 5 },
    routePrefix: "/dictionary",
    iconName: "book-open",
    availableFilters: ["category"],
    enabled: true,
  },
  {
    id: "didYouKnow",
    entityType: "didYouKnow",
    displayNameEn: "Technical Insights",
    displayNameFa: "نکات و دانستنی‌ها",
    searchableFields: ["title", "snippet"],
    fieldPriorities: { title: 10, snippet: 6 },
    routePrefix: "/did-you-know",
    iconName: "lightbulb",
    availableFilters: ["category"],
    enabled: true,
  },
  {
    id: "videos",
    entityType: "videos",
    displayNameEn: "Tech Videos",
    displayNameFa: "ویدئوهای آموزشی",
    searchableFields: ["title", "snippet"],
    fieldPriorities: { title: 10, snippet: 5 },
    routePrefix: "/aparat",
    iconName: "video-camera",
    availableFilters: ["category"],
    enabled: true,
  },
  {
    id: "gallery",
    entityType: "gallery",
    displayNameEn: "Project Gallery",
    displayNameFa: "گالری تصاویر",
    searchableFields: ["title", "snippet"],
    fieldPriorities: { title: 10, snippet: 5 },
    routePrefix: "/projects/gallery",
    iconName: "images",
    availableFilters: ["project"],
    enabled: true,
  },
];

const registryMap = new Map<string, SearchRegistryEntry>();
for (const entry of DEFAULT_REGISTRY) {
  registryMap.set(entry.id, entry);
}

export function registerSearchEntity(entry: SearchRegistryEntry): void {
  registryMap.set(entry.id, entry);
}

export function setSearchEntityEnabled(id: string, enabled: boolean): void {
  const current = registryMap.get(id);
  if (current) {
    registryMap.set(id, { ...current, enabled });
  }
}

export function getRegisteredSearchEntities(options?: {
  onlyEnabled?: boolean;
  allowedModules?: string[];
  userRole?: string;
}): SearchRegistryEntry[] {
  const onlyEnabled = options?.onlyEnabled ?? true;
  return Array.from(registryMap.values()).filter((entry) => {
    if (onlyEnabled && !entry.enabled) return false;
    if (
      entry.requiredRoles &&
      entry.requiredRoles.length > 0 &&
      options?.userRole &&
      !entry.requiredRoles.includes(options.userRole)
    ) {
      return false;
    }
    if (
      entry.requiredModuleKey &&
      options?.allowedModules &&
      options.allowedModules.length > 0 &&
      !options.allowedModules.includes("*") &&
      !options.allowedModules.includes(entry.requiredModuleKey)
    ) {
      return false;
    }
    return true;
  });
}

export function getSearchEntityMeta(entityType: SearchCategory): SearchRegistryEntry | undefined {
  return registryMap.get(entityType);
}

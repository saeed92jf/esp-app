import type { NavColor } from "./navigation";

export type EspBankNodeType =
  | "root"
  | "primary"
  | "secondary"
  | "tertiary"
  | "group_heading";

export interface EspBankNodeMetadata {
  color?: NavColor;
  group?: string;
}

export interface EspBankNode {
  id: string;
  code: string;
  title: string;
  titleKey: string;
  parentId: string | null;
  children: EspBankNode[];
  route: string | null;
  type: EspBankNodeType;
  order: number;
  enabled: boolean;
  visible: boolean;
  permissions: string[];
  metadata: EspBankNodeMetadata;
}

export const ESP_BANK_TREE: EspBankNode = {
  id: "esp-bank",
  code: "ESP_BANK",
  title: "ESP Bank",
  titleKey: "root",
  parentId: null,
  route: "/esp-bank",
  type: "root",
  order: 0,
  enabled: true,
  visible: true,
  permissions: ["esp_bank.view"],
  metadata: { color: "indigo" },
  children: [
    // A. ESP PRODUCT
    {
      id: "product",
      code: "ESP_PRODUCT",
      title: "ESP Product",
      titleKey: "product",
      parentId: "esp-bank",
      route: "/esp-bank/product",
      type: "primary",
      order: 1,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.product.view"],
      metadata: { color: "blue" },
      children: [
        {
          id: "product-all",
          code: "ESP_PRODUCT_ALL",
          title: "All",
          titleKey: "all",
          parentId: "product",
          route: "/esp-bank/product/all",
          type: "secondary",
          order: 1,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-tower-internals",
          code: "ESP_PRODUCT_TOWER_INTERNALS",
          title: "Tower Internals",
          titleKey: "towerInternals",
          parentId: "product",
          route: "/esp-bank/product/tower-internals",
          type: "secondary",
          order: 2,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-reactor-internals",
          code: "ESP_PRODUCT_REACTOR_INTERNALS",
          title: "Reactor Internals",
          titleKey: "reactorInternals",
          parentId: "product",
          route: "/esp-bank/product/reactor-internals",
          type: "secondary",
          order: 3,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-separator-internals",
          code: "ESP_PRODUCT_SEPARATOR_INTERNALS",
          title: "Separator Internals",
          titleKey: "separatorInternals",
          parentId: "product",
          route: "/esp-bank/product/separator-internals",
          type: "secondary",
          order: 4,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-filtration-system",
          code: "ESP_PRODUCT_FILTRATION_SYSTEM",
          title: "Filtration System",
          titleKey: "filtrationSystem",
          parentId: "product",
          route: "/esp-bank/product/filtration-system",
          type: "secondary",
          order: 5,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-special-equipment",
          code: "ESP_PRODUCT_SPECIAL_EQUIPMENT",
          title: "Special Equipment",
          titleKey: "specialEquipment",
          parentId: "product",
          route: "/esp-bank/product/special-equipment",
          type: "secondary",
          order: 6,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-package",
          code: "ESP_PRODUCT_PACKAGE",
          title: "Package",
          titleKey: "package",
          parentId: "product",
          route: "/esp-bank/product/package",
          type: "secondary",
          order: 7,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
        {
          id: "product-hardware",
          code: "ESP_PRODUCT_HARDWARE",
          title: "Hardware",
          titleKey: "hardware",
          parentId: "product",
          route: "/esp-bank/product/hardware",
          type: "secondary",
          order: 8,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.product.view"],
          metadata: { color: "blue" },
          children: [],
        },
      ],
    },

    // B. ESP EQUIPMENT
    {
      id: "equipment",
      code: "ESP_EQUIPMENT",
      title: "ESP Equipment",
      titleKey: "equipment",
      parentId: "esp-bank",
      route: "/esp-bank/equipment",
      type: "primary",
      order: 2,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.equipment.view"],
      metadata: { color: "cyan" },
      children: [
        {
          id: "equipment-all",
          code: "ESP_EQUIPMENT_ALL",
          title: "All",
          titleKey: "all",
          parentId: "equipment",
          route: "/esp-bank/equipment/all",
          type: "secondary",
          order: 1,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.equipment.view"],
          metadata: { color: "cyan" },
          children: [],
        },
        {
          id: "equipment-factory-machine",
          code: "ESP_EQUIPMENT_FACTORY_MACHINE",
          title: "Factory Machine",
          titleKey: "factoryMachine",
          parentId: "equipment",
          route: "/esp-bank/equipment/factory-machine",
          type: "secondary",
          order: 2,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.equipment.view"],
          metadata: { color: "cyan" },
          children: [],
        },
        {
          id: "equipment-factory-tools",
          code: "ESP_EQUIPMENT_FACTORY_TOOLS",
          title: "Factory Tools",
          titleKey: "factoryTools",
          parentId: "equipment",
          route: "/esp-bank/equipment/factory-tools",
          type: "secondary",
          order: 3,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.equipment.view"],
          metadata: { color: "cyan" },
          children: [],
        },
      ],
    },

    // C. ESP WAREHOUSE
    {
      id: "warehouse",
      code: "ESP_WAREHOUSE",
      title: "ESP Warehouse",
      titleKey: "warehouse",
      parentId: "esp-bank",
      route: "/warehouse",
      type: "primary",
      order: 3,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.warehouse.view"],
      metadata: { color: "amber" },
      children: [
        {
          id: "warehouse-all",
          code: "ESP_WAREHOUSE_ALL",
          title: "All",
          titleKey: "all",
          parentId: "warehouse",
          route: "/esp-bank/warehouse/all",
          type: "secondary",
          order: 1,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.warehouse.view"],
          metadata: { color: "amber" },
          children: [],
        },
        {
          id: "warehouse-raw-material-form",
          code: "ESP_WAREHOUSE_RAW_MATERIAL_FORM",
          title: "Raw Material Form",
          titleKey: "rawMaterialForm",
          parentId: "warehouse",
          route: "/esp-bank/warehouse/raw-material-form",
          type: "secondary",
          order: 2,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.warehouse.view"],
          metadata: { color: "amber" },
          children: [
            {
              id: "warehouse-raw-material-form-code",
              code: "ESP_WAREHOUSE_RAW_MATERIAL_FORM_CODE",
              title: "Raw Material Code",
              titleKey: "rawMaterialCode",
              parentId: "warehouse-raw-material-form",
              route: "/esp-bank/warehouse/raw-material-form/raw-material-code",
              type: "tertiary",
              order: 1,
              enabled: true,
              visible: true,
              permissions: ["esp_bank.warehouse.view"],
              metadata: { color: "amber" },
              children: [],
            },
          ],
        },
        {
          id: "warehouse-raw-material-grade",
          code: "ESP_WAREHOUSE_RAW_MATERIAL_GRADE",
          title: "Raw Material Grade",
          titleKey: "rawMaterialGrade",
          parentId: "warehouse",
          route: "/esp-bank/warehouse/raw-material-grade",
          type: "secondary",
          order: 3,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.warehouse.view"],
          metadata: { color: "amber" },
          children: [
            {
              id: "warehouse-raw-material-grade-code",
              code: "ESP_WAREHOUSE_RAW_MATERIAL_GRADE_CODE",
              title: "Raw Material Code",
              titleKey: "rawMaterialCode",
              parentId: "warehouse-raw-material-grade",
              route: "/esp-bank/warehouse/raw-material-grade/raw-material-code",
              type: "tertiary",
              order: 1,
              enabled: true,
              visible: true,
              permissions: ["esp_bank.warehouse.view"],
              metadata: { color: "amber" },
              children: [],
            },
          ],
        },
      ],
    },

    // D. ESP CUSTOMER
    {
      id: "customer",
      code: "ESP_CUSTOMER",
      title: "ESP Customer",
      titleKey: "customer",
      parentId: "esp-bank",
      route: "/esp-bank/customer",
      type: "primary",
      order: 4,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.customer.view"],
      metadata: { color: "emerald" },
      children: [
        {
          id: "customer-filters-heading",
          code: "ESP_CUSTOMER_FILTERS",
          title: "Filters",
          titleKey: "filters",
          parentId: "customer",
          route: null,
          type: "group_heading",
          order: 0,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald" },
          children: [],
        },
        {
          id: "customer-all",
          code: "ESP_CUSTOMER_ALL",
          title: "All",
          titleKey: "all",
          parentId: "customer",
          route: "/esp-bank/customer/all",
          type: "secondary",
          order: 1,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-industry",
          code: "ESP_CUSTOMER_INDUSTRY",
          title: "Industry",
          titleKey: "industry",
          parentId: "customer",
          route: "/esp-bank/customer/industry",
          type: "secondary",
          order: 2,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-holding",
          code: "ESP_CUSTOMER_HOLDING",
          title: "Holding",
          titleKey: "holding",
          parentId: "customer",
          route: "/esp-bank/customer/holding",
          type: "secondary",
          order: 3,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-end-user",
          code: "ESP_CUSTOMER_END_USER",
          title: "End User",
          titleKey: "endUser",
          parentId: "customer",
          route: "/esp-bank/customer/end-user",
          type: "secondary",
          order: 4,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-contractor",
          code: "ESP_CUSTOMER_CONTRACTOR",
          title: "Contractor",
          titleKey: "contractor",
          parentId: "customer",
          route: "/esp-bank/customer/contractor",
          type: "secondary",
          order: 5,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-manufacturer",
          code: "ESP_CUSTOMER_MANUFACTURER",
          title: "Manufacturer",
          titleKey: "manufacturer",
          parentId: "customer",
          route: "/esp-bank/customer/manufacturer",
          type: "secondary",
          order: 6,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-consultant",
          code: "ESP_CUSTOMER_CONSULTANT",
          title: "Consultant",
          titleKey: "consultant",
          parentId: "customer",
          route: "/esp-bank/customer/consultant",
          type: "secondary",
          order: 7,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-commercial",
          code: "ESP_CUSTOMER_COMMERCIAL",
          title: "Commercial",
          titleKey: "commercial",
          parentId: "customer",
          route: "/esp-bank/customer/commercial",
          type: "secondary",
          order: 8,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
        {
          id: "customer-others",
          code: "ESP_CUSTOMER_OTHERS",
          title: "Others",
          titleKey: "others",
          parentId: "customer",
          route: "/esp-bank/customer/others",
          type: "secondary",
          order: 9,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.customer.view"],
          metadata: { color: "emerald", group: "FILTERS" },
          children: [],
        },
      ],
    },

    // E. ESP COOPERATIVE
    {
      id: "cooperative",
      code: "ESP_COOPERATIVE",
      title: "ESP Cooperative",
      titleKey: "cooperative",
      parentId: "esp-bank",
      route: "/esp-bank/cooperative",
      type: "primary",
      order: 5,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.cooperative.view"],
      metadata: { color: "rose" },
      children: [
        {
          id: "cooperative-all",
          code: "ESP_COOPERATIVE_ALL",
          title: "All",
          titleKey: "all",
          parentId: "cooperative",
          route: "/esp-bank/cooperative/all",
          type: "secondary",
          order: 1,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.cooperative.view"],
          metadata: { color: "rose" },
          children: [],
        },
        {
          id: "cooperative-nano-palayeshi",
          code: "ESP_COOPERATIVE_NANO_PALAYESHI",
          title: "Nano-Palayeshi",
          titleKey: "nanoPalayeshi",
          parentId: "cooperative",
          route: "/esp-bank/cooperative/nano-palayeshi",
          type: "secondary",
          order: 2,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.cooperative.view"],
          metadata: { color: "rose" },
          children: [],
        },
        {
          id: "cooperative-sub-contractor",
          code: "ESP_COOPERATIVE_SUB_CONTRACTOR",
          title: "Sub-Contractor",
          titleKey: "subContractor",
          parentId: "cooperative",
          route: "/esp-bank/cooperative/sub-contractor",
          type: "secondary",
          order: 3,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.cooperative.view"],
          metadata: { color: "rose" },
          children: [],
        },
        {
          id: "cooperative-joint-venture",
          code: "ESP_COOPERATIVE_JOINT_VENTURE",
          title: "Joint Venture",
          titleKey: "jointVenture",
          parentId: "cooperative",
          route: "/esp-bank/cooperative/joint-venture",
          type: "secondary",
          order: 4,
          enabled: true,
          visible: true,
          permissions: ["esp_bank.cooperative.view"],
          metadata: { color: "rose" },
          children: [],
        },
      ],
    },

    // F. ESP FORM
    {
      id: "form",
      code: "ESP_FORM",
      title: "ESP Form",
      titleKey: "form",
      parentId: "esp-bank",
      route: "/forms",
      type: "primary",
      order: 6,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.form.view"],
      metadata: { color: "teal" },
      children: [],
    },

    // G. ESP ASSET
    {
      id: "asset",
      code: "ESP_ASSET",
      title: "ESP Asset",
      titleKey: "asset",
      parentId: "esp-bank",
      route: "/assets",
      type: "primary",
      order: 7,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.view"],
      metadata: { color: "cyan" },
      children: [],
    },

    // H. ESP PHONEBOOK
    {
      id: "phonebook",
      code: "ESP_PHONEBOOK",
      title: "ESP Phonebook",
      titleKey: "phonebook",
      parentId: "esp-bank",
      route: "/customers?tab=phonebook",
      type: "primary",
      order: 8,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.view"],
      metadata: { color: "sky" },
      children: [],
    },

    // I. ESP PERSONNEL
    {
      id: "personnel",
      code: "ESP_PERSONNEL",
      title: "ESP Personnel",
      titleKey: "personnel",
      parentId: "esp-bank",
      route: "/directory",
      type: "primary",
      order: 9,
      enabled: true,
      visible: true,
      permissions: ["esp_bank.personnel.view"],
      metadata: { color: "sky" },
      children: [],
    },
  ],
};

function flattenEspBankTree(node: EspBankNode): EspBankNode[] {
  return [node, ...node.children.flatMap(flattenEspBankTree)];
}

export const ESP_BANK_FLAT_NODES: EspBankNode[] = flattenEspBankTree(ESP_BANK_TREE);

export const ESP_BANK_NODE_BY_ID: Record<string, EspBankNode> = Object.fromEntries(
  ESP_BANK_FLAT_NODES.map((n) => [n.id, n])
);

export const ESP_BANK_NODE_BY_ROUTE: Record<string, EspBankNode> = Object.fromEntries(
  ESP_BANK_FLAT_NODES.filter((n): n is EspBankNode & { route: string } => Boolean(n.route)).map(
    (n) => [n.route, n]
  )
);

export function normalizeEspBankRoute(pathname: string): string {
  const withoutLocale = pathname.replace(/^\/(en|fa)(?=\/|$)/, "") || "/";
  return withoutLocale.length > 1 && withoutLocale.endsWith("/")
    ? withoutLocale.slice(0, -1)
    : withoutLocale;
}

export function getEspBankNodeByRoute(pathname: string): EspBankNode | undefined {
  return ESP_BANK_NODE_BY_ROUTE[normalizeEspBankRoute(pathname)];
}

export function getEspBankBreadcrumbs(pathname: string): EspBankNode[] {
  const current = getEspBankNodeByRoute(pathname);
  if (!current) return [];
  const chain: EspBankNode[] = [];
  let cursor: EspBankNode | undefined = current;
  while (cursor) {
    if (cursor.type !== "group_heading") {
      chain.unshift(cursor);
    }
    cursor = cursor.parentId ? ESP_BANK_NODE_BY_ID[cursor.parentId] : undefined;
  }
  return chain;
}

export function getAllEspBankRoutes(): string[] {
  return ESP_BANK_FLAT_NODES.filter((n) => Boolean(n.route)).map((n) => n.route as string);
}

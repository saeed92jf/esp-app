export type ProductLifecycleSectionId =
  | 'design'
  | 'procurement'
  | 'fabrication'
  | 'test-inspection'
  | 'installation';

export interface LifecycleLeafItem {
  /** Unique key stored inside ProductLifecycleData.entries */
  key: string;
  labelEn: string;
  labelFa: string;
}

export interface LifecycleGroup {
  id: string;
  labelEn: string;
  labelFa: string;
  items: LifecycleLeafItem[];
}

export interface LifecycleSection {
  id: ProductLifecycleSectionId;
  labelEn: string;
  labelFa: string;
  descriptionEn: string;
  descriptionFa: string;
  /** Optional grouped sub-items. When empty, the section itself is a single editable entry. */
  groups: LifecycleGroup[];
}

export const PRODUCT_LIFECYCLE_SECTIONS: LifecycleSection[] = [
  {
    id: 'design',
    labelEn: 'Design',
    labelFa: 'طراحی',
    descriptionEn:
      'Procedures, drawings, and engineering calculations associated with this product.',
    descriptionFa:
      'دستورالعمل‌ها، نقشه‌ها و محاسبات مهندسی مرتبط با این محصول.',
    groups: [
      {
        id: 'drawings',
        labelEn: 'Drawings',
        labelFa: 'نقشه‌ها',
        items: [
          {
            key: 'design.drawings.general',
            labelEn: 'General',
            labelFa: 'عمومی',
          },
          {
            key: 'design.drawings.body',
            labelEn: 'Body',
            labelFa: 'بدنه',
          },
          {
            key: 'design.drawings.internal',
            labelEn: 'Internal',
            labelFa: 'اینترنال',
          },
          {
            key: 'design.drawings.ladder-platform',
            labelEn: 'Ladder & Platform',
            labelFa: 'نردبان و پلتفرم',
          },
          {
            key: 'design.drawings.external',
            labelEn: 'External',
            labelFa: 'اکسترنال',
          },
        ],
      },
      {
        id: 'calculations',
        labelEn: 'Calculations',
        labelFa: 'محاسبات',
        items: [
          {
            key: 'design.calculations.process',
            labelEn: 'Process',
            labelFa: 'فرآیند',
          },
          {
            key: 'design.calculations.hydraulic',
            labelEn: 'Hydraulic',
            labelFa: 'هیدرولیک',
          },
          {
            key: 'design.calculations.mechanical',
            labelEn: 'Mechanical',
            labelFa: 'مکانیک',
          },
          {
            key: 'design.calculations.structural',
            labelEn: 'Structural',
            labelFa: 'سازه',
          },
        ],
      },
    ],
  },
  {
    id: 'procurement',
    labelEn: 'Procurement',
    labelFa: 'تأمین کالا',
    descriptionEn:
      'Raw materials, hardware, items, and equipment required for this product.',
    descriptionFa:
      'مواد اولیه، سخت‌افزار و یراق‌آلات، اقلام و تجهیزات مورد نیاز این محصول.',
    groups: [
      {
        id: 'raw-material',
        labelEn: 'Raw Material',
        labelFa: 'مواد اولیه',
        items: [
          {
            key: 'procurement.raw-material.plate',
            labelEn: 'Plate',
            labelFa: 'پلیت (ورق ضخیم)',
          },
          {
            key: 'procurement.raw-material.sheet',
            labelEn: 'Sheet',
            labelFa: 'شیت (ورق نازک)',
          },
          {
            key: 'procurement.raw-material.pipe',
            labelEn: 'Pipe',
            labelFa: 'لوله',
          },
          {
            key: 'procurement.raw-material.flange',
            labelEn: 'Flange',
            labelFa: 'فلنج',
          },
          {
            key: 'procurement.raw-material.acid-cleaning',
            labelEn: 'Acid Cleaning',
            labelFa: 'اسیدشویی',
          },
          {
            key: 'procurement.raw-material.rubber-lining',
            labelEn: 'Rubber Lining',
            labelFa: 'رابر لاینینگ',
          },
          {
            key: 'procurement.raw-material.marking-packing',
            labelEn: 'Marking / Packing',
            labelFa: 'علامت‌گذاری و بسته‌بندی',
          },
          {
            key: 'procurement.raw-material.installation',
            labelEn: 'Installation',
            labelFa: 'نصب',
          },
        ],
      },
      {
        id: 'hardware',
        labelEn: 'Hardware',
        labelFa: 'سخت‌افزار و یراق‌آلات',
        items: [
          {
            key: 'procurement.hardware.general',
            labelEn: 'General',
            labelFa: 'عمومی',
          },
          {
            key: 'procurement.hardware.body',
            labelEn: 'Body',
            labelFa: 'بدنه',
          },
          {
            key: 'procurement.hardware.internal',
            labelEn: 'Internal',
            labelFa: 'اینترنال',
          },
          {
            key: 'procurement.hardware.ladder-platform',
            labelEn: 'Ladder & Platform',
            labelFa: 'نردبان و پلتفرم',
          },
          {
            key: 'procurement.hardware.external',
            labelEn: 'External',
            labelFa: 'اکسترنال',
          },
        ],
      },
      {
        id: 'item',
        labelEn: 'Item',
        labelFa: 'اقلام',
        items: [
          {
            key: 'procurement.item.hydraulic',
            labelEn: 'Hydraulic',
            labelFa: 'هیدرولیک',
          },
          {
            key: 'procurement.item.mechanical',
            labelEn: 'Mechanical',
            labelFa: 'مکانیک',
          },
          {
            key: 'procurement.item.structural',
            labelEn: 'Structural',
            labelFa: 'سازه',
          },
        ],
      },
      {
        id: 'equipment',
        labelEn: 'Equipment',
        labelFa: 'تجهیزات',
        items: [
          {
            key: 'procurement.equipment.hydraulic',
            labelEn: 'Hydraulic',
            labelFa: 'هیدرولیک',
          },
          {
            key: 'procurement.equipment.mechanical',
            labelEn: 'Mechanical',
            labelFa: 'مکانیک',
          },
          {
            key: 'procurement.equipment.structural',
            labelEn: 'Structural',
            labelFa: 'سازه',
          },
        ],
      },
    ],
  },
  {
    id: 'fabrication',
    labelEn: 'Fabrication',
    labelFa: 'ساخت',
    descriptionEn:
      'Fabrication scope, workshop notes, and execution reference for this product.',
    descriptionFa:
      'محدوده ساخت، یادداشت‌های کارگاهی و مستندات اجرایی این محصول.',
    groups: [],
  },
  {
    id: 'test-inspection',
    labelEn: 'Test & Inspection',
    labelFa: 'تست و بازرسی',
    descriptionEn:
      'Inspection checkpoints, FAT/NDT requirements, and quality records for this product.',
    descriptionFa:
      'نقاط بازرسی، الزامات تست و سوابق کنترل کیفیت این محصول.',
    groups: [],
  },
  {
    id: 'installation',
    labelEn: 'Installation',
    labelFa: 'نصب',
    descriptionEn:
      'Site installation notes, assembly requirements, and handover references for this product.',
    descriptionFa:
      'یادداشت‌های نصب در سایت، الزامات مونتاژ و مستندات تحویل این محصول.',
    groups: [],
  },
];

export function getProductProcedureItems(product: {
  slug?: string;
  name?: { en?: string; fa?: string };
  espCoding?: { internalProduct?: string | null } | null;
}): LifecycleLeafItem[] {
  const hay = [
    product.slug ?? '',
    product.name?.en ?? '',
    product.espCoding?.internalProduct ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const items: LifecycleLeafItem[] = [];

  if (
    hay.includes('bubble cap') ||
    hay.includes('bubble-cap') ||
    hay.includes('draw off') ||
    hay.includes('draw-off') ||
    hay.includes('drawoff')
  ) {
    items.push({
      key: 'design.procedures.leak-test',
      labelEn: 'Leak Test',
      labelFa: 'تست نشتی (Leak Test)',
    });
  }

  if (hay.includes('distributor')) {
    items.push({
      key: 'design.procedures.performance-test',
      labelEn: 'Performance Test',
      labelFa: 'تست عملکرد (Performance Test)',
    });
  }

  return items;
}

export function getProductLifecycleSections(product: {
  slug?: string;
  name?: { en?: string; fa?: string };
  espCoding?: { internalProduct?: string | null } | null;
}): LifecycleSection[] {
  const procedureItems = getProductProcedureItems(product);

  return PRODUCT_LIFECYCLE_SECTIONS.map((section) => {
    if (section.id !== 'design') {
      return section;
    }

    const baseGroups = section.groups.filter((g) => g.id !== 'procedures');
    if (procedureItems.length === 0) {
      return {
        ...section,
        descriptionEn:
          'Drawings and engineering calculations associated with this product.',
        descriptionFa:
          'نقشه‌ها و محاسبات مهندسی مرتبط با این محصول.',
        groups: baseGroups,
      };
    }

    return {
      ...section,
      groups: [
        {
          id: 'procedures',
          labelEn: 'Procedures',
          labelFa: 'دستورالعمل‌ها',
          items: procedureItems,
        },
        ...baseGroups,
      ],
    };
  });
}

export function getLifecycleSectionItemKeys(section: LifecycleSection): string[] {
  if (section.groups.length === 0) {
    return [section.id];
  }
  return section.groups.flatMap((g) => g.items.map((item) => item.key));
}

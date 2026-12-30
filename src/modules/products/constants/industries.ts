import type { ComponentType } from 'react';
import {
  Drop,
  Factory,
  Flame,
  Flask,
  ForkKnife,
  GasPump,
  GearSix,
  Leaf,
  Lightning,
  Mountains,
  Scroll,
  Waves,
  type IconProps,
} from '@phosphor-icons/react';

export interface ProductIndustryDef {
  id: string;
  labelEn: string;
  labelFa: string;
  icon: ComponentType<IconProps>;
}

/**
 * Canonical 12-industry taxonomy matching ESP's official industry classification.
 */
export const PRODUCT_INDUSTRIES: ProductIndustryDef[] = [
  {
    id: 'oil-gas-production',
    labelEn: 'Oil & Gas Production',
    labelFa: 'تولید نفت و گاز',
    icon: Flame,
  },
  {
    id: 'gas-treatment',
    labelEn: 'Gas Treatment',
    labelFa: 'پالایش و شیرین‌سازی گاز',
    icon: GasPump,
  },
  {
    id: 'refinery',
    labelEn: 'Refinery',
    labelFa: 'پالایشگاه',
    icon: Factory,
  },
  {
    id: 'petrochemical',
    labelEn: 'Petrochemical',
    labelFa: 'پتروشیمی',
    icon: Drop,
  },
  {
    id: 'chemical',
    labelEn: 'Chemical',
    labelFa: 'شیمیایی',
    icon: Flask,
  },
  {
    id: 'power-generation',
    labelEn: 'Power Generation',
    labelFa: 'نیروگاه',
    icon: Lightning,
  },
  {
    id: 'environmental',
    labelEn: 'Environmental',
    labelFa: 'محیط زیست',
    icon: Leaf,
  },
  {
    id: 'water-treatment',
    labelEn: 'Water Treatment',
    labelFa: 'تصفیه آب',
    icon: Waves,
  },
  {
    id: 'steel-production',
    labelEn: 'Steel Production',
    labelFa: 'تولید فولاد',
    icon: GearSix,
  },
  {
    id: 'food-beverage',
    labelEn: 'Food & Beverage',
    labelFa: 'غذایی و آشامیدنی',
    icon: ForkKnife,
  },
  {
    id: 'paper-factory',
    labelEn: 'Paper Factory',
    labelFa: 'کاغذسازی',
    icon: Scroll,
  },
  {
    id: 'mining',
    labelEn: 'Mining',
    labelFa: 'معدن',
    icon: Mountains,
  },
];

export const PRODUCT_INDUSTRY_BY_EN = new Map<string, ProductIndustryDef>(
  PRODUCT_INDUSTRIES.map((ind) => [ind.labelEn.toLowerCase(), ind]),
);

export const PRODUCT_INDUSTRY_BY_FA = new Map<string, ProductIndustryDef>(
  PRODUCT_INDUSTRIES.map((ind) => [ind.labelFa.toLowerCase(), ind]),
);

export function resolveIndustryIcon(label: string): ComponentType<IconProps> {
  const s = (label || '').trim().toLowerCase();
  const exact = PRODUCT_INDUSTRY_BY_EN.get(s) || PRODUCT_INDUSTRY_BY_FA.get(s);
  if (exact) return exact.icon;
  if (s.includes('gas treatment') || s.includes('شیرین') || s.includes('پالایش گاز')) return GasPump;
  if (s.includes('oil') || s.includes('field') || s.includes('نفت') || s.includes('میادین')) return Flame;
  if (s.includes('refiner') || s.includes('پالایشگاه')) return Factory;
  if (s.includes('petrochem') || s.includes('پتروشیمی')) return Drop;
  if (s.includes('chem') || s.includes('شیمیایی')) return Flask;
  if (s.includes('power') || s.includes('نیروگاه')) return Lightning;
  if (s.includes('env') || s.includes('محیط زیست')) return Leaf;
  if (s.includes('water') || s.includes('آب') || s.includes('فاضلاب')) return Waves;
  if (s.includes('steel') || s.includes('فولاد')) return GearSix;
  if (s.includes('food') || s.includes('beverage') || s.includes('غذایی')) return ForkKnife;
  if (s.includes('paper') || s.includes('pulp') || s.includes('کاغذ')) return Scroll;
  if (s.includes('min') || s.includes('معدن')) return Mountains;
  return Factory;
}

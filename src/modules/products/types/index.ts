export interface ESPProductCategory {
  id: string;
  wpId?: number;
  slug: string;
  nameEn: string;
  nameFa: string;
  descriptionEn?: string;
  descriptionFa?: string;
  order: number;
}

export interface ESPProductImageRef {
  id: string;
  src: string;
  alt: string;
  originalUrl?: string;
}

export interface ESPProductSpecVariant {
  label: string;
  labelFa?: string;
  code: string;
}

export interface ESPProductSpec {
  group: string;
  label: string;
  labelFa?: string;
  value: string;
  valueFa?: string;
  unit?: string;
  note?: string;
  image?: string;
  variants?: ESPProductSpecVariant[];
}

export interface ESPSpecImageOverride {
  id?: string;
  url: string;
  alt?: string;
  source?: 'gallery' | 'product';
  bgTone?: string | null;
}

export interface ESPProductMediaOverride {
  cardImageUrl?: string | null;
  cardImageId?: string | null;
  cardBgTone?: string | null;
  heroImageUrl?: string | null;
  heroImageId?: string | null;
  heroBgTone?: string | null;
  carouselImages?: Array<{
    id: string;
    url: string;
    alt: string;
    source: 'gallery' | 'product';
    bgTone?: string | null;
  }>;
  specImages?: Record<string, ESPSpecImageOverride>;
  explicitCarousel?: boolean;
  updatedAt?: string;
}

export type ProductAssetKind = 'model3d' | 'video';

export interface ESPProductExtraMediaItem {
  id: string;
  kind: ProductAssetKind;
  title: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ESPProductAssets {
  models3d: ESPProductExtraMediaItem[];
  videos: ESPProductExtraMediaItem[];
}

export interface GalleryTreeNode {
  id: string;
  slug: string;
  nameEn: string;
  nameFa: string;
  parentId: string | null;
  sortOrder: number;
}

export interface ESPProductCodingRef {
  code: string;
  baseCode: string;
  espCode: string;
  productionCode: string;
  internalProductCode: string;
  productTypeCode: string;
  productionCategory: string;
  internalProduct: string;
  productType: string;
  profileId: string;
  versionId: string;
  formulaVersionNumber: string;
}

export interface ESPProduct {
  id: string;
  wpId?: number;
  slug: string;
  code: string;
  espCoding?: ESPProductCodingRef;
  categoryId: string;
  galleryFieldId?: string | null;
  galleryCategoryId?: string | null;
  galleryTypeId?: string | null;
  gallerySubTypeId?: string | null;
  fieldIds?: string[];
  typeIds?: string[];
  name: {
    en: string;
    fa?: string;
  };
  subtitle?: {
    en: string;
    fa?: string;
  };
  generation?: '1st' | '2nd' | '3rd' | '4th';
  equivalents?: string[];
  shortDescription: {
    en: string;
    fa?: string;
  };
  description: {
    en: string;
    fa?: string;
  };
  features: string[];
  featuresFa?: string[];
  specifications: ESPProductSpec[];
  materials: string[];
  standards: string[];
  applications: string[];
  applicationsFa?: string[];
  cardImage?: string | null;
  heroImage?: string | null;
  cardImageId?: string | null;
  heroImageId?: string | null;
  carouselImageIds: string[];
  images: ESPProductImageRef[];
  documentIds: string[];
  relatedProductIds: string[];
  originalUrl: string;
  status: 'published' | 'draft';
}

export interface ESPDocument {
  id: string;
  title: string;
  slug: string;
  type: 'catalogue' | 'datasheet' | 'brochure' | 'certificate';
  productIds: string[];
  originalUrl: string;
  localUrl?: string | null;
  mimeType: string;
  fileSize?: number | null;
  language?: string;
  sourceStatus: 'downloaded' | 'failed';
  published: boolean;
}

export interface ProductLifecycleEntry {
  referenceCode?: string;
  note?: string;
}

export interface ProductLifecycleData {
  entries: Record<string, ProductLifecycleEntry>;
}

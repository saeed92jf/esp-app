// src/modules/project-gallery/types/gallery.types.ts

export type GalleryLayoutMode = "masonry" | "grid" | "columns" | "list";
export type GallerySortBy = "newest" | "oldest" | "sort_order";
export type GalleryScope = "project" | "product" | "asset" | "coding" | "equipment";
export type GalleryMediaType = "image" | "model3d" | "video";

export interface GalleryCategory {
  id: string;
  slug: string;
  scope: GalleryScope;
  name_en: string;
  name_fa: string;
  description_en?: string | null;
  description_fa?: string | null;
  sort_order: number;
  parent_id?: string | null;
  is_system: boolean;
  is_active: boolean;
  photo_count: number;
}

export interface GalleryCategoryCreateInput {
  name_en: string;
  name_fa: string;
  slug?: string;
  description_en?: string;
  description_fa?: string;
  sort_order?: number;
  scope?: GalleryScope;
  parent_id?: string | null;
}

export interface GalleryCategoryUpdateInput {
  name_en?: string;
  name_fa?: string;
  description_en?: string;
  description_fa?: string;
  sort_order?: number;
  parent_id?: string | null;
  is_active?: boolean;
}

export interface GalleryTag {
  id: string;
  name: string;
  slug: string;
  photo_count: number;
}

export interface GalleryPhoto {
  id: string;
  scope: GalleryScope;
  project_id?: string | null;
  project_title?: string | null;
  project_code?: string | null;
  category_id: string;
  category_slug: string;
  category_name_en: string;
  category_name_fa: string;
  title: string;
  description?: string | null;
  tags: string[];
  capture_date?: string | null;
  upload_date: string;
  uploaded_by: string;
  uploaded_by_name?: string | null;
  original_filename: string;
  mime_type: string;
  media_type?: GalleryMediaType;
  file_size: number;
  width: number;
  height: number;
  sort_order: number;
  bg_tone?: string | null;
  product_slug?: string | null;
  show_on_card?: boolean;
  show_in_carousel?: boolean;
  thumb_url: string;
  preview_url: string;
  original_url: string;
  can_edit: boolean;
  can_delete: boolean;
}

export interface GalleryPhotoListResponse {
  items: GalleryPhoto[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface GalleryPhotoUpdateInput {
  title?: string;
  description?: string;
  scope?: GalleryScope;
  category_id?: string;
  tags?: string[];
  capture_date?: string | null;
  sort_order?: number;
  bg_tone?: string | null;
  product_slug?: string | null;
  show_on_card?: boolean;
  show_in_carousel?: boolean;
}

export interface GalleryUploadBatchInput {
  scope: GalleryScope;
  project_id?: string;
  category_id: string;
  title?: string;
  description?: string;
  tags?: string;
  capture_date?: string;
  product_slug?: string;
  show_in_carousel?: boolean;
  show_on_card?: boolean;
  files: File[];
}

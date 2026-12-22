import { unstable_cache } from "next/cache";
import { getStore, isSupabaseConfigured } from "./index";
import { Division, GalleryItem, ProductDefinition } from "../domain/types";

export const CATALOG_CACHE_TAG = "catalog";

const cachedListDivisions = unstable_cache(
  async (): Promise<Division[]> => getStore().listDivisions(),
  ["catalog-divisions"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] }
);

const cachedListActiveProducts = unstable_cache(
  async (): Promise<ProductDefinition[]> => getStore().listProducts(false),
  ["catalog-active-products"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] }
);

const cachedGetProductBySlugOrId = unstable_cache(
  async (slugOrId: string): Promise<ProductDefinition | null> =>
    getStore().getProductBySlugOrId(slugOrId),
  ["catalog-product-by-slug"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] }
);

const cachedListGalleryItems = unstable_cache(
  async (divisionSlug?: string): Promise<GalleryItem[]> =>
    getStore().listGalleryItems(divisionSlug),
  ["catalog-gallery-items"],
  { revalidate: 60, tags: [CATALOG_CACHE_TAG] }
);

export async function getCachedDivisions(): Promise<Division[]> {
  if (!isSupabaseConfigured()) {
    return getStore().listDivisions();
  }
  return cachedListDivisions();
}

export async function getCachedActiveProducts(): Promise<ProductDefinition[]> {
  if (!isSupabaseConfigured()) {
    return getStore().listProducts(false);
  }
  return cachedListActiveProducts();
}

export async function getCachedProductBySlugOrId(
  slugOrId: string
): Promise<ProductDefinition | null> {
  if (!isSupabaseConfigured()) {
    return getStore().getProductBySlugOrId(slugOrId);
  }
  return cachedGetProductBySlugOrId(slugOrId);
}

export async function getCachedGalleryItems(
  divisionSlug?: string
): Promise<GalleryItem[]> {
  if (!isSupabaseConfigured()) {
    return getStore().listGalleryItems(divisionSlug);
  }
  return cachedListGalleryItems(divisionSlug);
}

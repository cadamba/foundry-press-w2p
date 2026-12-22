import { NextResponse } from "next/server";
import { getStore } from "@/lib/data";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const division = searchParams.get("division") ?? undefined;

    const store = getStore();
    const [divisions, allProducts, galleryItems] = await Promise.all([
      store.listDivisions(),
      store.listProducts(false),
      store.listGalleryItems(division),
    ]);

    const products = division
      ? allProducts.filter((p) => p.divisionSlug === division)
      : allProducts;

    return NextResponse.json({
      mode: store.mode,
      divisions,
      products,
      galleryItems,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load catalog.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

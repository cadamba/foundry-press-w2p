import { notFound } from "next/navigation";
import { PrintDesignerWorkspace } from "@/components/designer/PrintDesignerWorkspace";
import { getCurrentUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { getCachedProductBySlugOrId } from "@/lib/data/catalog-cache";
import { CsvMergeRow, DesignDocument, ProductConfig } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

export default async function ConfigureProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ productSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { productSlug } = await params;
  const query = await searchParams;
  const store = getStore();

  const [product, currentUser] = await Promise.all([
    getCachedProductBySlugOrId(productSlug),
    getCurrentUser(),
  ]);

  if (!product || !product.isActive) {
    notFound();
  }

  let initialConfig: Partial<ProductConfig> = {
    widthMm: query.w ? Number(query.w) : product.defaultWidthMm,
    heightMm: query.h ? Number(query.h) : product.defaultHeightMm,
    orientation:
      query.orient === "portrait" ? "portrait" : "landscape",
    materialId:
      typeof query.mat === "string" ? query.mat : product.materials[0]?.id,
    finishId:
      typeof query.fin === "string" ? query.fin : product.finishes[0]?.id,
    quantity: query.qty ? Number(query.qty) : product.minQty,
  };

  let initialDesign: DesignDocument | null = null;
  let initialCsvRows: CsvMergeRow[] | null = null;

  const savedDesignId =
    typeof query.savedDesignId === "string" ? query.savedDesignId : null;
  if (savedDesignId && currentUser) {
    const saved = await store.getSavedDesign(savedDesignId);
    if (saved && (saved.userId === currentUser.id || currentUser.role === "admin")) {
      initialConfig = saved.config;
      initialDesign = saved.design;
      initialCsvRows = saved.csvRows;
    }
  }

  return (
    <PrintDesignerWorkspace
      product={product}
      initialConfig={initialConfig}
      initialDesign={initialDesign}
      initialCsvRows={initialCsvRows}
      currentUser={currentUser}
    />
  );
}

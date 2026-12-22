export type UserRole = "customer" | "admin";

export type DivisionSlug =
  | "labels-stickers"
  | "race-event-numbers"
  | "mtb-boards"
  | "stamps"
  | "trophies"
  | "laser-cut-work";

export type PipelineStage =
  | "QUOTE"
  | "ORDER"
  | "ARTWORK"
  | "PROOF"
  | "PRODUCTION"
  | "COMPLETED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type ProofStatus =
  | "PENDING_REVIEW"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "SUPERSEDED";

export type ProofLogAction =
  | "SUBMITTED"
  | "APPROVED"
  | "CHANGES_REQUESTED"
  | "REVISION_UPLOADED";

export type ProductionFileKind =
  | "MASTER_PDF"
  | "MASTER_PNG"
  | "CSV_ROW_PDF"
  | "CSV_ROW_PNG"
  | "BUNDLE_ZIP";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  companyName: string;
  vatNumber: string;
  phone: string;
  shippingAddress: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface Division {
  slug: DivisionSlug;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  sortOrder: number;
}

export interface MaterialOption {
  id: string;
  name: string;
  description: string;
  priceMultiplier: number;
  swatchHex: string;
}

export interface FinishOption {
  id: string;
  name: string;
  description: string;
  unitAddon: number;
  setupAddon: number;
}

export interface VolumeTier {
  minQty: number;
  discountPercent: number;
  label: string;
}

export interface PrintZone {
  id: string;
  label: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  holeMarkers?: Array<{ xMm: number; yMm: number; radiusMm: number }>;
}

export type SupportedFontFamily =
  | "Space Grotesk"
  | "Plus Jakarta Sans"
  | "IBM Plex Mono"
  | "Bebas Neue"
  | "Playfair Display";

export interface DesignTextElement {
  id: string;
  type: "text";
  zoneId: string;
  label: string;
  text: string;
  csvColumn?: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotationDeg: number;
  opacity: number;
  fontFamily: SupportedFontFamily;
  fontSizePt: number;
  minFontSizePt: number;
  maxFontSizePt: number;
  minTrackingEm: number;
  maxTrackingEm: number;
  shrinkToFit: boolean;
  color: string;
  align: "left" | "center" | "right";
  fontWeight: "400" | "600" | "700";
  uppercase: boolean;
}

export interface DesignImageElement {
  id: string;
  type: "image";
  zoneId: string;
  label: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotationDeg: number;
  opacity: number;
  srcDataUrl: string;
  fileName: string;
  mimeType: string;
}

export interface DesignShapeElement {
  id: string;
  type: "shape";
  zoneId: string;
  label: string;
  shapeKind: "rect" | "pill" | "line";
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotationDeg: number;
  opacity: number;
  fillColor: string;
  strokeColor: string;
  strokeWidthMm: number;
}

export type DesignElement =
  | DesignTextElement
  | DesignImageElement
  | DesignShapeElement;

export interface UploadedArtworkInfo {
  fileName: string;
  mimeType: string;
  storagePath: string;
  previewDataUrl: string;
}

export interface DesignDocument {
  productId: string;
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  backgroundColor: string;
  elements: DesignElement[];
  uploadedArtwork?: UploadedArtworkInfo;
}

export type TemplateDesignElement =
  | Omit<DesignTextElement, "zoneId">
  | Omit<DesignImageElement, "zoneId">
  | Omit<DesignShapeElement, "zoneId">;

export interface ProductDefinition {
  id: string;
  divisionSlug: DivisionSlug;
  slug: string;
  name: string;
  summary: string;
  minWidthMm: number;
  maxWidthMm: number;
  minHeightMm: number;
  maxHeightMm: number;
  defaultWidthMm: number;
  defaultHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  allowOrientationFlip: boolean;
  supportsCsvMerge: boolean;
  baseSetupFee: number;
  baseUnitCost: number;
  areaRatePerCm2: number;
  minQty: number;
  maxQty: number;
  leadTimeDays: number;
  xeroAccountCode: string;
  materials: MaterialOption[];
  finishes: FinishOption[];
  volumeTiers: VolumeTier[];
  defaultTemplate: {
    backgroundColor: string;
    holeMarkers?: Array<{ xRatio: number; yRatio: number; radiusMm: number }>;
    elements: TemplateDesignElement[];
  };
  isActive: boolean;
}

export interface ProductConfig {
  widthMm: number;
  heightMm: number;
  orientation: "landscape" | "portrait";
  materialId: string;
  finishId: string;
  quantity: number;
}

export interface PricingBreakdown {
  effectiveWidthMm: number;
  effectiveHeightMm: number;
  areaCm2: number;
  quantity: number;
  materialName: string;
  finishName: string;
  baseUnitPriceExVat: number;
  discountPercent: number;
  tierLabel: string;
  discountedUnitPriceExVat: number;
  setupFeeExVat: number;
  subtotalExVat: number;
  vatRate: number;
  vatAmount: number;
  totalIncVat: number;
  effectiveUnitIncVat: number;
  currency: "GBP";
  nextTierHint: { minQty: number; discountPercent: number } | null;
}

export interface XeroExportShape {
  invoiceNumber: string;
  contactName: string;
  contactEmail: string;
  invoiceDate: string;
  dueDate: string;
  accountCode: string;
  taxType: "OUTPUT2";
  currency: "GBP";
  description: string;
  quantity: number;
  unitAmountExVat: number;
  taxAmount: number;
  totalIncVat: number;
}

export type CsvMergeRow = Record<string, string>;

export interface GalleryItem {
  id: string;
  divisionSlug: DivisionSlug;
  title: string;
  clientLabel: string;
  specsText: string;
  dimensionsLabel: string;
  materialLabel: string;
  previewTheme: {
    bg: string;
    accent: string;
    ink: string;
    sampleCode: string;
    sampleTitle: string;
  };
}

export interface SavedDesignRecord {
  id: string;
  userId: string;
  productId: string;
  title: string;
  config: ProductConfig;
  design: DesignDocument;
  csvRows: CsvMergeRow[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail?: string;
  customerName?: string;
  productId: string;
  productName?: string;
  divisionSlug?: DivisionSlug;
  savedDesignId: string | null;
  pipelineStage: PipelineStage;
  config: ProductConfig;
  pricingSnapshot: PricingBreakdown;
  paymentStatus: PaymentStatus;
  paymentProvider: "STRIPE" | "SIMULATED";
  stripeSessionId: string | null;
  xeroExport: XeroExportShape;
  outputFolderName: string;
  reorderedFromOrderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProofVersionRecord {
  id: string;
  orderId: string;
  version: number;
  status: ProofStatus;
  design: DesignDocument;
  csvRows: CsvMergeRow[] | null;
  previewStoragePath: string | null;
  customerNote: string;
  adminNote: string;
  createdAt: string;
}

export interface ProofApprovalLogRecord {
  id: string;
  orderId: string;
  proofVersionId: string;
  version: number;
  action: ProofLogAction;
  actorUserId: string;
  actorEmail: string;
  note: string;
  createdAt: string;
}

export interface ProductionFileRecord {
  id: string;
  orderId: string;
  proofVersionId: string;
  folderName: string;
  fileName: string;
  fileKind: ProductionFileKind;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  dpi: number;
  bleedMm: number;
  rowIndex: number | null;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  orderId: string | null;
  recipientEmail: string;
  eventType: string;
  subject: string;
  body: string;
  deliveryStatus: "SENT" | "LOGGED" | "FAILED";
  createdAt: string;
}

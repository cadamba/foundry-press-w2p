import {
  Division,
  GalleryItem,
  NotificationRecord,
  OrderRecord,
  PipelineStage,
  ProductDefinition,
  ProductionFileRecord,
  ProofApprovalLogRecord,
  ProofVersionRecord,
  SavedDesignRecord,
  UserProfile,
} from "@/lib/domain/types";

export interface StoredUserRecord extends UserProfile {
  passwordHash: string;
}

export interface StorageArtifact {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}

export interface DataStore {
  readonly mode: "supabase" | "local";

  // Catalog
  listDivisions(): Promise<Division[]>;
  listProducts(includeInactive?: boolean): Promise<ProductDefinition[]>;
  getProductBySlugOrId(slugOrId: string): Promise<ProductDefinition | null>;
  upsertProduct(product: ProductDefinition): Promise<ProductDefinition>;
  listGalleryItems(divisionSlug?: string): Promise<GalleryItem[]>;

  // Auth & Profiles
  findUserByEmail(email: string): Promise<StoredUserRecord | null>;
  findUserById(id: string): Promise<UserProfile | null>;
  listUsers(): Promise<UserProfile[]>;
  createUser(input: {
    email: string;
    password: string;
    fullName: string;
    companyName?: string;
    role?: "customer" | "admin";
  }): Promise<UserProfile>;
  verifyUserPassword(email: string, password: string): Promise<UserProfile | null>;
  updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<UserProfile, "fullName" | "companyName" | "vatNumber" | "phone" | "shippingAddress">
    >
  ): Promise<UserProfile | null>;
  updateUserRole(userId: string, role: "customer" | "admin"): Promise<UserProfile | null>;

  // Saved Designs
  listSavedDesigns(userId: string): Promise<SavedDesignRecord[]>;
  getSavedDesign(id: string): Promise<SavedDesignRecord | null>;
  createSavedDesign(
    record: Omit<SavedDesignRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<SavedDesignRecord>;
  deleteSavedDesign(id: string, userId: string): Promise<boolean>;

  // Orders & Pipeline
  listOrdersForUser(userId: string): Promise<OrderRecord[]>;
  listAllOrders(filters?: {
    stage?: PipelineStage;
    divisionSlug?: string;
    search?: string;
  }): Promise<OrderRecord[]>;
  getOrderById(orderId: string): Promise<OrderRecord | null>;
  createOrder(
    order: Omit<OrderRecord, "id" | "orderNumber" | "createdAt" | "updatedAt">
  ): Promise<OrderRecord>;
  updateOrder(
    orderId: string,
    patch: Partial<
      Pick<
        OrderRecord,
        "pipelineStage" | "paymentStatus" | "paymentProvider" | "stripeSessionId"
      >
    >
  ): Promise<OrderRecord | null>;

  // Proof Versioning & Approval Gate
  listProofVersions(orderId: string): Promise<ProofVersionRecord[]>;
  getProofVersion(proofId: string): Promise<ProofVersionRecord | null>;
  createProofVersion(
    proof: Omit<ProofVersionRecord, "id" | "createdAt">
  ): Promise<ProofVersionRecord>;
  updateProofVersion(
    proofId: string,
    patch: Partial<Pick<ProofVersionRecord, "status" | "customerNote" | "adminNote" | "previewStoragePath">>
  ): Promise<ProofVersionRecord | null>;
  listProofLogs(orderId: string): Promise<ProofApprovalLogRecord[]>;
  appendProofLog(
    log: Omit<ProofApprovalLogRecord, "id" | "createdAt">
  ): Promise<ProofApprovalLogRecord>;

  // Production Files (Admin-only)
  listProductionFiles(orderId: string): Promise<ProductionFileRecord[]>;
  getProductionFile(fileId: string): Promise<ProductionFileRecord | null>;
  replaceProductionFilesForOrder(
    orderId: string,
    files: Array<Omit<ProductionFileRecord, "id" | "createdAt">>
  ): Promise<ProductionFileRecord[]>;

  // Notifications
  listNotifications(limit?: number): Promise<NotificationRecord[]>;
  createNotification(
    record: Omit<NotificationRecord, "id" | "createdAt">
  ): Promise<NotificationRecord>;

  // Binary Storage
  saveStorageObject(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string,
    buffer: Buffer,
    mimeType: string
  ): Promise<string>;
  readStorageObject(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string
  ): Promise<Buffer | null>;
}

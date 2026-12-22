import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  buildDefaultDesignForProduct,
} from "@/lib/domain/constraints";
import { calculatePricing } from "@/lib/domain/pricing";
import {
  buildOutputFolderName,
  hashPassword,
  verifyPassword,
} from "@/lib/domain/security";
import {
  SEED_DIVISIONS,
  SEED_GALLERY_ITEMS,
  SEED_PRODUCTS,
} from "@/lib/domain/seed-catalog";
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
import { DataStore, StoredUserRecord } from "./types";

interface LocalDatabaseSnapshot {
  users: StoredUserRecord[];
  divisions: Division[];
  products: ProductDefinition[];
  galleryItems: GalleryItem[];
  savedDesigns: SavedDesignRecord[];
  orders: OrderRecord[];
  proofVersions: ProofVersionRecord[];
  proofLogs: ProofApprovalLogRecord[];
  productionFiles: ProductionFileRecord[];
  notifications: NotificationRecord[];
  orderSeq: number;
}

function getDataRoot(): string {
  return process.env.LOCAL_DATA_DIR
    ? path.resolve(process.env.LOCAL_DATA_DIR)
    : path.join(process.cwd(), ".local-data");
}

function getDbFilePath(): string {
  return path.join(getDataRoot(), "db.json");
}

function getStorageRoot(): string {
  return path.join(getDataRoot(), "storage");
}

function stripPassword(user: StoredUserRecord): UserProfile {
  const { passwordHash: _pw, ...profile } = user;
  return profile;
}

function createInitialSeedDatabase(): LocalDatabaseSnapshot {
  const now = new Date().toISOString();
  const customerId = "11111111-1111-4111-8111-111111111111";
  const adminId = "22222222-2222-4222-8222-222222222222";

  const users: StoredUserRecord[] = [
    {
      id: customerId,
      email: "customer@foundrypress.io",
      passwordHash: hashPassword("CustomerDemo123!"),
      fullName: "Aarav Patel",
      companyName: "Apex Trail Events Ltd",
      vatNumber: "GB394810294",
      phone: "+44 20 7946 0812",
      shippingAddress: "Unit 14, Foundry Yard, Sheffield S3 8RY",
      role: "customer",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: adminId,
      email: "admin@foundrypress.io",
      passwordHash: hashPassword("AdminDemo123!"),
      fullName: "Maya Lin (Print Operations)",
      companyName: "Foundry Press Studio",
      vatNumber: "GB991028374",
      phone: "+44 20 7946 0900",
      shippingAddress: "Foundry Press HQ, Production Floor 1",
      role: "admin",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const bibProduct = SEED_PRODUCTS.find((p) => p.id === "prod-tyvek-bibs")!;
  const labelProduct = SEED_PRODUCTS.find((p) => p.id === "prod-vinyl-labels")!;

  const savedDesign1Id = "33333333-3333-4333-8333-333333333331";
  const savedDesign2Id = "33333333-3333-4333-8333-333333333332";

  const bibConfig = {
    widthMm: 210,
    heightMm: 148,
    orientation: "landscape" as const,
    materialId: "tyvek-105g",
    finishId: "corner-punched",
    quantity: 150,
  };
  const bibDesign = buildDefaultDesignForProduct(bibProduct, bibConfig);
  const bibCsvRows = [
    {
      event: "RIDGEWAY TRAIL HALF MARATHON",
      bib_number: "1001",
      athlete_name: "AARAV PATEL",
      category: "WAVE A · 21.1KM",
    },
    {
      event: "RIDGEWAY TRAIL HALF MARATHON",
      bib_number: "1002",
      athlete_name: "CLARA JENKINS",
      category: "WAVE A · 21.1KM",
    },
    {
      event: "RIDGEWAY TRAIL HALF MARATHON",
      bib_number: "1003",
      athlete_name: "TARIQ AL-MANSOOR",
      category: "WAVE B · 21.1KM",
    },
  ];

  const labelConfig = {
    widthMm: 90,
    heightMm: 55,
    orientation: "landscape" as const,
    materialId: "matte-vinyl",
    finishId: "matte-lam",
    quantity: 250,
  };
  const labelDesign = buildDefaultDesignForProduct(labelProduct, labelConfig);

  const savedDesigns: SavedDesignRecord[] = [
    {
      id: savedDesign1Id,
      userId: customerId,
      productId: bibProduct.id,
      title: "Ridgeway Half Marathon 2026 Bibs",
      config: bibConfig,
      design: bibDesign,
      csvRows: bibCsvRows,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: savedDesign2Id,
      userId: customerId,
      productId: labelProduct.id,
      title: "Roastery Batch Labels (90x55mm)",
      config: labelConfig,
      design: labelDesign,
      csvRows: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const bibPricing = calculatePricing(bibProduct, bibConfig);
  const labelPricing = calculatePricing(labelProduct, labelConfig);

  const order1Id = "44444444-4444-4444-8444-444444444441";
  const order2Id = "44444444-4444-4444-8444-444444444442";
  const order1Num = "DH-2026-0001";
  const order2Num = "DH-2026-0002";

  const orders: OrderRecord[] = [
    {
      id: order1Id,
      orderNumber: order1Num,
      userId: customerId,
      customerEmail: users[0].email,
      customerName: users[0].fullName,
      productId: bibProduct.id,
      productName: bibProduct.name,
      divisionSlug: bibProduct.divisionSlug,
      savedDesignId: savedDesign1Id,
      pipelineStage: "PROOF",
      config: bibConfig,
      pricingSnapshot: bibPricing,
      paymentStatus: "PAID",
      paymentProvider: "SIMULATED",
      stripeSessionId: null,
      xeroExport: {
        invoiceNumber: `INV-${order1Num}`,
        contactName: users[0].companyName,
        contactEmail: users[0].email,
        invoiceDate: now.slice(0, 10),
        dueDate: now.slice(0, 10),
        accountCode: bibProduct.xeroAccountCode,
        taxType: "OUTPUT2",
        currency: "GBP",
        description: `${bibProduct.name} (${bibConfig.widthMm}x${bibConfig.heightMm}mm) × ${bibConfig.quantity}`,
        quantity: 1,
        unitAmountExVat: bibPricing.subtotalExVat,
        taxAmount: bibPricing.vatAmount,
        totalIncVat: bibPricing.totalIncVat,
      },
      outputFolderName: buildOutputFolderName(order1Num, bibProduct.divisionSlug),
      reorderedFromOrderId: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: order2Id,
      orderNumber: order2Num,
      userId: customerId,
      customerEmail: users[0].email,
      customerName: users[0].fullName,
      productId: labelProduct.id,
      productName: labelProduct.name,
      divisionSlug: labelProduct.divisionSlug,
      savedDesignId: savedDesign2Id,
      pipelineStage: "PRODUCTION",
      config: labelConfig,
      pricingSnapshot: labelPricing,
      paymentStatus: "PAID",
      paymentProvider: "SIMULATED",
      stripeSessionId: null,
      xeroExport: {
        invoiceNumber: `INV-${order2Num}`,
        contactName: users[0].companyName,
        contactEmail: users[0].email,
        invoiceDate: now.slice(0, 10),
        dueDate: now.slice(0, 10),
        accountCode: labelProduct.xeroAccountCode,
        taxType: "OUTPUT2",
        currency: "GBP",
        description: `${labelProduct.name} (${labelConfig.widthMm}x${labelConfig.heightMm}mm) × ${labelConfig.quantity}`,
        quantity: 1,
        unitAmountExVat: labelPricing.subtotalExVat,
        taxAmount: labelPricing.vatAmount,
        totalIncVat: labelPricing.totalIncVat,
      },
      outputFolderName: buildOutputFolderName(order2Num, labelProduct.divisionSlug),
      reorderedFromOrderId: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const proof1Id = "55555555-5555-4555-8555-555555555551";
  const proof2Id = "55555555-5555-4555-8555-555555555552";

  const proofVersions: ProofVersionRecord[] = [
    {
      id: proof1Id,
      orderId: order1Id,
      version: 1,
      status: "PENDING_REVIEW",
      design: bibDesign,
      csvRows: bibCsvRows,
      previewStoragePath: null,
      customerNote: "Please verify Wave A / Wave B alignment before approving.",
      adminNote: "CSV variable-data check passed (3 sample rows attached).",
      createdAt: now,
    },
    {
      id: proof2Id,
      orderId: order2Id,
      version: 1,
      status: "APPROVED",
      design: labelDesign,
      csvRows: null,
      previewStoragePath: null,
      customerNote: "Looks sharp, approved for print.",
      adminNote: "Pre-flight 300 DPI passed.",
      createdAt: now,
    },
  ];

  const proofLogs: ProofApprovalLogRecord[] = [
    {
      id: "66666666-6666-4666-8666-666666666661",
      orderId: order1Id,
      proofVersionId: proof1Id,
      version: 1,
      action: "SUBMITTED",
      actorUserId: customerId,
      actorEmail: users[0].email,
      note: "Initial v1 proof generated on checkout.",
      createdAt: now,
    },
    {
      id: "66666666-6666-4666-8666-666666666662",
      orderId: order2Id,
      proofVersionId: proof2Id,
      version: 1,
      action: "SUBMITTED",
      actorUserId: customerId,
      actorEmail: users[0].email,
      note: "Initial v1 proof generated on checkout.",
      createdAt: now,
    },
    {
      id: "66666666-6666-4666-8666-666666666663",
      orderId: order2Id,
      proofVersionId: proof2Id,
      version: 1,
      action: "APPROVED",
      actorUserId: customerId,
      actorEmail: users[0].email,
      note: "Looks sharp, approved for print.",
      createdAt: now,
    },
  ];

  return {
    users,
    divisions: SEED_DIVISIONS,
    products: SEED_PRODUCTS,
    galleryItems: SEED_GALLERY_ITEMS,
    savedDesigns,
    orders,
    proofVersions,
    proofLogs,
    productionFiles: [],
    notifications: [
      {
        id: "77777777-7777-4777-8777-777777777771",
        orderId: order1Id,
        recipientEmail: users[0].email,
        eventType: "PROOF_READY",
        subject: `[${order1Num}] Proof v1 ready for approval`,
        body: `Your proof v1 for ${bibProduct.name} is awaiting your approval in the customer dashboard.`,
        deliveryStatus: "LOGGED",
        createdAt: now,
      },
    ],
    orderSeq: 2,
  };
}

export class LocalFileDataStore implements DataStore {
  readonly mode = "local" as const;

  private ensureInitialized(): LocalDatabaseSnapshot {
    const dataRoot = getDataRoot();
    const storageRoot = getStorageRoot();
    const dbFilePath = getDbFilePath();

    if (!fs.existsSync(dataRoot)) {
      fs.mkdirSync(dataRoot, { recursive: true });
    }
    if (!fs.existsSync(storageRoot)) {
      fs.mkdirSync(storageRoot, { recursive: true });
    }
    if (!fs.existsSync(dbFilePath)) {
      const initial = createInitialSeedDatabase();
      fs.writeFileSync(dbFilePath, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = fs.readFileSync(dbFilePath, "utf8");
    return JSON.parse(raw) as LocalDatabaseSnapshot;
  }

  private saveSnapshot(db: LocalDatabaseSnapshot): void {
    const dbFilePath = getDbFilePath();
    const tmpPath = `${dbFilePath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmpPath, dbFilePath);
  }

  async listDivisions(): Promise<Division[]> {
    const db = this.ensureInitialized();
    return [...db.divisions].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async listProducts(includeInactive = false): Promise<ProductDefinition[]> {
    const db = this.ensureInitialized();
    return db.products.filter((p) => includeInactive || p.isActive);
  }

  async getProductBySlugOrId(slugOrId: string): Promise<ProductDefinition | null> {
    const db = this.ensureInitialized();
    return (
      db.products.find((p) => p.id === slugOrId || p.slug === slugOrId) ?? null
    );
  }

  async upsertProduct(product: ProductDefinition): Promise<ProductDefinition> {
    const db = this.ensureInitialized();
    const idx = db.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      db.products[idx] = product;
    } else {
      db.products.push(product);
    }
    this.saveSnapshot(db);
    return product;
  }

  async listGalleryItems(divisionSlug?: string): Promise<GalleryItem[]> {
    const db = this.ensureInitialized();
    if (!divisionSlug) return db.galleryItems;
    return db.galleryItems.filter((g) => g.divisionSlug === divisionSlug);
  }

  async findUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const db = this.ensureInitialized();
    const normalized = email.trim().toLowerCase();
    return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async findUserById(id: string): Promise<UserProfile | null> {
    const db = this.ensureInitialized();
    const user = db.users.find((u) => u.id === id);
    return user ? stripPassword(user) : null;
  }

  async listUsers(): Promise<UserProfile[]> {
    const db = this.ensureInitialized();
    return db.users.map(stripPassword);
  }

  async createUser(input: {
    email: string;
    password: string;
    fullName: string;
    companyName?: string;
    role?: "customer" | "admin";
  }): Promise<UserProfile> {
    const db = this.ensureInitialized();
    const normalized = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error("An account with this email already exists.");
    }
    const now = new Date().toISOString();
    const newUser: StoredUserRecord = {
      id: crypto.randomUUID(),
      email: normalized,
      passwordHash: hashPassword(input.password),
      fullName: input.fullName.trim(),
      companyName: input.companyName?.trim() ?? "",
      vatNumber: "",
      phone: "",
      shippingAddress: "",
      role: input.role ?? "customer",
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(newUser);
    this.saveSnapshot(db);
    return stripPassword(newUser);
  }

  async verifyUserPassword(email: string, password: string): Promise<UserProfile | null> {
    const user = await this.findUserByEmail(email);
    if (!user) return null;
    if (!verifyPassword(password, user.passwordHash)) return null;
    return stripPassword(user);
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<UserProfile, "fullName" | "companyName" | "vatNumber" | "phone" | "shippingAddress">
    >
  ): Promise<UserProfile | null> {
    const db = this.ensureInitialized();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    db.users[idx] = {
      ...db.users[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.saveSnapshot(db);
    return stripPassword(db.users[idx]);
  }

  async updateUserRole(
    userId: string,
    role: "customer" | "admin"
  ): Promise<UserProfile | null> {
    const db = this.ensureInitialized();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    db.users[idx] = {
      ...db.users[idx],
      role,
      updatedAt: new Date().toISOString(),
    };
    this.saveSnapshot(db);
    return stripPassword(db.users[idx]);
  }

  async listSavedDesigns(userId: string): Promise<SavedDesignRecord[]> {
    const db = this.ensureInitialized();
    return db.savedDesigns
      .filter((d) => d.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getSavedDesign(id: string): Promise<SavedDesignRecord | null> {
    const db = this.ensureInitialized();
    return db.savedDesigns.find((d) => d.id === id) ?? null;
  }

  async createSavedDesign(
    record: Omit<SavedDesignRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<SavedDesignRecord> {
    const db = this.ensureInitialized();
    const now = new Date().toISOString();
    const created: SavedDesignRecord = {
      ...record,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    db.savedDesigns.push(created);
    this.saveSnapshot(db);
    return created;
  }

  async deleteSavedDesign(id: string, userId: string): Promise<boolean> {
    const db = this.ensureInitialized();
    const prevLen = db.savedDesigns.length;
    db.savedDesigns = db.savedDesigns.filter(
      (d) => !(d.id === id && d.userId === userId)
    );
    if (db.savedDesigns.length !== prevLen) {
      this.saveSnapshot(db);
      return true;
    }
    return false;
  }

  private enrichOrder(db: LocalDatabaseSnapshot, order: OrderRecord): OrderRecord {
    const customer = db.users.find((u) => u.id === order.userId);
    const product = db.products.find((p) => p.id === order.productId);
    return {
      ...order,
      customerEmail: customer?.email ?? order.customerEmail,
      customerName: customer?.fullName ?? order.customerName,
      productName: product?.name ?? order.productName,
      divisionSlug: product?.divisionSlug ?? order.divisionSlug,
    };
  }

  async listOrdersForUser(userId: string): Promise<OrderRecord[]> {
    const db = this.ensureInitialized();
    return db.orders
      .filter((o) => o.userId === userId)
      .map((o) => this.enrichOrder(db, o))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listAllOrders(filters?: {
    stage?: PipelineStage;
    divisionSlug?: string;
    search?: string;
  }): Promise<OrderRecord[]> {
    const db = this.ensureInitialized();
    let list = db.orders.map((o) => this.enrichOrder(db, o));
    if (filters?.stage) {
      list = list.filter((o) => o.pipelineStage === filters.stage);
    }
    if (filters?.divisionSlug) {
      list = list.filter((o) => o.divisionSlug === filters.divisionSlug);
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          (o.customerEmail ?? "").toLowerCase().includes(q) ||
          (o.customerName ?? "").toLowerCase().includes(q) ||
          (o.productName ?? "").toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getOrderById(orderId: string): Promise<OrderRecord | null> {
    const db = this.ensureInitialized();
    const order = db.orders.find(
      (o) => o.id === orderId || o.orderNumber === orderId
    );
    return order ? this.enrichOrder(db, order) : null;
  }

  async createOrder(
    order: Omit<OrderRecord, "id" | "orderNumber" | "createdAt" | "updatedAt">
  ): Promise<OrderRecord> {
    const db = this.ensureInitialized();
    db.orderSeq += 1;
    const now = new Date();
    const year = now.getUTCFullYear();
    const orderNumber = `DH-${year}-${String(db.orderSeq).padStart(4, "0")}`;
    const product = db.products.find((p) => p.id === order.productId);
    const outputFolderName = buildOutputFolderName(
      orderNumber,
      product?.divisionSlug ?? order.divisionSlug ?? "print",
      now
    );

    const created: OrderRecord = {
      ...order,
      id: crypto.randomUUID(),
      orderNumber,
      outputFolderName,
      xeroExport: {
        ...order.xeroExport,
        invoiceNumber: `INV-${orderNumber}`,
      },
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    db.orders.push(created);
    this.saveSnapshot(db);
    return this.enrichOrder(db, created);
  }

  async updateOrder(
    orderId: string,
    patch: Partial<
      Pick<
        OrderRecord,
        "pipelineStage" | "paymentStatus" | "paymentProvider" | "stripeSessionId"
      >
    >
  ): Promise<OrderRecord | null> {
    const db = this.ensureInitialized();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return null;
    db.orders[idx] = {
      ...db.orders[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.saveSnapshot(db);
    return this.enrichOrder(db, db.orders[idx]);
  }

  async listProofVersions(orderId: string): Promise<ProofVersionRecord[]> {
    const db = this.ensureInitialized();
    return db.proofVersions
      .filter((p) => p.orderId === orderId)
      .sort((a, b) => b.version - a.version);
  }

  async getProofVersion(proofId: string): Promise<ProofVersionRecord | null> {
    const db = this.ensureInitialized();
    return db.proofVersions.find((p) => p.id === proofId) ?? null;
  }

  async createProofVersion(
    proof: Omit<ProofVersionRecord, "id" | "createdAt">
  ): Promise<ProofVersionRecord> {
    const db = this.ensureInitialized();
    const created: ProofVersionRecord = {
      ...proof,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    db.proofVersions.push(created);
    this.saveSnapshot(db);
    return created;
  }

  async updateProofVersion(
    proofId: string,
    patch: Partial<
      Pick<
        ProofVersionRecord,
        "status" | "customerNote" | "adminNote" | "previewStoragePath"
      >
    >
  ): Promise<ProofVersionRecord | null> {
    const db = this.ensureInitialized();
    const idx = db.proofVersions.findIndex((p) => p.id === proofId);
    if (idx < 0) return null;
    db.proofVersions[idx] = {
      ...db.proofVersions[idx],
      ...patch,
    };
    this.saveSnapshot(db);
    return db.proofVersions[idx];
  }

  async listProofLogs(orderId: string): Promise<ProofApprovalLogRecord[]> {
    const db = this.ensureInitialized();
    return db.proofLogs
      .filter((l) => l.orderId === orderId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async appendProofLog(
    log: Omit<ProofApprovalLogRecord, "id" | "createdAt">
  ): Promise<ProofApprovalLogRecord> {
    const db = this.ensureInitialized();
    const created: ProofApprovalLogRecord = {
      ...log,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    db.proofLogs.push(created);
    this.saveSnapshot(db);
    return created;
  }

  async listProductionFiles(orderId: string): Promise<ProductionFileRecord[]> {
    const db = this.ensureInitialized();
    return db.productionFiles
      .filter((f) => f.orderId === orderId)
      .sort((a, b) => (a.rowIndex ?? 0) - (b.rowIndex ?? 0));
  }

  async getProductionFile(fileId: string): Promise<ProductionFileRecord | null> {
    const db = this.ensureInitialized();
    return db.productionFiles.find((f) => f.id === fileId) ?? null;
  }

  async replaceProductionFilesForOrder(
    orderId: string,
    files: Array<Omit<ProductionFileRecord, "id" | "createdAt">>
  ): Promise<ProductionFileRecord[]> {
    const db = this.ensureInitialized();
    db.productionFiles = db.productionFiles.filter((f) => f.orderId !== orderId);
    const now = new Date().toISOString();
    const created = files.map((f) => ({
      ...f,
      id: crypto.randomUUID(),
      createdAt: now,
    }));
    db.productionFiles.push(...created);
    this.saveSnapshot(db);
    return created;
  }

  async listNotifications(limit = 50): Promise<NotificationRecord[]> {
    const db = this.ensureInitialized();
    return [...db.notifications]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async createNotification(
    record: Omit<NotificationRecord, "id" | "createdAt">
  ): Promise<NotificationRecord> {
    const db = this.ensureInitialized();
    const created: NotificationRecord = {
      ...record,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    db.notifications.push(created);
    this.saveSnapshot(db);
    return created;
  }

  private resolveSafeLocalPath(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string
  ): string {
    const bucketRoot = path.resolve(getStorageRoot(), bucket);
    const resolved = path.resolve(bucketRoot, relativePath);
    if (!resolved.startsWith(bucketRoot + path.sep) && resolved !== bucketRoot) {
      throw new Error("Invalid storage path traversal attempt.");
    }
    return resolved;
  }

  async saveStorageObject(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string,
    buffer: Buffer,
    _mimeType?: string
  ): Promise<string> {
    const fullPath = this.resolveSafeLocalPath(bucket, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, buffer);
    return relativePath;
  }

  async readStorageObject(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string
  ): Promise<Buffer | null> {
    const fullPath = this.resolveSafeLocalPath(bucket, relativePath);
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  }
}

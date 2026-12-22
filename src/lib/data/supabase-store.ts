import crypto from "node:crypto";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { buildOutputFolderName } from "@/lib/domain/security";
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

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name ?? ""),
    companyName: String(row.company_name ?? ""),
    vatNumber: String(row.vat_number ?? ""),
    phone: String(row.phone ?? ""),
    shippingAddress: String(row.shipping_address ?? ""),
    role: row.role === "admin" ? "admin" : "customer",
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapProduct(row: Record<string, unknown>): ProductDefinition {
  return {
    id: String(row.id),
    divisionSlug: row.division_slug as ProductDefinition["divisionSlug"],
    slug: String(row.slug),
    name: String(row.name),
    summary: String(row.summary),
    minWidthMm: Number(row.min_width_mm),
    maxWidthMm: Number(row.max_width_mm),
    minHeightMm: Number(row.min_height_mm),
    maxHeightMm: Number(row.max_height_mm),
    defaultWidthMm: Number(row.default_width_mm),
    defaultHeightMm: Number(row.default_height_mm),
    bleedMm: Number(row.bleed_mm),
    safeMarginMm: Number(row.safe_margin_mm),
    dpi: Number(row.dpi),
    allowOrientationFlip: Boolean(row.allow_orientation_flip),
    supportsCsvMerge: Boolean(row.supports_csv_merge),
    baseSetupFee: Number(row.base_setup_fee),
    baseUnitCost: Number(row.base_unit_cost),
    areaRatePerCm2: Number(row.area_rate_per_cm2),
    minQty: Number(row.min_qty),
    maxQty: Number(row.max_qty),
    leadTimeDays: Number(row.lead_time_days),
    xeroAccountCode: String(row.xero_account_code),
    materials: (row.materials_json as ProductDefinition["materials"]) ?? [],
    finishes: (row.finishes_json as ProductDefinition["finishes"]) ?? [],
    volumeTiers: (row.volume_tiers_json as ProductDefinition["volumeTiers"]) ?? [],
    defaultTemplate:
      (row.default_template_json as ProductDefinition["defaultTemplate"]) ?? {
        backgroundColor: "#FFFFFF",
        elements: [],
      },
    isActive: Boolean(row.is_active),
  };
}

function mapOrder(row: Record<string, unknown>): OrderRecord {
  const profile = row.profiles as Record<string, unknown> | null | undefined;
  const product = row.products as Record<string, unknown> | null | undefined;
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: String(row.user_id),
    customerEmail: profile ? String(profile.email ?? "") : undefined,
    customerName: profile ? String(profile.full_name ?? "") : undefined,
    productId: String(row.product_id),
    productName: product ? String(product.name ?? "") : undefined,
    divisionSlug: product
      ? (product.division_slug as OrderRecord["divisionSlug"])
      : undefined,
    savedDesignId: row.saved_design_id ? String(row.saved_design_id) : null,
    pipelineStage: row.pipeline_stage as PipelineStage,
    config: row.config_json as OrderRecord["config"],
    pricingSnapshot: row.pricing_snapshot_json as OrderRecord["pricingSnapshot"],
    paymentStatus: row.payment_status as OrderRecord["paymentStatus"],
    paymentProvider: (row.payment_provider as OrderRecord["paymentProvider"]) ?? "SIMULATED",
    stripeSessionId: row.stripe_session_id ? String(row.stripe_session_id) : null,
    xeroExport: row.xero_export_json as OrderRecord["xeroExport"],
    outputFolderName: String(row.output_folder_name),
    reorderedFromOrderId: row.reordered_from_order_id
      ? String(row.reordered_from_order_id)
      : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class SupabaseDataStore implements DataStore {
  readonly mode = "supabase" as const;
  private adminClient: SupabaseClient;
  private anonClient: SupabaseClient;
  private catalogBootstrapped = false;
  private seedPromise: Promise<void> | null = null;

  constructor(url: string, anonKey: string, serviceRoleKey: string) {
    this.adminClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    this.anonClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private async ensureCatalogSeeded(): Promise<void> {
    if (this.catalogBootstrapped) return;
    if (this.seedPromise) return this.seedPromise;

    this.seedPromise = (async () => {
      const [{ count: divCount }, { count: prodCount }, { count: galCount }] =
        await Promise.all([
          this.adminClient.from("divisions").select("*", { count: "exact", head: true }),
          this.adminClient.from("products").select("*", { count: "exact", head: true }),
          this.adminClient.from("gallery_items").select("*", { count: "exact", head: true }),
        ]);

      if ((divCount ?? 0) === 0) {
        const { error } = await this.adminClient.from("divisions").upsert(
          SEED_DIVISIONS.map((d) => ({
            slug: d.slug,
            name: d.name,
            tagline: d.tagline,
            description: d.description,
            badge: d.badge,
            sort_order: d.sortOrder,
          }))
        );
        if (error) throw error;
      }

      if ((prodCount ?? 0) === 0) {
        const { error } = await this.adminClient.from("products").upsert(
          SEED_PRODUCTS.map((p) => ({
            id: p.id,
            division_slug: p.divisionSlug,
            slug: p.slug,
            name: p.name,
            summary: p.summary,
            min_width_mm: p.minWidthMm,
            max_width_mm: p.maxWidthMm,
            min_height_mm: p.minHeightMm,
            max_height_mm: p.maxHeightMm,
            default_width_mm: p.defaultWidthMm,
            default_height_mm: p.defaultHeightMm,
            bleed_mm: p.bleedMm,
            safe_margin_mm: p.safeMarginMm,
            dpi: p.dpi,
            allow_orientation_flip: p.allowOrientationFlip,
            supports_csv_merge: p.supportsCsvMerge,
            base_setup_fee: p.baseSetupFee,
            base_unit_cost: p.baseUnitCost,
            area_rate_per_cm2: p.areaRatePerCm2,
            min_qty: p.minQty,
            max_qty: p.maxQty,
            lead_time_days: p.leadTimeDays,
            xero_account_code: p.xeroAccountCode,
            materials_json: p.materials,
            finishes_json: p.finishes,
            volume_tiers_json: p.volumeTiers,
            print_zones_json: [],
            default_template_json: p.defaultTemplate,
            is_active: p.isActive,
          }))
        );
        if (error) throw error;
      }

      if ((galCount ?? 0) === 0) {
        const { error } = await this.adminClient.from("gallery_items").upsert(
          SEED_GALLERY_ITEMS.map((g) => ({
            id: g.id,
            division_slug: g.divisionSlug,
            title: g.title,
            client_label: g.clientLabel,
            specs_text: g.specsText,
            dimensions_label: g.dimensionsLabel,
            material_label: g.materialLabel,
            preview_theme: g.previewTheme,
          }))
        );
        if (error) throw error;
      }

      this.catalogBootstrapped = true;
    })();

    try {
      await this.seedPromise;
    } finally {
      this.seedPromise = null;
    }
  }

  async listDivisions(): Promise<Division[]> {
    const query = () =>
      this.adminClient
        .from("divisions")
        .select("*")
        .order("sort_order", { ascending: true });

    let { data, error } = await query();
    if (error) throw error;

    if ((!data || data.length === 0) && !this.catalogBootstrapped) {
      await this.ensureCatalogSeeded();
      ({ data, error } = await query());
      if (error) throw error;
    }

    return (data ?? []).map((r) => ({
      slug: r.slug,
      name: r.name,
      tagline: r.tagline,
      description: r.description,
      badge: r.badge,
      sortOrder: r.sort_order,
    }));
  }

  async listProducts(includeInactive = false): Promise<ProductDefinition[]> {
    const run = () => {
      let query = this.adminClient.from("products").select("*");
      if (!includeInactive) {
        query = query.eq("is_active", true);
      }
      return query;
    };

    let { data, error } = await run();
    if (error) throw error;

    if ((!data || data.length === 0) && !includeInactive && !this.catalogBootstrapped) {
      await this.ensureCatalogSeeded();
      ({ data, error } = await run());
      if (error) throw error;
    }

    return (data ?? []).map((r) => mapProduct(r));
  }

  async getProductBySlugOrId(slugOrId: string): Promise<ProductDefinition | null> {
    const run = () =>
      this.adminClient
        .from("products")
        .select("*")
        .or(`id.eq.${slugOrId},slug.eq.${slugOrId}`)
        .maybeSingle();

    let { data, error } = await run();
    if (error) throw error;

    if (!data && !this.catalogBootstrapped) {
      await this.ensureCatalogSeeded();
      ({ data, error } = await run());
      if (error) throw error;
    }

    return data ? mapProduct(data) : null;
  }

  async upsertProduct(product: ProductDefinition): Promise<ProductDefinition> {
    const payload = {
      id: product.id,
      division_slug: product.divisionSlug,
      slug: product.slug,
      name: product.name,
      summary: product.summary,
      min_width_mm: product.minWidthMm,
      max_width_mm: product.maxWidthMm,
      min_height_mm: product.minHeightMm,
      max_height_mm: product.maxHeightMm,
      default_width_mm: product.defaultWidthMm,
      default_height_mm: product.defaultHeightMm,
      bleed_mm: product.bleedMm,
      safe_margin_mm: product.safeMarginMm,
      dpi: product.dpi,
      allow_orientation_flip: product.allowOrientationFlip,
      supports_csv_merge: product.supportsCsvMerge,
      base_setup_fee: product.baseSetupFee,
      base_unit_cost: product.baseUnitCost,
      area_rate_per_cm2: product.areaRatePerCm2,
      min_qty: product.minQty,
      max_qty: product.maxQty,
      lead_time_days: product.leadTimeDays,
      xero_account_code: product.xeroAccountCode,
      materials_json: product.materials,
      finishes_json: product.finishes,
      volume_tiers_json: product.volumeTiers,
      default_template_json: product.defaultTemplate,
      is_active: product.isActive,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await this.adminClient
      .from("products")
      .upsert(payload)
      .select("*")
      .single();
    if (error) throw error;
    return mapProduct(data);
  }

  async listGalleryItems(divisionSlug?: string): Promise<GalleryItem[]> {
    const run = () => {
      let q = this.adminClient.from("gallery_items").select("*");
      if (divisionSlug) q = q.eq("division_slug", divisionSlug);
      return q;
    };

    let { data, error } = await run();
    if (error) throw error;

    if ((!data || data.length === 0) && !this.catalogBootstrapped) {
      await this.ensureCatalogSeeded();
      ({ data, error } = await run());
      if (error) throw error;
    }

    return (data ?? []).map((r) => ({
      id: r.id,
      divisionSlug: r.division_slug,
      title: r.title,
      clientLabel: r.client_label,
      specsText: r.specs_text,
      dimensionsLabel: r.dimensions_label,
      materialLabel: r.material_label,
      previewTheme: r.preview_theme,
    }));
  }

  async findUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const { data, error } = await this.adminClient
      .from("profiles")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return { ...mapProfile(data), passwordHash: "" };
  }

  async findUserById(id: string): Promise<UserProfile | null> {
    const { data, error } = await this.adminClient
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapProfile(data) : null;
  }

  async listUsers(): Promise<UserProfile[]> {
    const { data, error } = await this.adminClient
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => mapProfile(r));
  }

  async createUser(input: {
    email: string;
    password: string;
    fullName: string;
    companyName?: string;
    role?: "customer" | "admin";
  }): Promise<UserProfile> {
    const email = input.email.trim().toLowerCase();
    const { data: authData, error: authErr } =
      await this.adminClient.auth.admin.createUser({
        email,
        password: input.password,
        email_confirm: true,
      });
    if (authErr || !authData.user) {
      throw new Error(authErr?.message ?? "Failed to create Supabase user.");
    }

    const { data, error } = await this.adminClient
      .from("profiles")
      .insert({
        id: authData.user.id,
        email,
        full_name: input.fullName.trim(),
        company_name: input.companyName?.trim() ?? "",
        role: input.role ?? "customer",
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapProfile(data);
  }

  async verifyUserPassword(email: string, password: string): Promise<UserProfile | null> {
    const { data, error } = await this.anonClient.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) return null;
    return this.findUserById(data.user.id);
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<UserProfile, "fullName" | "companyName" | "vatNumber" | "phone" | "shippingAddress">
    >
  ): Promise<UserProfile | null> {
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.fullName !== undefined) payload.full_name = patch.fullName;
    if (patch.companyName !== undefined) payload.company_name = patch.companyName;
    if (patch.vatNumber !== undefined) payload.vat_number = patch.vatNumber;
    if (patch.phone !== undefined) payload.phone = patch.phone;
    if (patch.shippingAddress !== undefined)
      payload.shipping_address = patch.shippingAddress;

    const { data, error } = await this.adminClient
      .from("profiles")
      .update(payload)
      .eq("id", userId)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? mapProfile(data) : null;
  }

  async updateUserRole(
    userId: string,
    role: "customer" | "admin"
  ): Promise<UserProfile | null> {
    const { data, error } = await this.adminClient
      .from("profiles")
      .update({ role, updated_at: new Date().toISOString() })
      .eq("id", userId)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? mapProfile(data) : null;
  }

  async listSavedDesigns(userId: string): Promise<SavedDesignRecord[]> {
    const { data, error } = await this.adminClient
      .from("saved_designs")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      productId: r.product_id,
      title: r.title,
      config: r.config_json,
      design: r.design_json,
      csvRows: r.csv_rows_json,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  async getSavedDesign(id: string): Promise<SavedDesignRecord | null> {
    const { data, error } = await this.adminClient
      .from("saved_designs")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      userId: data.user_id,
      productId: data.product_id,
      title: data.title,
      config: data.config_json,
      design: data.design_json,
      csvRows: data.csv_rows_json,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  async createSavedDesign(
    record: Omit<SavedDesignRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<SavedDesignRecord> {
    const { data, error } = await this.adminClient
      .from("saved_designs")
      .insert({
        user_id: record.userId,
        product_id: record.productId,
        title: record.title,
        config_json: record.config,
        design_json: record.design,
        csv_rows_json: record.csvRows,
      })
      .select("*")
      .single();
    if (error) throw error;
    return {
      id: data.id,
      userId: data.user_id,
      productId: data.product_id,
      title: data.title,
      config: data.config_json,
      design: data.design_json,
      csvRows: data.csv_rows_json,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  async deleteSavedDesign(id: string, userId: string): Promise<boolean> {
    const { error, count } = await this.adminClient
      .from("saved_designs")
      .delete({ count: "exact" })
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw error;
    return (count ?? 0) > 0;
  }

  async listOrdersForUser(userId: string): Promise<OrderRecord[]> {
    const { data, error } = await this.adminClient
      .from("orders")
      .select("*, profiles(email, full_name), products(name, division_slug)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => mapOrder(r));
  }

  async listAllOrders(filters?: {
    stage?: PipelineStage;
    divisionSlug?: string;
    search?: string;
  }): Promise<OrderRecord[]> {
    let q = this.adminClient
      .from("orders")
      .select("*, profiles(email, full_name), products(name, division_slug)")
      .order("created_at", { ascending: false });
    if (filters?.stage) {
      q = q.eq("pipeline_stage", filters.stage);
    }
    const { data, error } = await q;
    if (error) throw error;
    let mapped = (data ?? []).map((r) => mapOrder(r));
    if (filters?.divisionSlug) {
      mapped = mapped.filter((o) => o.divisionSlug === filters.divisionSlug);
    }
    if (filters?.search) {
      const s = filters.search.trim().toLowerCase();
      mapped = mapped.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(s) ||
          (o.customerEmail ?? "").toLowerCase().includes(s) ||
          (o.customerName ?? "").toLowerCase().includes(s) ||
          (o.productName ?? "").toLowerCase().includes(s)
      );
    }
    return mapped;
  }

  async getOrderById(orderId: string): Promise<OrderRecord | null> {
    const { data, error } = await this.adminClient
      .from("orders")
      .select("*, profiles(email, full_name), products(name, division_slug)")
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .maybeSingle();
    if (error) throw error;
    return data ? mapOrder(data) : null;
  }

  async createOrder(
    order: Omit<OrderRecord, "id" | "orderNumber" | "createdAt" | "updatedAt">
  ): Promise<OrderRecord> {
    const now = new Date();
    const suffix = crypto.randomInt(1000, 9999);
    const orderNumber = `DH-${now.getUTCFullYear()}-${suffix}`;
    const product = await this.getProductBySlugOrId(order.productId);
    const outputFolderName = buildOutputFolderName(
      orderNumber,
      product?.divisionSlug ?? order.divisionSlug ?? "print",
      now
    );

    const { data, error } = await this.adminClient
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: order.userId,
        product_id: order.productId,
        saved_design_id: order.savedDesignId,
        pipeline_stage: order.pipelineStage,
        config_json: order.config,
        pricing_snapshot_json: order.pricingSnapshot,
        payment_status: order.paymentStatus,
        payment_provider: order.paymentProvider,
        stripe_session_id: order.stripeSessionId,
        xero_export_json: {
          ...order.xeroExport,
          invoiceNumber: `INV-${orderNumber}`,
        },
        output_folder_name: outputFolderName,
        reordered_from_order_id: order.reorderedFromOrderId,
      })
      .select("*, profiles(email, full_name), products(name, division_slug)")
      .single();
    if (error) throw error;
    return mapOrder(data);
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
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.pipelineStage) payload.pipeline_stage = patch.pipelineStage;
    if (patch.paymentStatus) payload.payment_status = patch.paymentStatus;
    if (patch.paymentProvider) payload.payment_provider = patch.paymentProvider;
    if (patch.stripeSessionId !== undefined)
      payload.stripe_session_id = patch.stripeSessionId;

    const { data, error } = await this.adminClient
      .from("orders")
      .update(payload)
      .eq("id", orderId)
      .select("*, profiles(email, full_name), products(name, division_slug)")
      .maybeSingle();
    if (error) throw error;
    return data ? mapOrder(data) : null;
  }

  async listProofVersions(orderId: string): Promise<ProofVersionRecord[]> {
    const { data, error } = await this.adminClient
      .from("proof_versions")
      .select("*")
      .eq("order_id", orderId)
      .order("version", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      orderId: r.order_id,
      version: r.version,
      status: r.status,
      design: r.design_json,
      csvRows: r.csv_rows_json,
      previewStoragePath: r.preview_storage_path,
      customerNote: r.customer_note,
      adminNote: r.admin_note,
      createdAt: r.created_at,
    }));
  }

  async getProofVersion(proofId: string): Promise<ProofVersionRecord | null> {
    const { data, error } = await this.adminClient
      .from("proof_versions")
      .select("*")
      .eq("id", proofId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      orderId: data.order_id,
      version: data.version,
      status: data.status,
      design: data.design_json,
      csvRows: data.csv_rows_json,
      previewStoragePath: data.preview_storage_path,
      customerNote: data.customer_note,
      adminNote: data.admin_note,
      createdAt: data.created_at,
    };
  }

  async createProofVersion(
    proof: Omit<ProofVersionRecord, "id" | "createdAt">
  ): Promise<ProofVersionRecord> {
    const { data, error } = await this.adminClient
      .from("proof_versions")
      .insert({
        order_id: proof.orderId,
        version: proof.version,
        status: proof.status,
        design_json: proof.design,
        csv_rows_json: proof.csvRows,
        preview_storage_path: proof.previewStoragePath,
        customer_note: proof.customerNote,
        admin_note: proof.adminNote,
      })
      .select("*")
      .single();
    if (error) throw error;
    return {
      id: data.id,
      orderId: data.order_id,
      version: data.version,
      status: data.status,
      design: data.design_json,
      csvRows: data.csv_rows_json,
      previewStoragePath: data.preview_storage_path,
      customerNote: data.customer_note,
      adminNote: data.admin_note,
      createdAt: data.created_at,
    };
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
    const payload: Record<string, unknown> = {};
    if (patch.status) payload.status = patch.status;
    if (patch.customerNote !== undefined) payload.customer_note = patch.customerNote;
    if (patch.adminNote !== undefined) payload.admin_note = patch.adminNote;
    if (patch.previewStoragePath !== undefined)
      payload.preview_storage_path = patch.previewStoragePath;

    const { data, error } = await this.adminClient
      .from("proof_versions")
      .update(payload)
      .eq("id", proofId)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      orderId: data.order_id,
      version: data.version,
      status: data.status,
      design: data.design_json,
      csvRows: data.csv_rows_json,
      previewStoragePath: data.preview_storage_path,
      customerNote: data.customer_note,
      adminNote: data.admin_note,
      createdAt: data.created_at,
    };
  }

  async listProofLogs(orderId: string): Promise<ProofApprovalLogRecord[]> {
    const { data, error } = await this.adminClient
      .from("proof_approval_logs")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      orderId: r.order_id,
      proofVersionId: r.proof_version_id,
      version: r.version,
      action: r.action,
      actorUserId: r.actor_user_id,
      actorEmail: r.actor_email,
      note: r.note,
      createdAt: r.created_at,
    }));
  }

  async appendProofLog(
    log: Omit<ProofApprovalLogRecord, "id" | "createdAt">
  ): Promise<ProofApprovalLogRecord> {
    const { data, error } = await this.adminClient
      .from("proof_approval_logs")
      .insert({
        order_id: log.orderId,
        proof_version_id: log.proofVersionId,
        version: log.version,
        action: log.action,
        actor_user_id: log.actorUserId,
        actor_email: log.actorEmail,
        note: log.note,
      })
      .select("*")
      .single();
    if (error) throw error;
    return {
      id: data.id,
      orderId: data.order_id,
      proofVersionId: data.proof_version_id,
      version: data.version,
      action: data.action,
      actorUserId: data.actor_user_id,
      actorEmail: data.actor_email,
      note: data.note,
      createdAt: data.created_at,
    };
  }

  async listProductionFiles(orderId: string): Promise<ProductionFileRecord[]> {
    const { data, error } = await this.adminClient
      .from("production_files")
      .select("*")
      .eq("order_id", orderId)
      .order("row_index", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      orderId: r.order_id,
      proofVersionId: r.proof_version_id,
      folderName: r.folder_name,
      fileName: r.file_name,
      fileKind: r.file_kind,
      storagePath: r.storage_path,
      mimeType: r.mime_type,
      byteSize: r.byte_size,
      dpi: r.dpi,
      bleedMm: Number(r.bleed_mm),
      rowIndex: r.row_index,
      createdAt: r.created_at,
    }));
  }

  async getProductionFile(fileId: string): Promise<ProductionFileRecord | null> {
    const { data, error } = await this.adminClient
      .from("production_files")
      .select("*")
      .eq("id", fileId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      orderId: data.order_id,
      proofVersionId: data.proof_version_id,
      folderName: data.folder_name,
      fileName: data.file_name,
      fileKind: data.file_kind,
      storagePath: data.storage_path,
      mimeType: data.mime_type,
      byteSize: data.byte_size,
      dpi: data.dpi,
      bleedMm: Number(data.bleed_mm),
      rowIndex: data.row_index,
      createdAt: data.created_at,
    };
  }

  async replaceProductionFilesForOrder(
    orderId: string,
    files: Array<Omit<ProductionFileRecord, "id" | "createdAt">>
  ): Promise<ProductionFileRecord[]> {
    await this.adminClient
      .from("production_files")
      .delete()
      .eq("order_id", orderId);
    if (files.length === 0) return [];
    const { data, error } = await this.adminClient
      .from("production_files")
      .insert(
        files.map((f) => ({
          order_id: f.orderId,
          proof_version_id: f.proofVersionId,
          folder_name: f.folderName,
          file_name: f.fileName,
          file_kind: f.fileKind,
          storage_path: f.storagePath,
          mime_type: f.mimeType,
          byte_size: f.byteSize,
          dpi: f.dpi,
          bleed_mm: f.bleedMm,
          row_index: f.rowIndex,
        }))
      )
      .select("*");
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      orderId: r.order_id,
      proofVersionId: r.proof_version_id,
      folderName: r.folder_name,
      fileName: r.file_name,
      fileKind: r.file_kind,
      storagePath: r.storage_path,
      mimeType: r.mime_type,
      byteSize: r.byte_size,
      dpi: r.dpi,
      bleedMm: Number(r.bleed_mm),
      rowIndex: r.row_index,
      createdAt: r.created_at,
    }));
  }

  async listNotifications(limit = 50): Promise<NotificationRecord[]> {
    const { data, error } = await this.adminClient
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      orderId: r.order_id,
      recipientEmail: r.recipient_email,
      eventType: r.event_type,
      subject: r.subject,
      body: r.body,
      deliveryStatus: r.delivery_status,
      createdAt: r.created_at,
    }));
  }

  async createNotification(
    record: Omit<NotificationRecord, "id" | "createdAt">
  ): Promise<NotificationRecord> {
    const { data, error } = await this.adminClient
      .from("notifications")
      .insert({
        order_id: record.orderId,
        recipient_email: record.recipientEmail,
        event_type: record.eventType,
        subject: record.subject,
        body: record.body,
        delivery_status: record.deliveryStatus,
      })
      .select("*")
      .single();
    if (error) throw error;
    return {
      id: data.id,
      orderId: data.order_id,
      recipientEmail: data.recipient_email,
      eventType: data.event_type,
      subject: data.subject,
      body: data.body,
      deliveryStatus: data.delivery_status,
      createdAt: data.created_at,
    };
  }

  async saveStorageObject(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string,
    buffer: Buffer,
    mimeType: string
  ): Promise<string> {
    const { error } = await this.adminClient.storage
      .from(bucket)
      .upload(relativePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });
    if (error) throw error;
    return relativePath;
  }

  async readStorageObject(
    bucket: "customer-uploads" | "proof-previews" | "production-outputs",
    relativePath: string
  ): Promise<Buffer | null> {
    const { data, error } = await this.adminClient.storage
      .from(bucket)
      .download(relativePath);
    if (error || !data) return null;
    const ab = await data.arrayBuffer();
    return Buffer.from(ab);
  }
}

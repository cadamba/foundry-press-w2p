import fs from "node:fs";
import path from "node:path";
import { getStore, isSupabaseConfigured } from "../src/lib/data";

function loadEnvLocalIfPresent() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

/**
 * CLI Bootstrap Script for initializing the first Admin in a newly created Supabase project.
 * Automatically reads .env.local if present.
 */
async function main() {
  loadEnvLocalIfPresent();

  if (!isSupabaseConfigured()) {
    console.error(
      "Supabase env vars (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) are required."
    );
    process.exit(1);
  }

  const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 8) {
    console.error(
      "Provide BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (min 8 chars)."
    );
    process.exit(1);
  }

  const store = getStore();
  const existingAdmin = await store.findUserByEmail(adminEmail);
  if (existingAdmin) {
    if (existingAdmin.role !== "admin") {
      await store.updateUserRole(existingAdmin.id, "admin");
      console.log(`Promoted existing account ${adminEmail} to admin.`);
    } else {
      console.log(`Admin account already exists: ${adminEmail}`);
    }
  } else {
    await store.createUser({
      email: adminEmail,
      password: adminPassword,
      fullName: process.env.BOOTSTRAP_ADMIN_NAME ?? "Print Operations Admin",
      companyName: "Foundry Press Studio",
      role: "admin",
    });
    console.log(`Created admin account: ${adminEmail}`);
  }

  const divisions = await store.listDivisions();
  const products = await store.listProducts(true);
  console.log(
    `Catalog verified: ${divisions.length} divisions, ${products.length} products.`
  );
}

main().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});

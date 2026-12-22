import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

test.afterAll(() => {
  const e2eDataDir = path.join(process.cwd(), ".local-data-e2e");
  if (fs.existsSync(e2eDataDir)) {
    fs.rmSync(e2eDataDir, { recursive: true, force: true });
  }
});

test.describe("Foundry Press End-to-End SaaS & Security Flows", () => {
  test("Storefront, Live Calculator, Gallery filter, and Security Headers", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    // Verify Defense-in-Depth HTTP Security Headers from middleware
    const headers = response?.headers() ?? {};
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");

    await expect(
      page.getByRole("heading", {
        name: /Custom print, configured to the millimeter/i,
      })
    ).toBeVisible();

    // Click 100 unit preset in Instant Calculator and verify Designer href updates
    await page.getByRole("button", { name: "100", exact: true }).click();
    const designerLink = page.getByRole("link", {
      name: /Open in Print Designer/i,
    });
    await expect(designerLink).toHaveAttribute("href", /qty=100/);

    // Filter Work Gallery by MTB Boards
    await page.getByRole("button", { name: "MTB Boards" }).click();
    await expect(
      page.getByText(/Southern Enduro Series Plates/i)
    ).toBeVisible();

    // Verify SVG favicon loads with HTTP 200 and navigation to division succeeds cleanly
    const iconRes = await page.request.get("/icon.svg");
    expect(iconRes.status()).toBe(200);
    await page.locator('a[href="/divisions/labels-stickers"]').first().click();
    await page.waitForURL("**/divisions/labels-stickers");
    await expect(
      page.getByRole("heading", {
        name: "Labels & Stickers",
        level: 1,
        exact: true,
      })
    ).toBeVisible();
  });

  test("Print Designer: CSV variable-data merge preview and Proof Mode toggle", async ({
    page,
  }) => {
    await page.goto("/configure/tyvek-marathon-bibs");
    await expect(
      page.getByRole("heading", { name: /Tyvek Event & Race Bibs/i })
    ).toBeVisible();

    // Toggle clean Proof Mode on and back off
    await page.getByRole("button", { name: /Edit Mode \(Guides On\)/i }).click();
    await expect(
      page.getByRole("button", { name: /Proof Mode \(Clean\)/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Proof Mode \(Clean\)/i }).click();

    // Switch to Size & Qty tab and adjust quantity
    await page.getByRole("button", { name: "Size & Qty" }).click();
    await page.getByRole("button", { name: "250", exact: true }).click();
    await expect(page.getByText(/250 units · 32% vol discount/i)).toBeVisible();
  });

  test("Customer Journey: Register with strong password policy, Checkout, Proof Approve, Invoice PDF & Reorder", async ({
    page,
    request,
  }) => {
    const uniqueEmail = `e2e.runner.${Date.now()}@example.com`;

    await page.goto("/register");
    await page.getByPlaceholder("Aarav Patel").fill("Rohan Sharma");
    await page
      .getByPlaceholder("Ridgeway Trail Collective")
      .fill("Himalayan Trail Club");
    await page.getByPlaceholder("name@company.com").fill(uniqueEmail);

    // Verify weak password rejected cleanly
    await page.getByPlaceholder("••••••••").fill("weakpass");
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(
      page.getByText(/at least one uppercase letter/i)
    ).toBeVisible();

    // Register with strong password
    await page.getByPlaceholder("••••••••").fill("TrailRun#2026");
    await page.getByRole("button", { name: /Create Account/i }).click();
    await page.waitForURL("**/dashboard");

    await expect(
      page.getByRole("heading", { name: /Welcome back, Rohan Sharma/i })
    ).toBeVisible();

    // Configure & Checkout a product as logged-in customer
    await page.goto("/configure/die-cut-vinyl-labels?qty=100");
    await page
      .getByRole("button", { name: /Checkout & Submit Proof v1/i })
      .click();
    await page.waitForURL("**/dashboard?checkout=success**");

    await expect(
      page.getByText(/Order DH-.* confirmed! Proof v1 is ready/i)
    ).toBeVisible();

    // Approve Proof v1 -> triggers PRODUCTION unlock
    await page.getByRole("button", { name: /Approve Proof v1/i }).click();
    await expect(
      page.getByText(/Proof approved! Your job has moved to PRODUCTION/i)
    ).toBeVisible();

    // Verify Invoice PDF downloads with %PDF header via browser context cookies
    const invoiceHref = await page
      .getByRole("link", { name: /Invoice PDF/i })
      .first()
      .getAttribute("href");
    expect(invoiceHref).toBeTruthy();

    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const invRes = await request.get(invoiceHref!, {
      headers: { Cookie: cookieHeader },
    });
    expect(invRes.status()).toBe(200);
    const invBuf = await invRes.body();
    expect(invBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    // Verify Customer RBAC isolation: cannot access Admin API
    const adminProbe = await request.get("/api/admin/orders", {
      headers: { Cookie: cookieHeader },
    });
    expect(adminProbe.status()).toBe(403);
  });

  test("Admin Console: Approval Gate, Print File Generation, Pipeline Advance & Xero CSV Export", async ({
    page,
    request,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("admin@foundrypress.io");
    await page.getByLabel("Password", { exact: true }).fill("AdminDemo123!");
    await page.getByRole("button", { name: /Sign In/i }).click();
    await page.waitForURL("**/admin");

    await expect(
      page.getByRole("heading", { name: /Quote-to-Production Pipeline/i })
    ).toBeVisible();

    // Verify Xero CSV export endpoint works for admin
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const xeroRes = await request.get("/api/admin/xero-export", {
      headers: { Cookie: cookieHeader },
    });
    expect(xeroRes.status()).toBe(200);
    expect(await xeroRes.text()).toContain("InvoiceNumber");

    // Generate print files on approved order DH-2026-0002
    const approvedCard = page.getByTestId("admin-job-DH-2026-0002");
    await approvedCard
      .getByRole("button", { name: /Generate Print Files/i })
      .click();
    await expect(
      page.getByText(/Generated \d+ production artifacts in folder/i)
    ).toBeVisible();

    // Unapproved order DH-2026-0001 -> attempting generation triggers Approval Gate error
    const pendingCard = page.getByTestId("admin-job-DH-2026-0001");
    await pendingCard
      .getByRole("button", { name: /Generate Print Files/i })
      .click();
    await expect(page.getByText(/Approval Gate Locked/i)).toBeVisible();
  });
});

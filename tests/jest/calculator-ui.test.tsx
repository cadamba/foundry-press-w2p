/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { InstantPriceCalculator } from "@/components/storefront/InstantPriceCalculator";
import { SEED_DIVISIONS, SEED_PRODUCTS } from "@/lib/domain/seed-catalog";

describe("InstantPriceCalculator UI Component", () => {
  test("updates live total, volume discount tier, and Designer CTA link on quantity preset click", () => {
    render(
      <InstantPriceCalculator
        divisions={SEED_DIVISIONS}
        products={SEED_PRODUCTS}
      />
    );

    expect(screen.getByText(/Instant Price Calculator/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/1\. Select Product/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Quantity & Volume Tiers/i)).toBeInTheDocument();

    // Click the 100 quantity volume floor preset
    const qty100Button = screen.getByRole("button", { name: "100" });
    fireEvent.click(qty100Button);

    expect(screen.getByText(/Volume Floor \(100\+\) · -24%/i)).toBeInTheDocument();

    const ctaLink = screen.getByRole("link", {
      name: /Open in Print Designer/i,
    });
    expect(ctaLink.getAttribute("href")).toContain("qty=100");
  });
});

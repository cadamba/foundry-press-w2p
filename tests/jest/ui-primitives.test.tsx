/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { Layers } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  FormField,
  StatCard,
  TabGroup,
  TextInput,
  WorkspaceBanner,
} from "@/components/ui";

describe("Reusable UI Design System Primitives", () => {
  test("Button defaults to type=button, renders accessible variants, and ButtonLink renders href", () => {
    const onClick = jest.fn();
    render(
      <div>
        <Button variant="primary" onClick={onClick}>
          Submit Order
        </Button>
        <ButtonLink href="/dashboard" variant="secondary">
          Open Portal
        </ButtonLink>
      </div>
    );

    const btn = screen.getByRole("button", { name: "Submit Order" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("bg-[#B83B14]");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const link = screen.getByRole("link", { name: "Open Portal" });
    expect(link).toHaveAttribute("href", "/dashboard");
    expect(link.className).toContain("bg-[#176B4E]");
  });

  test("AlertBanner exposes proper ARIA roles for error vs status feedback", () => {
    render(
      <div>
        <AlertBanner tone="error">Approval gate active</AlertBanner>
        <AlertBanner tone="success">Saved successfully</AlertBanner>
      </div>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Approval gate active");
    expect(screen.getByRole("status")).toHaveTextContent("Saved successfully");
  });

  test("FormField binds htmlFor label to child input cleanly", () => {
    render(
      <FormField id="test-company" label="Company Name" monoLabel>
        <TextInput id="test-company" placeholder="Foundry Press" />
      </FormField>
    );

    const input = screen.getByLabelText("Company Name");
    expect(input).toHaveAttribute("placeholder", "Foundry Press");
  });

  test("TabGroup manages ARIA tablist selection and Card/Badge/StatCard/EmptyState render", () => {
    const onChange = jest.fn();
    render(
      <Card>
        <WorkspaceBanner
          eyebrow="STUDIO"
          title="Production Hub"
          actions={<StatCard label="Orders" value={4} surface="dark" />}
        />
        <Badge tone="forest">APPROVED</Badge>
        <TabGroup
          activeId="one"
          onChange={onChange}
          tabs={[
            { id: "one", label: "First Tab", icon: Layers },
            { id: "two", label: "Second Tab" },
          ]}
        />
        <EmptyState title="Nothing queued" description="Check back later" />
      </Card>
    );

    const tabTwo = screen.getByRole("tab", { name: "Second Tab" });
    expect(screen.getByRole("tab", { name: "First Tab" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(tabTwo).toHaveAttribute("aria-selected", "false");
    fireEvent.click(tabTwo);
    expect(onChange).toHaveBeenCalledWith("two");
    expect(screen.getByText("Nothing queued")).toBeInTheDocument();
  });
});

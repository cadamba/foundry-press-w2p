"use client";

import { useState } from "react";
import { Button, Card, FormField, TextArea, TextInput } from "@/components/ui";
import { UserProfile } from "@/lib/domain/types";

interface CustomerProfileFormProps {
  user: UserProfile;
  busy: boolean;
  onSave: (patch: {
    fullName: string;
    companyName: string;
    vatNumber: string;
    phone: string;
    shippingAddress: string;
  }) => Promise<void>;
}

export function CustomerProfileForm({
  user,
  busy,
  onSave,
}: CustomerProfileFormProps) {
  const [form, setForm] = useState({
    fullName: user.fullName,
    companyName: user.companyName,
    vatNumber: user.vatNumber,
    phone: user.phone,
    shippingAddress: user.shippingAddress,
  });

  return (
    <Card padding="lg" className="mt-6 max-w-xl sm:p-6">
      <h2 className="font-display text-lg font-bold">
        Account & Billing Details
      </h2>
      <p className="mt-1 text-xs text-[#5A606A]">
        Used on PDF tax invoices and accounting exports.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(form);
        }}
        className="mt-5 space-y-4"
      >
        <FormField id="profile-fullname" label="Full Name">
          <TextInput
            id="profile-fullname"
            type="text"
            required
            value={form.fullName}
            onChange={(e) =>
              setForm((p) => ({ ...p, fullName: e.target.value }))
            }
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="profile-company" label="Company / Club">
            <TextInput
              id="profile-company"
              type="text"
              value={form.companyName}
              onChange={(e) =>
                setForm((p) => ({ ...p, companyName: e.target.value }))
              }
            />
          </FormField>
          <FormField id="profile-vat" label="VAT Registration #">
            <TextInput
              id="profile-vat"
              type="text"
              value={form.vatNumber}
              onChange={(e) =>
                setForm((p) => ({ ...p, vatNumber: e.target.value }))
              }
              className="font-mono-tech"
            />
          </FormField>
        </div>

        <FormField id="profile-phone" label="Phone">
          <TextInput
            id="profile-phone"
            type="text"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
          />
        </FormField>

        <FormField id="profile-address" label="Dispatch / Shipping Address">
          <TextArea
            id="profile-address"
            rows={2}
            value={form.shippingAddress}
            onChange={(e) =>
              setForm((p) => ({ ...p, shippingAddress: e.target.value }))
            }
          />
        </FormField>

        <Button type="submit" variant="secondary" disabled={busy}>
          {busy ? "Saving..." : "Save Profile"}
        </Button>
      </form>
    </Card>
  );
}

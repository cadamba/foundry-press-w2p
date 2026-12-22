"use client";

import { useState } from "react";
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
    <div className="mt-6 max-w-xl rounded-xl border border-[#DFDAD0] bg-white p-6">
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
        <div>
          <label className="mb-1 block text-xs font-semibold">Full Name</label>
          <input
            type="text"
            required
            value={form.fullName}
            onChange={(e) =>
              setForm((p) => ({ ...p, fullName: e.target.value }))
            }
            className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Company / Club
            </label>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) =>
                setForm((p) => ({ ...p, companyName: e.target.value }))
              }
              className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              VAT Registration #
            </label>
            <input
              type="text"
              value={form.vatNumber}
              onChange={(e) =>
                setForm((p) => ({ ...p, vatNumber: e.target.value }))
              }
              className="font-mono-tech w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Phone</label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            Dispatch / Shipping Address
          </label>
          <textarea
            rows={2}
            value={form.shippingAddress}
            onChange={(e) =>
              setForm((p) => ({ ...p, shippingAddress: e.target.value }))
            }
            className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-[#176B4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12563E] disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}

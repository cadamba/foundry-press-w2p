"use client";

import { Mail, Users } from "lucide-react";
import { AdminAnalyticsSummary } from "@/lib/services/admin-service";

interface AdminAnalyticsPanelProps {
  analytics: AdminAnalyticsSummary;
  onUpdateUserRole: (userId: string, role: "customer" | "admin") => void;
}

export function AdminAnalyticsPanel({
  analytics,
  onUpdateUserRole,
}: AdminAnalyticsPanelProps) {
  const maxRev = Math.max(
    1,
    ...analytics.divisionThroughput.map((d) => d.revenueIncVat)
  );

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-[#DFDAD0] bg-white p-5 lg:col-span-6">
        <h3 className="font-display text-lg font-bold">
          Product-Family Throughput
        </h3>
        <div className="mt-4 space-y-3">
          {analytics.divisionThroughput.map((row) => {
            const pct = Math.round((row.revenueIncVat / maxRev) * 100);
            return (
              <div key={row.slug}>
                <div className="flex justify-between text-xs font-medium">
                  <span>{row.name}</span>
                  <span className="font-mono-tech">
                    {row.orderCount} jobs · {row.unitCount} units · £
                    {row.revenueIncVat.toFixed(2)}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#F5F2EB]">
                  <div
                    className="h-full rounded-full bg-[#176B4E]"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[#DFDAD0] bg-white p-5 lg:col-span-6">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#176B4E]" />
          <h3 className="font-display text-lg font-bold">
            Registered Accounts ({analytics.users.length})
          </h3>
        </div>
        <div className="mt-3 max-h-60 space-y-2 overflow-auto">
          {analytics.users.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/50 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold">{u.fullName || u.email}</p>
                <p className="font-mono-tech text-[11px] text-[#5A606A]">
                  {u.email}
                </p>
              </div>
              <select
                aria-label={`Role for ${u.email}`}
                value={u.role}
                onChange={(e) =>
                  onUpdateUserRole(u.id, e.target.value as "customer" | "admin")
                }
                className={`font-mono-tech rounded border px-2 py-1 text-[10px] font-bold uppercase ${
                  u.role === "admin"
                    ? "border-[#121417] bg-[#121417] text-white"
                    : "border-[#DFDAD0] bg-white text-[#176B4E]"
                }`}
              >
                <option value="customer">CUSTOMER</option>
                <option value="admin">ADMIN</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#DFDAD0] bg-white p-5 lg:col-span-12">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#D65127]" />
          <h3 className="font-display text-lg font-bold">
            Automated Email Notification Log
          </h3>
        </div>
        <div className="mt-3 space-y-2">
          {analytics.notifications.map((n) => (
            <div
              key={n.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DFDAD0] px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className="font-mono-tech mr-2 rounded bg-[#F5F2EB] px-1.5 py-0.5 text-[10px] font-bold">
                  {n.eventType}
                </span>
                <strong>{n.subject}</strong> → {n.recipientEmail}
              </div>
              <span className="font-mono-tech text-[11px] text-[#176B4E]">
                {n.deliveryStatus}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/dashboards/AdminDashboardClient";
import { getCurrentUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import {
  computeAdminAnalytics,
  listEnrichedAdminJobs,
} from "@/lib/services/admin-service";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/admin");
  }
  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  const store = getStore();
  const [jobs, analytics, divisions, products] = await Promise.all([
    listEnrichedAdminJobs(),
    computeAdminAnalytics(),
    store.listDivisions(),
    store.listProducts(true),
  ]);

  return (
    <AdminDashboardClient
      initialJobs={jobs}
      initialAnalytics={analytics}
      initialProducts={products}
      divisions={divisions}
    />
  );
}

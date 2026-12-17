import { redirect } from "next/navigation";
import { session } from "@/lib/server/security";
import { adminProducts } from "@/lib/server/products";
import { Dashboard } from "@/components/admin/dashboard";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Estoque | AG CELL",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  if (!(await session())) redirect("/admin/login");
  return <Dashboard initialProducts={adminProducts()} />;
}

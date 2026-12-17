import { redirect } from "next/navigation";
import { configured, session } from "@/lib/server/security";
import { LoginForm } from "@/components/admin/login-form";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Acesso à loja | AG CELL",
  robots: { index: false, follow: false },
};
export default async function Login() {
  if (await session()) redirect("/admin");
  return <LoginForm ready={configured()} />;
}

import { redirect } from "next/navigation";
import { isAdminRequest } from "@/lib/admin-auth";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isAdmin = await isAdminRequest();

  if (!isAdmin) {
    redirect("/admin/login");
  }

  return <>{children}</>;
}

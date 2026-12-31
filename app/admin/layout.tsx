import type { Metadata } from "next";
import AdminLayoutFrame from "@/components/admin/AdminLayoutFrame";

export const metadata: Metadata = {
  title: "Admin Panel — Men's T-Shirt",
  description: "Order management admin panel",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminLayoutFrame>{children}</AdminLayoutFrame>;
}

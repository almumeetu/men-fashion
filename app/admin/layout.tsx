import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Panel — Men's T-Shirt",
  description: "Order management admin panel",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FiBox, FiChevronDown, FiGrid, FiLogOut, FiMenu, FiTag, FiTruck,
  FiShoppingBag, FiShoppingCart, FiX, FiBarChart2, FiUsers, FiDollarSign, FiSettings,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { SITE_CONFIG } from "@/config/general.config";

interface AdminSection {
  label: string;
  links: { href: string; label: string; icon: IconType }[];
  children?: { href: string; label: string; icon: IconType }[];
}

const sections: AdminSection[] = [
  { label: "Overview", links: [{ href: "/admin/dashboard", label: "Dashboard", icon: FiGrid }] },
  {
    label: "Inventory & Procurement",
    links: [{ href: "/admin/products", label: "Product Catalog", icon: FiBox }],
    children: [
      { href: "/admin/catalog/brands", label: "Brands", icon: FiShoppingBag },
      { href: "/admin/catalog/categories", label: "Categories", icon: FiGrid },
      { href: "/admin/catalog/suppliers", label: "Suppliers", icon: FiTruck },
      { href: "/admin/catalog/tags", label: "Tags", icon: FiTag },
      { href: "/admin/catalog/units", label: "Units of Measurement", icon: FiBox },
    ],
  },
  { label: "Sales & Billing", links: [{ href: "/admin/orders", label: "Orders", icon: FiShoppingCart }] },
  {
    label: "Finance",
    links: [{ href: "/admin/reports/sales", label: "Reports", icon: FiBarChart2 }],
    children: [
      { href: "/admin/reports/sales", label: "Sales Report", icon: FiBarChart2 },
      { href: "/admin/reports/discounts", label: "Discount Report", icon: FiDollarSign },
      { href: "/admin/reports/customers", label: "Customer Report", icon: FiUsers },
    ],
  },
  { label: "Administration", links: [{ href: "/admin/settings", label: "Settings", icon: FiSettings }] },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [mobileOpen]);

  const activeLink = sections
    .flatMap((s) => [...s.links, ...(s.children || [])])
    .find((l) => pathname === l.href || pathname.startsWith(`${l.href}/`));

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out.");
      setMobileOpen(false);
      router.replace("/admin");
    } catch (error) {
      console.error("Admin logout failed:", error);
    }
  };

  const NavContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex h-full flex-col bg-gray-50 border-r border-gray-200">
      <div className="flex h-[72px] items-center justify-between border-b border-gray-200 px-6">
        <Link href="/admin/dashboard" onClick={() => setMobileOpen(false)}>
          <Image src="/images/brand/frostline-logo-dark.svg" alt={SITE_CONFIG.brandName} width={150} height={30} priority className="h-auto w-[130px] object-contain object-left" />
        </Link>
        {mobile && (
          <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-white">
            <FiX size={18} />
          </button>
        )}
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 pb-6 pt-5">
        {sections.map((section) => (
          <div key={section.label} className="mb-6">
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-500">{section.label}</p>
            <div className="space-y-0.5">
              {section.links.map((link) => {
                const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`) || (link.href === "/admin/products" && pathname.startsWith("/admin/catalog/"));
                const Icon = link.icon;
                return (
                  <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)} aria-current={isActive ? "page" : undefined}
                    className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-gray-200 text-gray-900" : "text-gray-500 hover:bg-white hover:text-gray-800"}`}>
                    <Icon size={17} className={isActive ? "text-blue-400" : "text-gray-500 group-hover:text-gray-500"} />
                    <span className="flex-1">{link.label}</span>
                    {(link.href === "/admin/products" || link.href === "/admin/reports/sales") && <FiChevronDown size={14} className="text-gray-600" />}
                  </Link>
                );
              })}
              {section.children && (
                <div className="ml-4 border-l border-gray-200 pl-3 pt-0.5 space-y-0.5">
                  {(section.label === "Inventory & Procurement"
                    ? [{ href: "/admin/products", label: "Products", icon: FiBox }, ...section.children]
                    : section.children
                  ).map((child) => {
                    const isChildActive = pathname === child.href || pathname.startsWith(`${child.href}/`);
                    const ChildIcon = child.icon;
                    return (
                      <Link key={child.href} href={child.href} onClick={() => setMobileOpen(false)} aria-current={isChildActive ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${isChildActive ? "bg-blue-600/15 font-medium text-blue-400" : "text-gray-500 hover:bg-white hover:text-gray-700"}`}>
                        <ChildIcon size={13} className={isChildActive ? "text-blue-400" : "text-gray-600"} />
                        <span>{child.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-gray-200 px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">{SITE_CONFIG.brandName.slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-gray-800">{SITE_CONFIG.brandName}</span>
            <span className="block truncate text-xs text-gray-500">admin@store.com</span>
          </span>
          <button type="button" aria-label="Sign out" onClick={handleLogout} className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-500 hover:border-gray-300 hover:bg-white hover:text-gray-700">
            <FiLogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] md:flex md:flex-col">
        <NavContent />
      </aside>

      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-gray-200 bg-gray-50 px-4 md:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <FiShoppingBag className="shrink-0 text-blue-400" size={19} />
          <p className="truncate text-sm font-semibold text-gray-800">{activeLink?.label || "Admin"}</p>
        </div>
        <button type="button" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((o) => !o)} className="flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-white">
          {mobileOpen ? <FiX size={19} /> : <FiMenu size={19} />}
        </button>
      </header>

      {mobileOpen && (
        <>
          <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-gray-900/20 md:hidden" />
          <aside aria-label="Mobile navigation" className="fixed inset-y-0 left-0 z-50 w-[min(19rem,86vw)] shadow-2xl md:hidden">
            <NavContent mobile />
          </aside>
        </>
      )}
    </>
  );
}

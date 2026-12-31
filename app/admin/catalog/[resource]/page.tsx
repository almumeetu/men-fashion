"use client";

import { useParams } from "next/navigation";
import CatalogManager from "@/components/admin/CatalogManager";

const validResources = new Set(["brands", "categories", "suppliers", "tags", "units"]);

export default function CatalogResourcePage() {
  const params = useParams<{ resource: string }>();
  const resource = Array.isArray(params.resource) ? params.resource[0] : params.resource;

  if (!validResources.has(resource)) {
    return <div className="p-8 text-sm text-gray-600">Catalog section not found.</div>;
  }

  return <CatalogManager resource={resource as "brands" | "categories" | "suppliers" | "tags" | "units"} />;
}

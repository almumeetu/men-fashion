"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const [authorized, setAuthorized] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const auth = sessionStorage.getItem("admin_auth");
    if (auth === "true") {
      setAuthorized(true);
    } else {
      router.replace("/admin");
    }
  }, [router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-[3px] border-orange-500/20 border-t-orange-500" />
          <p className="text-sm font-medium text-slate-600">Verifying access</p>
          <p className="mt-1 text-xs text-slate-400">Opening your workspace…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

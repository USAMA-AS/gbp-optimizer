"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useSession } from "next-auth/react";

const NAV_ITEMS: Array<{ href: string; label: string; adminOnly?: boolean }> = [
  { href: "/", label: "Dashboard" },
  { href: "/connect", label: "Connect" },
  { href: "/accounts", label: "Accounts" },
  { href: "/locations", label: "Locations" },
  { href: "/recommendations", label: "Recommendations" },
  { href: "/reviews", label: "Reviews" },
  { href: "/posts", label: "Posts" },
  { href: "/services", label: "Services" },
  { href: "/approvals", label: "Approvals" },
  { href: "/reports", label: "Reports" },
  { href: "/changelog", label: "Changelog" },
  { href: "/admin", label: "Admin", adminOnly: true },
  { href: "/settings", label: "Settings" },
];

export function NavShell() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const navItems = NAV_ITEMS.filter((i) => !i.adminOnly || isAdmin);

  return (
    <nav className="flex h-14 items-center border-b border-slate-200 bg-white px-4">
      <div className="flex flex-1 items-center gap-6">
        <Link
          href="/"
          className="text-lg font-semibold text-slate-900 transition-colors hover:text-slate-700"
        >
          GBP Optimizer
        </Link>
        <div className="flex gap-1">
          {navItems.map(({ href, label }) => {
            const isActive = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          Sign out
        </button>
      </div>
    </nav>
  );
}

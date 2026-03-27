import { NavShell } from "@/components/layout/nav-shell";

export const dynamic = "force-dynamic";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <NavShell />
      <main className="p-6">{children}</main>
    </div>
  );
}

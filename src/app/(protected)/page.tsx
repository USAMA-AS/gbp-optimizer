import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import { getUserContext } from "@/services/user-context";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(getAuthOptions());
  if (!session?.user?.id) redirect("/login");

  const context = await getUserContext(session.user.id);

  if (context.selectedLocationId) {
    redirect(`/locations/${context.selectedLocationId}`);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
      <div className="rounded-lg border border-slate-200 bg-white p-8">
        <p className="text-slate-700">
          Welcome to GBP Optimizer. Select a location to view its dashboard.
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <Link
            href="/locations"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Choose location
          </Link>
          <Link
            href="/accounts"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Manage accounts
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate-500">
          Connect Google and sync your Business Profiles from the{" "}
          <Link href="/connect" className="text-blue-600 hover:underline">
            Connect
          </Link>{" "}
          or{" "}
          <Link href="/accounts" className="text-blue-600 hover:underline">
            Accounts
          </Link>{" "}
          page.
        </p>
      </div>
    </div>
  );
}

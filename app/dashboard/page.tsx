import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/staff-page";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Dashboard | Chez Lina" };

export default async function DashboardPage() {
  await requireStaffPage();

  return (
    <main className="flex flex-col items-start gap-4 p-6">
      <h1>Dashboard</h1>
      <SignOutButton />
    </main>
  );
}

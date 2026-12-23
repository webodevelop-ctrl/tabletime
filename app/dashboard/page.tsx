import type { Metadata } from "next";
import { gutter, StaffHeader } from "@/components/staff-header";
import { isDay, today } from "@/lib/dates";
import { requireStaffPage } from "@/lib/staff-page";
import { cn } from "@/lib/utils";
import { DayView } from "./day-view";
import { Team } from "./team";

export const metadata: Metadata = { title: "Dashboard | Chez Lina" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  await requireStaffPage();
  const { date } = await searchParams;
  const now = today();

  return (
    <>
      <StaffHeader current="day" />
      <main className="pb-36 md:pb-24">
        <DayView date={isDay(date) ? date : now} today={now} />
        <section
          id="team"
          aria-labelledby="team-title"
          className={cn(gutter, "pt-28 md:pt-40")}
        >
          <Team />
        </section>
      </main>
    </>
  );
}

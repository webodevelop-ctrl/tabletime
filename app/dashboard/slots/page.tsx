import type { Metadata } from "next";
import { gutter, StaffHeader } from "@/components/staff-header";
import { requireStaffPage } from "@/lib/staff-page";
import { cn } from "@/lib/utils";
import { SeatsForm } from "./seats-form";

export const metadata: Metadata = { title: "Seats | Chez Lina" };

export default async function SlotsPage() {
  await requireStaffPage();

  return (
    <>
      <StaffHeader current="seats" />
      <main
        className={cn(
          gutter,
          "grid items-start gap-x-16 gap-y-8 pt-6 md:pt-10 lg:grid-cols-[22rem_minmax(0,1fr)] xl:gap-x-24",
        )}
      >
        <div className="grid gap-4 lg:sticky lg:top-28">
          <h1 className="display text-3xl md:text-4xl">Seats per slot</h1>
          <p className="max-w-[32rem] text-pretty">
            A change applies to every future date on that weekday. Bookings
            already made are kept. Set a slot to 0 to close it.
          </p>
        </div>
        <SeatsForm />
      </main>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { gutter } from "@/components/staff-header";
import { restaurant } from "@/lib/restaurant";
import { getSessionUserId } from "@/lib/staff-page";
import { cn } from "@/lib/utils";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign-in | Chez Lina" };

export default async function LoginPage() {
  if ((await getSessionUserId()) !== null) redirect("/dashboard");

  return (
    <div className="grid min-h-svh md:grid-cols-2">
      <div className={cn(gutter, "flex flex-col pb-12")}>
        <header className="flex h-14 items-center md:h-18">
          <Link
            href="/"
            className="inline-flex h-11 items-center text-xl font-extrabold tracking-tight text-primary font-stretch-expanded"
          >
            {restaurant.name}
          </Link>
        </header>
        <main className="w-full max-w-[26rem] pt-12 md:my-auto md:pt-0">
          <h1 className="display text-4xl lg:text-5xl">Staff sign-in</h1>
          <p className="mt-4 mb-10 text-lg">For the Chez Lina team only.</p>
          <LoginForm />
        </main>
      </div>
      <div className="relative hidden md:block">
        <Image
          src="/photos/kitchen-stove.jpg"
          alt="A cook lifting a ladle over a pan on the stove"
          fill
          sizes="50vw"
          className="object-cover"
        />
      </div>
    </div>
  );
}

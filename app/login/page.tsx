import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSessionUserId } from "@/lib/staff-page";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign-in | Chez Lina" };

export default async function LoginPage() {
  if ((await getSessionUserId()) !== null) redirect("/dashboard");

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>Staff sign-in</h1>
          </CardTitle>
          <CardDescription>For the Chez Lina team only.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type State = { email: string; error: string | null };

export function LoginForm() {
  const router = useRouter();

  async function signIn(_previous: State, form: FormData): Promise<State> {
    const email = String(form.get("email"));
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: form.get("password") }),
      });
      if (response.status >= 500) throw new Error("Server error");
      if (!response.ok) {
        const { error } = await response.json();
        return { email, error: error.message };
      }
    } catch {
      return { email, error: "Sign-in failed. Please try again." };
    }
    router.replace("/dashboard");
    return { email, error: null };
  }

  const [state, action, pending] = useActionState(signIn, {
    email: "",
    error: null,
  });

  return (
    <form action={action}>
      <FieldGroup>
        {state.error && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={state.email}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            required
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </FieldGroup>
    </form>
  );
}

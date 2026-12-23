"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "pending" | "failed">("idle");

  async function signOut() {
    setStatus("pending");
    try {
      const response = await fetch("/api/auth", { method: "DELETE" });
      // 401: the session had already ended.
      if (response.ok || response.status === 401) {
        router.replace("/login");
        // Drops the staff pages that the router keeps in memory.
        router.refresh();
        return;
      }
    } catch {
      // Reported below.
    }
    setStatus("failed");
  }

  return (
    <>
      <Button
        variant="ghost"
        className="px-0"
        onClick={signOut}
        disabled={status === "pending"}
      >
        Sign out
      </Button>
      {status === "failed" && (
        <Alert variant="destructive">
          <AlertDescription>
            Sign-out failed: you are still signed in. Please try again.
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}

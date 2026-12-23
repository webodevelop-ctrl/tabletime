"use client";

import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { checkFields, failure, request, RequestError } from "@/lib/staff-api";
import { SignOutButton } from "./sign-out-button";

type Member = { id: number; name: string; email: string };

const PASSWORD_HINT = "8 to 128 characters.";
const PASSWORD_PATTERN = ".{8,128}";

export function Team() {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setMembers(await request<Member[]>("/api/users"));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is only set once the server has answered
    void load();
  }, [load]);

  return (
    <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[22rem_minmax(0,1fr)] xl:gap-x-24">
      <h2 id="team-title" className="display text-3xl md:text-4xl">
        Team
      </h2>
      <div className="grid max-w-[40rem] gap-y-10">
        {members ? (
          <ul role="list" className="grid gap-y-5">
            {members.map(({ id, name, email }) => (
              <li key={id}>
                <p className="text-xl font-bold wrap-anywhere">{name}</p>
                <p className="wrap-anywhere text-muted-foreground">{email}</p>
              </li>
            ))}
          </ul>
        ) : failed ? (
          <div className="grid justify-items-start gap-3">
            <p role="alert" className="font-semibold text-destructive">
              The team can’t be loaded.
            </p>
            <Button variant="secondary" onClick={load}>
              Try again
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground">Loading the team…</p>
        )}

        <div className="grid gap-y-2">
          <Disclosure title="Add a teammate">
            <AddMember onAdded={load} />
          </Disclosure>
          <Disclosure title="Change your password">
            <ChangePassword />
          </Disclosure>
        </div>

        <div className="md:hidden">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}

function Disclosure({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group">
      <summary className="flex min-h-13 w-fit cursor-pointer list-none items-center gap-3 text-lg font-bold underline-offset-[0.3em] hover:text-primary hover:underline [&::-webkit-details-marker]:hidden">
        <Plus
          aria-hidden
          className="size-5 transition-transform duration-200 group-open:rotate-45"
        />
        {title}
      </summary>
      <div className="max-w-[26rem] pt-3 pb-8">{children}</div>
    </details>
  );
}

/** A form that checks its fields, saves, then empties itself. */
function useForm(
  messages: Record<string, string>,
  save: (form: FormData) => Promise<string>,
  explain: (error: RequestError) => Record<string, string> | null,
) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = checkFields(form, messages);
    setErrors(found);
    setDone("");
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      setDone(await save(new FormData(form)));
      form.reset();
    } catch (error) {
      setErrors(
        (error instanceof RequestError && explain(error)) || {
          form: failure(error),
        },
      );
    } finally {
      setSaving(false);
    }
  }

  const result = (
    <>
      {errors.form && (
        <p role="alert" className="font-semibold text-destructive">
          {errors.form}
        </p>
      )}
      <p role="status" className="font-semibold empty:hidden">
        {done}
      </p>
    </>
  );
  return { errors, saving, onSubmit, result };
}

function AddMember({ onAdded }: { onAdded: () => void }) {
  const { errors, saving, onSubmit, result } = useForm(
    {
      name: "Enter a name.",
      email: "Enter a full email address.",
      password: "Use 8 to 128 characters.",
    },
    async (form) => {
      const { name } = await request<Member>("/api/users", "POST", {
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      });
      onAdded();
      return `${name} can now sign in.`;
    },
    ({ status }) =>
      status === 409 ? { email: "A teammate already uses this email." } : null,
  );

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6">
      <TextField
        label="Name"
        name="name"
        autoComplete="off"
        maxLength={100}
        pattern=".*\S.*"
        required
        error={errors.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="off"
        maxLength={254}
        required
        error={errors.email}
      />
      <TextField
        label="Initial password"
        name="password"
        type="password"
        autoComplete="new-password"
        maxLength={128}
        pattern={PASSWORD_PATTERN}
        required
        hint={`${PASSWORD_HINT} They can change it once signed in.`}
        error={errors.password}
      />
      {result}
      <Button type="submit" disabled={saving} className="justify-self-start">
        {saving ? "Adding…" : "Add teammate"}
      </Button>
    </form>
  );
}

function ChangePassword() {
  const { errors, saving, onSubmit, result } = useForm(
    {
      currentPassword: "Enter your current password.",
      newPassword: "Use 8 to 128 characters.",
    },
    async (form) => {
      await request("/api/users/me", "PATCH", {
        currentPassword: form.get("currentPassword"),
        newPassword: form.get("newPassword"),
      });
      return "Your password is changed.";
    },
    // The new password is already checked, so a 400 is about the current one.
    ({ status }) =>
      status === 400
        ? { currentPassword: "This isn’t your current password." }
        : null,
  );

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6">
      <TextField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        maxLength={128}
        required
        error={errors.currentPassword}
      />
      <TextField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        maxLength={128}
        pattern={PASSWORD_PATTERN}
        required
        hint={PASSWORD_HINT}
        error={errors.newPassword}
      />
      {result}
      <Button type="submit" disabled={saving} className="justify-self-start">
        {saving ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}

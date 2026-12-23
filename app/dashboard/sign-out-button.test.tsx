// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SignOutButton } from "./sign-out-button";

const { router } = vi.hoisted(() => ({
  router: { replace: vi.fn(), refresh: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function signOut(status: number) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status })),
  );
  render(<SignOutButton />);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each([204, 401])("opens the sign-in page after a %i", async (status) => {
  signOut(status);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
});

it("says so when sign-out fails", async () => {
  signOut(500);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "still signed in",
  );
  expect(router.replace).not.toHaveBeenCalled();
});

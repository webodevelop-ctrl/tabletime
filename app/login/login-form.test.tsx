// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  replace.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function submit() {
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "lina@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "a password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

it("opens the dashboard after signing in", async () => {
  fetchMock.mockResolvedValue(Response.json({}));
  submit();

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    email: "lina@example.com",
    password: "a password",
  });
});

it("shows the error and keeps the email", async () => {
  fetchMock.mockResolvedValue(
    Response.json({ error: { message: "Not correct" } }, { status: 401 }),
  );
  submit();

  expect((await screen.findByRole("alert")).textContent).toBe("Not correct");
  expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe(
    "lina@example.com",
  );
  expect(replace).not.toHaveBeenCalled();
});

it("says so when the server can't be reached", async () => {
  fetchMock.mockRejectedValue(new TypeError("network"));
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("failed");
});

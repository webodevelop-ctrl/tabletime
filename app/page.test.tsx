// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { today } from "@/lib/dates";
import { openDayFrom } from "@/lib/day";
import { highlights, menu } from "@/lib/menu";
import HomePage from "./page";

beforeEach(() => {
  render(<HomePage />);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("invites to book, under the restaurant name", () => {
  expect(
    screen.getByRole("heading", { level: 1, name: "Book your table online" }),
  ).toBeTruthy();
  expect(
    within(screen.getByRole("banner")).getByRole("link", { name: "Chez Lina" }),
  ).toBeTruthy();
});

it("sends the first choices to the booking page: two, the next open day, 20:00", () => {
  const form = screen
    .getByRole("button", { name: "Book a table" })
    .closest("form")!;
  expect(form.method).toBe("get");
  expect(form.getAttribute("action")).toBe("/book");
  expect(Object.fromEntries(new FormData(form))).toEqual({
    guests: "2",
    date: openDayFrom(today()),
    time: "20:00",
  });
});

it.each([
  ["Today", "an open day", "2026-12-23T12:00:00Z"],
  ["Tue 29 Dec", "a closed day", "2026-12-27T12:00:00Z"],
])("offers %s first on %s", (label, _, now) => {
  cleanup();
  vi.setSystemTime(now);
  render(<HomePage />);
  const day = screen.getByLabelText<HTMLSelectElement>("Day");
  expect(day.selectedOptions[0].textContent).toBe(label);
});

it("lists every dish with its price", () => {
  const section = within(screen.getByRole("region", { name: "Menu" }));
  for (const { name, price } of Object.values(menu).flat()) {
    const dish = section.getByText(name).closest("li");
    expect(dish?.textContent).toContain(`€${price}`);
  }
});

it("introduces the restaurant with dishes that are on the menu", () => {
  const names = Object.values(menu)
    .flat()
    .map(({ name }) => name.toLowerCase());
  for (const dish of highlights) expect(names).toContain(dish.toLowerCase());
});

it("says whether the restaurant is open", () => {
  expect(
    screen.getByText(/^(Open today, last table|Closed .* open again)/),
  ).toBeTruthy();
});

it("links the address to a map, and staff to the sign-in page", () => {
  const map = screen.getByRole("link", { name: /12 rue de l’Exemple.*map/ });
  expect(map.getAttribute("href")).toContain("google.com/maps");
  const staff = screen.getByRole("link", { name: "Staff sign-in" });
  expect(staff.getAttribute("href")).toBe("/login");
});

it("shows the bookable times, the closed days and the address", () => {
  const section = within(
    screen.getByRole("region", { name: "Open Tuesday to Saturday" }),
  );
  const times = section.getAllByRole("listitem").map((li) => li.textContent);
  expect(times).toEqual([
    "12:00",
    "12:30",
    "13:00",
    "13:30",
    "19:30",
    "20:00",
    "20:30",
    "21:00",
  ]);
  expect(section.getByText("Closed Sunday and Monday")).toBeTruthy();
  expect(section.getByText(/75000 Paris/)).toBeTruthy();
});

it("sends every booking link to the booking page", () => {
  const links = screen.getAllByRole("link", { name: "Book a table" });
  for (const link of links) expect(link.getAttribute("href")).toBe("/book");
});

it("makes every phone number a tap-to-call link", () => {
  const links = screen.getAllByRole("link", { name: /01 99 00 12 34/ });
  for (const link of links) {
    expect(link.getAttribute("href")).toBe("tel:+33199001234");
  }
});

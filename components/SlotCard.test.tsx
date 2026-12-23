// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SlotCard, type SlotCardBooking } from "./SlotCard";

const booked: SlotCardBooking = {
  id: 1,
  reference: "ABC234",
  date: "2026-12-23",
  time: "20:00",
  name: "Camille Example",
  partySize: 4,
  phone: "01 99 00 00 01",
  email: "camille@example.com",
  status: "booked",
  source: "online",
  emailFailed: false,
  actions: ["arrived", "no_show", "cancelled"],
};
const cancelled: SlotCardBooking = {
  ...booked,
  id: 2,
  reference: "DEF567",
  name: "Sam Example",
  partySize: 1,
  email: null,
  status: "cancelled",
  source: "phone",
  actions: [],
};

function renderCard(bookings: SlotCardBooking[]) {
  const onAction = vi.fn();
  render(
    <SlotCard
      time="20:00"
      taken={4}
      capacity={10}
      bookings={bookings}
      onAction={onAction}
    />,
  );
  return onAction;
}

function click(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

afterEach(cleanup);

it("shows the time, the gauge and each booking", () => {
  renderCard([booked, cancelled]);

  expect(screen.getByRole("heading", { name: "20:00" })).toBeTruthy();
  expect(screen.getByText("4 of 10 seats taken")).toBeTruthy();

  const [first, second] = screen.getAllByRole("listitem");
  for (const text of [
    "Camille Example",
    "4 guests",
    "Booked",
    "Online, ABC234",
    "camille@example.com",
  ]) {
    expect(within(first).getByText(text)).toBeTruthy();
  }
  expect(
    within(first)
      .getByRole("link", { name: "01 99 00 00 01" })
      .getAttribute("href"),
  ).toBe("tel:0199000001");
  expect(within(second).getByText("Cancelled")).toBeTruthy();
  expect(within(second).getByText("1 guest")).toBeTruthy();
  expect(within(second).queryByRole("button")).toBeNull();
});

it.each([
  ["Arrived", "arrived"],
  ["No-show", "no_show"],
])("reports a click on %s", (label, action) => {
  const onAction = renderCard([booked]);
  click(`${label}: Camille Example, ABC234`);
  expect(onAction).toHaveBeenCalledExactlyOnceWith(1, action);
});

it("cancels only after a confirmation", () => {
  const onAction = renderCard([booked]);
  click("Cancel: Camille Example, ABC234");
  click("Keep booking");
  expect(onAction).not.toHaveBeenCalled();

  click("Cancel: Camille Example, ABC234");
  click("Cancel booking");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(1, "cancelled");
});

it("keeps Arrived and No-show in place, whatever the status", () => {
  renderCard([
    booked,
    { ...booked, id: 3, status: "arrived", actions: ["no_show", "booked"] },
  ]);
  const labels = screen.getAllByRole("listitem").map((row) =>
    within(row)
      .getAllByRole("button")
      .map((button) => button.textContent),
  );
  expect(labels).toEqual([
    ["Arrived", "No-show", "Cancel"],
    ["Arrived", "No-show", "Undo"],
  ]);
  const current = screen.getByRole<HTMLButtonElement>("button", {
    pressed: true,
  });
  expect(current.textContent).toBe("Arrived");
  expect(current.disabled).toBe(true);
});

it("warns when an email to the guest failed", () => {
  renderCard([booked, { ...booked, id: 3, emailFailed: true }]);
  const [first, second] = screen.getAllByRole("listitem");
  expect(within(first).queryByText(/email to this guest failed/)).toBeNull();
  expect(within(second).getByText(/email to this guest failed/)).toBeTruthy();
});

it("blocks a booking being saved, and shows why a change failed", () => {
  renderCard([{ ...booked, pending: true, error: "Not saved" }]);
  for (const button of screen.getAllByRole<HTMLButtonElement>("button")) {
    expect(button.disabled).toBe(true);
  }
  expect(screen.getByRole("alert").textContent).toBe("Not saved");
});

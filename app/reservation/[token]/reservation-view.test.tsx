// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { GuestReservation } from "@/lib/guest-reservation";
import { ReservationView } from "./reservation-view";

const booked: GuestReservation = {
  reference: "ABC234",
  date: "2027-01-06",
  time: "20:30",
  partySize: 2,
  name: "Ada",
  status: "booked",
  cancellable: true,
};
const cancelled: GuestReservation = {
  ...booked,
  status: "cancelled",
  cancellable: false,
};
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const show = (initial: GuestReservation) =>
  render(<ReservationView token="secret" initial={initial} />);
const button = () => screen.queryByRole("button", { name: "Cancel booking" });

it("cancels only when the button is pressed", async () => {
  fetchMock.mockResolvedValue(Response.json(cancelled));
  show(booked);
  expect(screen.getByText("ABC234")).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();

  fireEvent.click(button()!);
  const title = await screen.findByRole("heading", {
    name: "Your reservation is cancelled",
  });
  expect(document.activeElement).toBe(title);
  expect(fetchMock.mock.calls[0][0]).toBe(
    "/api/reservations/token/secret/cancel",
  );
  expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  expect(button()).toBeNull();
});

it("offers no button once the booking can't be cancelled", () => {
  show({ ...booked, cancellable: false });
  expect(button()).toBeNull();
  expect(screen.getByText(/can’t be cancelled online any more/)).toBeTruthy();
});

it("notices a booking that was already cancelled", async () => {
  fetchMock
    .mockRejectedValueOnce(new TypeError("network"))
    .mockResolvedValueOnce(Response.json(cancelled));
  show(booked);
  fireEvent.click(button()!);
  expect(
    await screen.findByRole("heading", {
      name: "Your reservation is cancelled",
    }),
  ).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("says so when the booking isn't cancelled", async () => {
  fetchMock.mockRejectedValue(new TypeError("network"));
  show(booked);
  fireEvent.click(button()!);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Not cancelled",
  );
  expect(button()).toBeTruthy();
});

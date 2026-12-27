// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Booking } from "./booking";

const TODAY = "2030-01-09"; // a Wednesday
const fetchMock = vi.fn();
let slots: { time: string; remaining: number }[];
let answer: () => Response | Promise<Response>;

beforeEach(() => {
  slots = [
    { time: "12:00", remaining: 0 },
    { time: "19:30", remaining: 2 },
    { time: "20:00", remaining: 10 },
  ];
  answer = () => Response.json({}, { status: 500 });
  fetchMock.mockReset();
  fetchMock.mockImplementation((path: string) =>
    path.startsWith("/api/availability")
      ? Promise.resolve(Response.json(slots))
      : Promise.resolve().then(answer),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", vi.fn());
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const radio = (name: string | RegExp) =>
  screen.getByRole<HTMLInputElement>("radio", { name });
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const submit = () =>
  fireEvent.click(
    screen.getAllByRole("button", { name: "Book this table" })[0],
  );

async function choose(party: string, time?: string) {
  render(<Booking today={TODAY} />);
  fireEvent.click(radio(party));
  fireEvent.click(radio("Thursday 10 January"));
  await screen.findByRole("radio", { name: /20:00/ });
  if (time) fireEvent.click(radio(time));
}

function enterDetails() {
  for (const [label, value] of [
    ["Name", " Camille "],
    ["Email", "camille@example.com"],
    ["Phone", "01 99 00 00 01"],
  ]) {
    fireEvent.change(field(label), { target: { value } });
  }
}

it("offers only open days, from today to 60 days ahead", () => {
  render(<Booking today={TODAY} />);
  expect(radio("Wednesday 9 January")).toBeTruthy();
  expect(screen.queryByRole("radio", { name: /Sunday|Monday/ })).toBeNull();
  expect(screen.queryByRole("radio", { name: "Tuesday 8 January" })).toBeNull();

  const next = screen.getByRole<HTMLButtonElement>("button", {
    name: "Next month",
  });
  while (!next.disabled) fireEvent.click(next);
  expect(radio("Saturday 9 March")).toBeTruthy();
  // 60 days ahead is Sunday 10 March.
  expect(screen.queryByRole("radio", { name: "Tuesday 12 March" })).toBeNull();
});

it("opens with the choices made on the home page", async () => {
  const wanted = { guests: "2", date: "2030-02-01", time: "20:00" };
  render(<Booking today={TODAY} wanted={wanted} />);
  expect(radio("2 guests").checked).toBe(true);
  expect(radio("Friday 1 February").checked).toBe(true);
  await screen.findByRole("radio", { name: "20:00" });
  expect(radio("20:00").checked).toBe(true);
});

it("doesn't choose a time from the home page without enough seats", async () => {
  slots[2].remaining = 1;
  const wanted = { guests: "2", date: "2030-01-10", time: "20:00" };
  render(<Booking today={TODAY} wanted={wanted} />);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "There aren’t enough seats at 20:00 for 2 guests",
  );
  expect(radio(/20:00.*1 left/).checked).toBe(false);
});

it.each([
  { guests: "9", date: "2030-01-08", time: "03:00" }, // yesterday
  { guests: "0", date: "2030-01-13", time: "" }, // a Sunday
  { guests: "two", date: "2030-03-12", time: "20:00" }, // 62 days ahead
  { guests: ["2", "3"], date: ["2030-01-10", "2030-01-11"] },
])("ignores choices that can't be booked: %o", (wanted) => {
  render(<Booking today={TODAY} wanted={wanted} />);
  for (const choice of screen.getAllByRole<HTMLInputElement>("radio")) {
    expect(choice.checked).toBe(false);
  }
  expect(screen.getByText("Choose a day to see its times.")).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("shows but disables the times without enough seats", async () => {
  await choose("3 guests");
  expect(radio(/12:00.*Full/).disabled).toBe(true);
  expect(radio(/19:30.*2 left/).disabled).toBe(true);
  expect(radio("20:00").disabled).toBe(false);

  fireEvent.click(radio("2 guests"));
  expect(radio("19:30").disabled).toBe(false);
});

it("books, then shows the details and the reference", async () => {
  await choose("2 guests", "20:00");
  enterDetails();
  answer = () =>
    Response.json(
      {
        date: "2030-01-10",
        time: "20:00",
        partySize: 2,
        name: "Camille",
        reference: "ABC234",
        email: "camille@example.com",
      },
      { status: 201 },
    );
  submit();

  const title = await screen.findByRole("heading", {
    name: "Your table is booked",
  });
  expect(document.activeElement).toBe(title);
  expect(screen.getByText("ABC234")).toBeTruthy();
  expect(screen.getByText("camille@example.com")).toBeTruthy();
  expect(screen.getByText("Thursday 10 January")).toBeTruthy();
  expect(screen.getByText("20:00")).toBeTruthy();
  expect(
    screen
      .getByRole("link", { name: "Back to the home page" })
      .getAttribute("href"),
  ).toBe("/");
  const [path, options] = fetchMock.mock.lastCall!;
  expect(path).toBe("/api/reservations");
  expect(JSON.parse(options.body)).toEqual({
    date: "2030-01-10",
    time: "20:00",
    partySize: 2,
    name: "Camille",
    email: "camille@example.com",
    phone: "01 99 00 00 01",
  });
});

it("refreshes the times and keeps the details when the slot fills", async () => {
  await choose("2 guests", "20:00");
  enterDetails();
  answer = () => {
    slots[2].remaining = 0;
    return Response.json({ error: { message: "Full" } }, { status: 409 });
  };
  submit();

  expect((await screen.findByRole("alert")).textContent).toContain(
    "20:00 has just been taken",
  );
  await waitFor(() => expect(radio(/20:00.*Full/).disabled).toBe(true));
  expect(field("Name").value).toBe(" Camille ");
  expect(field("Phone").value).toBe("01 99 00 00 01");
  expect(radio("2 guests").checked).toBe(true);
});

it("asks for what is missing, without sending anything", async () => {
  render(<Booking today={TODAY} />);
  submit();
  for (const message of [
    "Choose the number of guests.",
    "Choose a day.",
    "Choose a time.",
    "Enter your name.",
  ]) {
    expect(screen.getByText(message)).toBeTruthy();
  }
  expect(document.activeElement).toBe(
    screen.getByRole("group", { name: "Guests" }),
  );
  expect(fetchMock).not.toHaveBeenCalled();

  fireEvent.input(field("Name"), { target: { value: "Camille" } });
  expect(screen.queryByText("Enter your name.")).toBeNull();
  expect(screen.getByText("Choose a day.")).toBeTruthy();
});

it("warns that the table may be booked when no answer comes", async () => {
  await choose("2 guests", "20:00");
  enterDetails();
  answer = () => Promise.reject(new TypeError("network"));
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain(
    "may already be booked",
  );
  expect(field("Name").value).toBe(" Camille ");
});

it("lets the guest try again when the times can't be loaded", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("network"));
  render(<Booking today={TODAY} />);
  fireEvent.click(radio("Thursday 10 January"));
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("radio", { name: "20:00" })).toBeTruthy();
});

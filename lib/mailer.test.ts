import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sendCancellation, sendConfirmation } from "./mailer";
import type { Reservation } from "./reservations";

const { query, createTransport, sendMail } = vi.hoisted(() => ({
  query: vi.fn(),
  createTransport: vi.fn(),
  sendMail: vi.fn(),
}));
vi.mock("./db", () => ({ getPool: () => ({ query }) }));
vi.mock("nodemailer", () => ({ createTransport }));

const reservation: Reservation = {
  id: 5,
  reference: "ABC234",
  date: "2027-01-06",
  time: "20:30",
  partySize: 2,
  name: "Buy now at evil.example",
  email: "ada@example.com",
  phone: "01 99 00 00 01",
  status: "booked",
  source: "online",
  emailFailed: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  query.mockReset().mockResolvedValue({ rows: [] });
  sendMail.mockReset().mockResolvedValue({});
  createTransport.mockReset().mockReturnValue({ sendMail });
  vi.stubEnv("SMTP_HOST", "mail.example.com");
  vi.stubEnv("SMTP_PORT", "1025");
  vi.stubEnv("SMTP_USER", "");
  vi.stubEnv("SMTP_FROM", "Chez Lina <hello@example.com>");
  vi.stubEnv("SITE_URL", "https://chezlina.example");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("sends the confirmation with the details and the private link", async () => {
  await sendConfirmation(reservation, "secret-token");

  const mail = sendMail.mock.lastCall![0];
  expect(mail.subject).toBe(
    "[Chez Lina] Your table on Wednesday 6 January at 20:30",
  );
  expect(mail.from).toBe("Chez Lina <hello@example.com>");
  expect(mail.to).toEqual({ name: "", address: "ada@example.com" });
  for (const content of [mail.text, mail.html]) {
    for (const part of [
      "Wednesday 6 January",
      "20:30",
      "2 guests",
      "ABC234",
      "12 rue de l’Exemple, 75000 Paris",
      "01 99 00 12 34",
      "https://chezlina.example/reservation/secret-token",
    ]) {
      expect(content).toContain(part);
    }
    expect(content).not.toContain("evil.example");
  }
  expect(query).not.toHaveBeenCalled();
});

it("sends the cancellation without a link", async () => {
  await sendCancellation(reservation);
  const mail = sendMail.mock.lastCall![0];
  expect(mail.subject).toBe("[Chez Lina] Your reservation is canceled");
  expect(mail.text).toContain("ABC234");
  expect(mail.text).not.toContain("/reservation/");
});

it.each([
  ["1025", "", { secure: false, auth: undefined }],
  ["465", "lina", { secure: true, auth: { user: "lina", pass: "secret" } }],
])("uses port %s with the user '%s'", async (port, user, expected) => {
  vi.stubEnv("SMTP_PORT", port);
  vi.stubEnv("SMTP_USER", user);
  vi.stubEnv("SMTP_PASSWORD", "secret");
  await sendCancellation(reservation);
  expect(createTransport.mock.lastCall![0]).toMatchObject({
    host: "mail.example.com",
    port: Number(port),
    ...expected,
  });
});

it.each(["SMTP_HOST", "SMTP_FROM"])(
  "writes the email to the log without %s",
  async (name) => {
    vi.stubEnv(name, "");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendConfirmation(reservation, "secret-token");

    expect(createTransport).not.toHaveBeenCalled();
    expect(info.mock.lastCall![0]).toContain("Your table on Wednesday");
    expect(info.mock.lastCall![0]).toContain("/reservation/secret-token");
  },
);

it("flags the booking when the mail server fails, without throwing", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  sendMail.mockRejectedValue(new Error("Connection refused"));
  query.mockRejectedValue(new Error("Database down"));
  await sendConfirmation(reservation, "secret-token");

  expect(query.mock.lastCall![0]).toContain("email_failed = true");
  expect(query.mock.lastCall![1]).toEqual([5]);
  expect(error).toHaveBeenCalledTimes(2);
});

it("sends nothing without an address", async () => {
  await sendCancellation({ ...reservation, email: null });
  expect(createTransport).not.toHaveBeenCalled();
});

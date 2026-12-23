import { createTransport } from "nodemailer";
import { getPool } from "./db";
import { formatDay, guests } from "./day";
import type { Reservation } from "./reservations";
import { restaurant } from "./restaurant";

type Message = { subject: string; text: string; html: string };

/** Sends the booking's details, with the private link that can cancel it. */
export async function sendConfirmation(
  reservation: Reservation,
  token: string,
): Promise<void> {
  const link = new URL(
    `/reservation/${token}`,
    process.env.SITE_URL || "http://localhost:3000",
  ).href;
  await deliver(reservation, {
    subject: `[${restaurant.name}] Your table on ${formatDay(reservation.date)} at ${reservation.time}`,
    ...body({
      title: "Your table is booked",
      facts: [
        ...facts(reservation),
        ["Address", `${restaurant.street}, ${restaurant.city}`],
        ["Phone", restaurant.phone.label],
      ],
      note: "See or cancel your reservation:",
      link,
    }),
  });
}

export async function sendCancellation(
  reservation: Reservation,
): Promise<void> {
  await deliver(reservation, {
    subject: `[${restaurant.name}] Your reservation is canceled`,
    ...body({
      title: "Your reservation is canceled",
      facts: facts(reservation),
      note: `Any questions? Call us on ${restaurant.phone.label}.`,
    }),
  });
}

function facts(reservation: Reservation): [string, string][] {
  return [
    ["Date", formatDay(reservation.date)],
    ["Time", reservation.time],
    ["Party", guests(reservation.partySize)],
    ["Reference", reservation.reference],
  ];
}

/**
 * The same content as text and as HTML. It never repeats what the guest typed:
 * anyone can book with someone else's address, and the name could be an advert.
 */
function body({
  title,
  facts,
  note,
  link,
}: {
  title: string;
  facts: [string, string][];
  note: string;
  link?: string;
}): Pick<Message, "text" | "html"> {
  const text = [
    title,
    facts.map(([label, value]) => `${label}: ${value}`).join("\n"),
    link ? `${note}\n${link}` : note,
    restaurant.name,
  ].join("\n\n");

  const rows = facts
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 24px 4px 0">${label}</td><td style="padding:4px 0;font-weight:bold">${value}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#ffffff;color:#0a0a0a;font:16px/1.5 Arial,sans-serif">
<p style="margin:0;color:#1230f5;font-size:20px;font-weight:bold">${restaurant.name}</p>
<h1 style="margin:24px 0;font-size:28px;line-height:1.2">${title}</h1>
<table role="presentation" cellspacing="0" cellpadding="0" style="font-size:16px">${rows}</table>
<p style="margin:24px 0 12px">${note}</p>${
    link
      ? `
<p style="margin:0"><a href="${link}" style="display:inline-block;padding:14px 24px;background:#1230f5;color:#ffffff;font-weight:bold;text-decoration:none">See your reservation</a></p>`
      : ""
  }
</body></html>`;
  return { text, html };
}

/** Never throws: the booking stands, and staff see that the email failed. */
async function deliver(
  { id, reference, email }: Reservation,
  message: Message,
): Promise<void> {
  if (!email) return;
  try {
    await send(email, message);
  } catch (error) {
    console.error(`Email for booking ${reference} failed:`, error);
    await getPool()
      .query("UPDATE reservations SET email_failed = true WHERE id = $1", [id])
      .catch((flagError) =>
        console.error(`Booking ${reference} couldn't be flagged:`, flagError),
      );
  }
}

/** Sends over SMTP, or writes the email to the log when SMTP isn't set up. */
async function send(email: string, message: Message): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } =
    process.env;
  if (!SMTP_HOST || !SMTP_FROM) {
    console.info(
      `Email not sent: SMTP_HOST and SMTP_FROM aren't both set.\nTo: ${email}\nSubject: ${message.subject}\n\n${message.text}`,
    );
    return;
  }

  const port = Number(SMTP_PORT) || 587;
  const transport = createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  await transport.sendMail({
    from: SMTP_FROM,
    // An object, not text: a comma in the address can't add a recipient.
    to: { name: "", address: email },
    ...message,
  });
}

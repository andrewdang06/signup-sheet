import { render } from "@react-email/render";

import { ReminderDigestEmail } from "@/emails/reminder-digest-email";
import { ReminderDueEmail } from "@/emails/reminder-due-email";
import { env } from "@/lib/env";
import { getResend } from "@/lib/email/resend";

export async function sendReminderDueEmail({
  to,
  restaurantName,
  reminderTitle,
  locationName,
  dueAt,
}: {
  to: string;
  restaurantName: string;
  reminderTitle: string;
  locationName: string;
  dueAt: string;
}) {
  const resend = getResend();

  await resend.emails.send({
    from: env.resendFromEmail,
    to,
    subject: `${reminderTitle} is due`,
    html: await render(
      <ReminderDueEmail dueAt={dueAt} locationName={locationName} reminderTitle={reminderTitle} restaurantName={restaurantName} />,
    ),
  });
}

export async function sendReminderDigestEmail({
  to,
  restaurantName,
  recipientName,
  dueSoonCount,
  overdueCount,
  items,
}: {
  to: string;
  restaurantName: string;
  recipientName: string;
  dueSoonCount: number;
  overdueCount: number;
  items: Array<{ title: string; locationName: string; dueAt: string; status: string }>;
}) {
  const resend = getResend();

  await resend.emails.send({
    from: env.resendFromEmail,
    to,
    subject: `${restaurantName} reminder digest`,
    html: await render(
      <ReminderDigestEmail
        dueSoonCount={dueSoonCount}
        items={items}
        overdueCount={overdueCount}
        recipientName={recipientName}
        restaurantName={restaurantName}
      />,
    ),
  });
}

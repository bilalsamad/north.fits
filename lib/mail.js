import 'server-only';
import nodemailer from 'nodemailer';

export const OWNER_EMAIL = 'salels.northfits@gmail.com';

let transport;

export function mailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export async function sendOwnerMail({ subject, text, attachments, messageId }) {
  if (!mailConfigured()) throw new Error('SMTP is not configured');
  const port = Number(process.env.SMTP_PORT || 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 12000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  await transport.sendMail({
    from: { name: 'North Fits', address: process.env.SMTP_USER },
    to: OWNER_EMAIL,
    subject,
    text,
    attachments,
    messageId,
  });
}

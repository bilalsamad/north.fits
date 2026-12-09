import { timingSafeEqual } from 'node:crypto';
import { flushOrderEmails } from '../../../../lib/order-email';

export const maxDuration = 60;

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  const auth = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + (secret || ''));
  if (!secret || auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    return new Response(null, { status: 401 });
  }
  return Response.json({ sent: await flushOrderEmails() });
}

import { sendAdminCode } from '../../../../lib/admin-session';
import { jsonError, sameOrigin } from '../../../../lib/http';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  const input = await request.json().catch(() => null);
  try {
    const status = await sendAdminCode(input?.email);
    if (status === 'ok') return Response.json({ ok: true });
    if (status === 'limited') return jsonError('Please wait before requesting another code.', 429);
    if (status === 'denied') return jsonError('This email is not authorized for admin access.', 403);
    return jsonError('Admin email verification is not configured.', 503);
  } catch {
    return jsonError('Could not send the sign-in code. Try again later.', 503);
  }
}

import { verifyAdminCode } from '../../../../lib/admin-session';
import { jsonError, sameOrigin } from '../../../../lib/http';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  const input = await request.json().catch(() => null);
  try {
    const status = await verifyAdminCode(input?.email, input?.code, request);
    if (status === 'ok') return Response.json({ ok: true });
    if (status === 'denied') return jsonError('Invalid or expired code. Request a new one if needed.', 401);
    return jsonError('Admin email verification is not configured.', 503);
  } catch {
    return jsonError('Could not verify the code. Try again later.', 503);
  }
}

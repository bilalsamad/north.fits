import { createAdminSession } from '../../../../lib/admin-session';
import { jsonError, sameOrigin } from '../../../../lib/http';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  const data = await request.json().catch(() => null);
  try {
    const status = await createAdminSession(data?.password, request);
    if (status === 'ok') return Response.json({ ok: true });
    if (status === 'unconfigured') return jsonError('Admin is not configured.', 503);
    if (status === 'limited') return jsonError('Too many attempts. Try again later.', 429);
    return jsonError('Invalid password.', 401);
  } catch {
    return jsonError('Could not sign in. Try again later.', 503);
  }
}

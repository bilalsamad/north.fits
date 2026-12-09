import { clearAdminSession } from '../../../../lib/admin-session';
import { jsonError, sameOrigin } from '../../../../lib/http';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  await clearAdminSession();
  return Response.json({ ok: true });
}

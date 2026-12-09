import 'server-only';

export function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('host');
  const allowed = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : null;
  return origin === allowed || origin === new URL(request.url).origin
    || origin === 'https://' + host || origin === 'http://' + host;
}

export function boundedString(value, min, max) {
  if (typeof value !== 'string') throw new Error('Enter valid text.');
  const text = value.trim();
  if (text.length < min || text.length > max) throw new Error('Check the required fields and text lengths.');
  return text;
}

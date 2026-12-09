import 'server-only';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { database, hasDatabase } from './db';

const COOKIE = 'nf_admin';
const SESSION_DURATION = 8 * 60 * 60;
const hash = value => createHash('sha256').update(value).digest();

export function adminConfigured() {
  return hasDatabase() && (process.env.ADMIN_PASSWORD?.length ?? 0) >= 12
    && (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32;
}

function signature(payload) {
  return createHmac('sha256', process.env.ADMIN_SESSION_SECRET).update(payload).digest('base64url');
}

export async function createAdminSession(password, request) {
  if (!adminConfigured()) return 'unconfigured';
  const window = Math.floor(Date.now() / 900000);
  const client = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local';
  const attempts = (await database()).collection('admin_login_attempts');
  await attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const counter = await attempts.findOneAndUpdate(
    { _id: hash(window + ':' + client).toString('hex') },
    { $inc: { attempts: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * 900000) } },
    { upsert: true, returnDocument: 'after' },
  );
  if (counter.attempts > 10) return 'limited';
  if (typeof password !== 'string' || password.length > 1024 || !timingSafeEqual(hash(password), hash(process.env.ADMIN_PASSWORD))) {
    return 'denied';
  }
  const payload = Math.floor(Date.now() / 1000 + SESSION_DURATION) + '.' + randomBytes(24).toString('base64url');
  (await cookies()).set(COOKIE, payload + '.' + signature(payload), {
    httpOnly: true, sameSite: 'strict', secure: new URL(request.url).protocol === 'https:' || process.env.SITE_URL?.startsWith('https:') === true,
    path: '/', maxAge: SESSION_DURATION,
  });
  return 'ok';
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 150) return false;
  const [expires, nonce, proof, excess] = token.split('.');
  if (!/^\d+$/.test(expires) || !nonce || !proof || excess !== undefined || Number(expires) <= Date.now() / 1000) return false;
  return timingSafeEqual(hash(proof), hash(signature(expires + '.' + nonce)));
}

export async function clearAdminSession() {
  (await cookies()).delete(COOKIE);
}

import 'server-only';
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { cookies } from 'next/headers';
import { database, hasDatabase } from './db';
import { mailConfigured, OWNER_EMAIL, sendOwnerMail } from './mail';

const COOKIE = 'nf_admin';
const OTP_LIFETIME_MS = 10 * 60 * 1000;
const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
const SEND_INTERVAL_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
let indexSetup;

function digest(kind, value) {
  return createHmac('sha256', process.env.ADMIN_SESSION_SECRET).update(kind + ':' + value).digest('hex');
}

export function adminConfigured() {
  return hasDatabase() && mailConfigured() && (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32;
}

function ownerEmail(value) {
  return typeof value === 'string' && value.trim().toLowerCase() === OWNER_EMAIL;
}

async function authDb() {
  const db = await database();
  indexSetup ??= Promise.all(['admin_codes', 'admin_sessions', 'admin_code_limits'].map(name =>
    db.collection(name).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  )).catch(error => {
    indexSetup = undefined;
    throw error;
  });
  await indexSetup;
  return db;
}

export async function sendAdminCode(email) {
  if (!adminConfigured()) return 'unconfigured';
  if (!ownerEmail(email)) return 'denied';

  const db = await authDb();
  const codes = db.collection('admin_codes');
  const now = new Date();
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  const challenge = randomBytes(18).toString('base64url');
  try {
    await codes.updateOne({
      _id: OWNER_EMAIL, $or: [{ resendAt: { $lte: now } }, { resendAt: { $exists: false } }],
    }, { $set: {
      challenge, hash: digest('otp', challenge + ':' + code), attempts: 0,
      expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
      resendAt: new Date(now.getTime() + SEND_INTERVAL_MS),
    } }, { upsert: true });
  } catch (error) {
    if (error.code === 11000) return 'limited';
    throw error;
  }

  const bucket = Math.floor(now.getTime() / 3600000);
  const quota = await db.collection('admin_code_limits').findOneAndUpdate(
    { _id: OWNER_EMAIL + ':' + bucket },
    { $inc: { sent: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * 3600000) } },
    { upsert: true, returnDocument: 'after' },
  );
  if (quota.sent > 8) return 'limited';

  try {
    await sendOwnerMail({
      subject: 'North Fits admin sign-in code',
      text: 'Your North Fits admin sign-in code is ' + code + '. It expires in 10 minutes. If you did not request a code, ignore this email.',
    });
  } catch (error) {
    await codes.updateOne({ _id: OWNER_EMAIL, challenge }, { $set: { attempts: MAX_ATTEMPTS } });
    throw error;
  }
  return 'ok';
}

export async function verifyAdminCode(email, code, request) {
  if (!adminConfigured()) return 'unconfigured';
  if (!ownerEmail(email) || typeof code !== 'string' || !/^\d{6}$/.test(code)) return 'denied';

  const db = await authDb();
  const codes = db.collection('admin_codes');
  const now = new Date();
  const valid = { _id: OWNER_EMAIL, expiresAt: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } };
  const entry = await codes.findOne(valid);
  if (!entry) return 'denied';

  // Consume the code atomically. Retain the record's resend cooldown after a successful login.
  const consumed = await codes.updateOne({
    ...valid, challenge: entry.challenge, hash: digest('otp', entry.challenge + ':' + code),
  }, { $set: { attempts: MAX_ATTEMPTS }, $unset: { hash: '' } });
  if (!consumed.modifiedCount) {
    await codes.updateOne({ ...valid, challenge: entry.challenge }, { $inc: { attempts: 1 } });
    return 'denied';
  }

  const token = randomBytes(32).toString('base64url');
  const jar = await cookies();
  const oldToken = jar.get(COOKIE)?.value;
  const sessions = db.collection('admin_sessions');
  if (oldToken) await sessions.deleteOne({ _id: digest('session', oldToken) });
  await sessions.insertOne({
    _id: digest('session', token),
    email: OWNER_EMAIL,
    expiresAt: new Date(now.getTime() + SESSION_LIFETIME_MS),
  });
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: new URL(request.url).protocol === 'https:' || process.env.VERCEL === '1' || process.env.SITE_URL?.startsWith('https:') === true,
    path: '/',
    maxAge: SESSION_LIFETIME_MS / 1000,
  });
  return 'ok';
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return false;
  return Boolean(await (await database()).collection('admin_sessions').findOne({
    _id: digest('session', token), email: OWNER_EMAIL, expiresAt: { $gt: new Date() },
  }, { projection: { _id: 1 } }));
}

export async function clearAdminSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && adminConfigured()) {
    await (await database()).collection('admin_sessions').deleteOne({ _id: digest('session', token) });
  }
  jar.delete(COOKIE);
}

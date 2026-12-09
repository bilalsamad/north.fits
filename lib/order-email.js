import 'server-only';
import { randomUUID } from 'node:crypto';
import { database } from './db';
import { mailConfigured, sendOwnerMail } from './mail';
import { receiptText } from './receipt';

const LOCK_MS = 2 * 60 * 1000;

function pending(now) {
  return {
    'email.sentAt': null,
    'email.nextAttemptAt': { $lte: now },
    $or: [{ 'email.lockUntil': null }, { 'email.lockUntil': { $lte: now } }],
  };
}

export async function deliverOrderEmail(orderId) {
  if (!mailConfigured()) return false;
  const orders = (await database()).collection('orders');
  const now = new Date();
  const token = randomUUID();
  const doc = await orders.findOneAndUpdate({ _id: orderId, ...pending(now) }, {
    $set: { 'email.lockToken': token, 'email.lockUntil': new Date(now.getTime() + LOCK_MS) },
    $inc: { 'email.attempts': 1 },
  }, { returnDocument: 'after' });
  if (!doc) return false;

  try {
    await sendOwnerMail({
      subject: 'North Fits order ' + doc.order.orderNumber,
      text: receiptText(doc.order),
      messageId: '<northfits-order-' + orderId + '@northfits.store>',
    });
  } catch {
    const retryMinutes = Math.min(60, 2 ** Math.min(doc.email.attempts, 6));
    await orders.updateOne({ _id: orderId, 'email.lockToken': token }, {
      $set: { 'email.nextAttemptAt': new Date(Date.now() + retryMinutes * 60000) },
      $unset: { 'email.lockToken': '', 'email.lockUntil': '' },
    });
    return false;
  }
  await orders.updateOne({ _id: orderId, 'email.lockToken': token }, {
    $set: { 'email.sentAt': new Date() },
    $unset: { 'email.lockToken': '', 'email.lockUntil': '', 'email.nextAttemptAt': '' },
  });
  return true;
}

export async function flushOrderEmails() {
  if (!mailConfigured()) return 0;
  const db = await database();
  const queued = await db.collection('orders').find(pending(new Date()), { projection: { _id: 1 } })
    .sort({ 'email.nextAttemptAt': 1 }).limit(12).toArray();
  const results = await Promise.allSettled(queued.map(order => deliverOrderEmail(order._id)));
  return results.filter(result => result.status === 'fulfilled' && result.value).length;
}

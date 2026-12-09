import 'server-only';
import { randomUUID } from 'node:crypto';
import { database } from './db';
import { mailConfigured, sendOwnerMail, sendStoreMail } from './mail';
import { receiptText } from './receipt';
import { customerConfirmation } from './customer-confirmation';

const LOCK_MS = 2 * 60 * 1000;
const deliveries = {
  email: (order, messageId) => sendOwnerMail({
    subject: 'North Fits order ' + order.orderNumber,
    text: receiptText(order),
    messageId,
  }),
  customerEmail: (order, messageId) => sendStoreMail(order.customer.email, {
    ...customerConfirmation(order),
    messageId,
  }),
};

function pending(field, now) {
  return {
    [field + '.sentAt']: null,
    [field + '.nextAttemptAt']: { $lte: now },
    $or: [{ [field + '.lockUntil']: null }, { [field + '.lockUntil']: { $lte: now } }],
  };
}

async function deliver(orders, orderId, field) {
  const now = new Date();
  const token = randomUUID();
  const lock = { [field + '.lockToken']: token };
  const clearLock = { [field + '.lockToken']: '', [field + '.lockUntil']: '' };
  const doc = await orders.findOneAndUpdate({ _id: orderId, ...pending(field, now) }, {
    $set: { ...lock, [field + '.lockUntil']: new Date(now.getTime() + LOCK_MS) },
    $inc: { [field + '.attempts']: 1 },
  }, { returnDocument: 'after' });
  if (!doc) return false;

  const messageId = '<northfits-order-' + (field === 'customerEmail' ? 'customer-' : '') + orderId + '@northfits.store>';
  try {
    await deliveries[field](doc.order, messageId);
  } catch {
    const retryMinutes = Math.min(60, 2 ** Math.min(doc[field].attempts, 6));
    await orders.updateOne({ _id: orderId, ...lock }, {
      $set: { [field + '.nextAttemptAt']: new Date(Date.now() + retryMinutes * 60000) },
      $unset: clearLock,
    });
    return false;
  }
  await orders.updateOne({ _id: orderId, ...lock }, {
    $set: { [field + '.sentAt']: new Date() },
    $unset: { ...clearLock, [field + '.nextAttemptAt']: '' },
  });
  return true;
}

export async function deliverOrderEmails(orderId) {
  if (!mailConfigured()) return;
  const orders = (await database()).collection('orders');
  const results = await Promise.allSettled(Object.keys(deliveries).map(field => deliver(orders, orderId, field)));
  if (results.some(result => result.status === 'rejected')) console.error('Order email queue update failed');
}

export async function flushOrderEmails() {
  if (!mailConfigured()) return 0;
  const orders = (await database()).collection('orders');
  const batches = await Promise.all(Object.keys(deliveries).map(async field => {
    const queued = await orders.find(pending(field, new Date()), { projection: { _id: 1 } })
      .sort({ [field + '.nextAttemptAt']: 1 }).limit(12).toArray();
    return Promise.allSettled(queued.map(order => deliver(orders, order._id, field)));
  }));
  return batches.flat().filter(result => result.status === 'fulfilled' && result.value).length;
}

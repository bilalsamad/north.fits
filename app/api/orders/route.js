import { PRINT_FEE, MAX_REFERENCE_BYTES, MAX_ORDER_REFERENCE_LENGTH, isPrintReference, customizationTotal } from '../../../lib/customization';
import { couponDiscount, couponError, normalizeCoupon } from '../../../lib/promotion';
import { createHash } from 'node:crypto';
import { after } from 'next/server';
import { database, hasDatabase, transaction } from '../../../lib/db';
import { catalogCollection } from '../../../lib/catalog';
import { deliverOrderEmails } from '../../../lib/order-email';
import { boundedString, jsonError, sameOrigin } from '../../../lib/http';
import { deliveryPrice, isCheckoutEmail, paymentAllowed, isKarachi } from '../../../lib/shop';

export const maxDuration = 45;

function getCustomer(input) {
  const email = typeof input?.email === 'string' ? input.email.trim() : '';
  if (!isCheckoutEmail(email)) throw new Error('Enter a valid email address for your order confirmation.');
  const phone = value => {
    const digits = boundedString(value, 11, 25).replace(/\D/g, '');
    if (!/^03\d{9}$/.test(digits)) throw new Error('Enter a valid Pakistani mobile number.');
    return digits.slice(0, 4) + '-' + digits.slice(4);
  };
  return {
    name: boundedString(input?.name, 1, 120),
    whatsapp: phone(input?.whatsapp),
    contact: phone(input?.contact),
    email,
    address: boundedString(input?.address, 1, 500),
    landmark: boundedString(input?.landmark, 1, 180),
    postal: boundedString(input?.postal, 0, 20),
    city: boundedString(input?.city, 1, 100).replace(/\s+/g, ' '),
  };
}

function validReferenceImage(reference) {
  if (!isPrintReference(reference)) return false;
  const [header, encoded] = reference.split(',');
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.length > MAX_REFERENCE_BYTES || bytes.toString('base64') !== encoded) return false;
  if (header === 'data:image/jpeg;base64') return bytes.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (header === 'data:image/png;base64') return bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
}

function orderItems(lines, products) {
  return lines.map(line => {
    const product = products.find(product => product.slug === line.slug);
    if (!product || !product.sizes.includes(line.size) || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 50) {
      throw new Error('An item or size is unavailable. Update your cart and try again.');
    }
    const colour = product.colors.find(color => color.name === line.colorName);
    if ((product.colors.length || line.colorName) && !colour) throw new Error('An item colour is unavailable.');
    if (line.printReference && !product.customizable) throw new Error('Customization is unavailable for this item.');
    return { ...(line.printReference && { customizationFee: PRINT_FEE }), slug: product.slug, name: product.name, category: product.category, size: line.size,
      colorName: colour?.name ?? null, price: product.price, qty: line.qty };
  });
}

class OrderConflict extends Error {}

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  if (!hasDatabase()) return jsonError('Checkout is unavailable until the shop database is connected.', 503);
  const input = await request.json().catch(() => null);
  if (!input || typeof input.key !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.key) ||
      !Array.isArray(input.items) || !input.items.length || input.items.length > 40 ||
      !input.items.every(line => line && typeof line.slug === 'string' && typeof line.size === 'string' &&
        (line.colorName === null || typeof line.colorName === 'string') &&
        Number.isInteger(line.qty) && line.qty >= 1 && line.qty <= 50)) {
    return jsonError('Check the items in your cart.', 400);
  }

  let referenceLength = 0;
  const printReferences = {};
  for (const [index, line] of input.items.entries()) {
    const reference = line.printReference;
    if (reference == null) continue;
    if (typeof reference !== 'string' || (referenceLength += reference.length) > MAX_ORDER_REFERENCE_LENGTH || !validReferenceImage(reference)) {
      return jsonError('Check your print references. Use JPEG, PNG or WebP up to 1 MB each.', 400);
    }
    printReferences[index] = reference;
  }

  let customer;
  try { customer = getCustomer(input.customer); } catch (error) { return jsonError(error.message, 400); }
  const { paymentMethod } = input;
  if (input.coupon != null && (typeof input.coupon !== 'string' || input.coupon.length > 32)) {
    return jsonError('Enter a valid coupon code.', 400);
  }
  const coupon = normalizeCoupon(input.coupon);
  if (!paymentAllowed(customer.city, paymentMethod)) {
    return jsonError(isKarachi(customer.city)
      ? 'Choose Cash on Delivery or Online Transfer.'
      : 'For delivery outside Karachi, full advance payment by Online Transfer is required.', 400);
  }
  const id = input.key.toLowerCase();
  const lines = input.items.map(({ slug, size, colorName, qty, printReference }) => ({ slug, size, colorName, qty, ...(printReference && { printReference }) }));
  const requestHash = createHash('sha256').update(JSON.stringify(coupon ? [lines, customer, paymentMethod, coupon] : [lines, customer, paymentMethod])).digest('hex');
  const quantities = new Map();
  for (const line of lines) quantities.set(line.slug, (quantities.get(line.slug) ?? 0) + line.qty);

  function existingResult(doc) {
    if (doc.requestHash !== requestHash) throw new OrderConflict('This order reference is already used. Review your cart and retry.');
    return { order: doc.order, created: false };
  }

  try {
    const products = await catalogCollection();
    const result = await transaction(async (db, session) => {
      const opts = { session };
      const orders = db.collection('orders');
      const saved = await orders.findOne({ _id: id }, opts);
      if (saved) return existingResult(saved);

      const catalog = await products.find({
        _id: { $in: [...quantities.keys()] }, active: true, archivedAt: null,
      }, opts).toArray();
      let items;
      try { items = orderItems(lines, catalog); } catch (error) { throw new OrderConflict(error.message); }

      const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const delivery = deliveryPrice(customer.city);
      const createdAt = new Date();
      const promotionError = couponError(coupon, createdAt.getTime());
      if (promotionError) throw new OrderConflict(promotionError);
      const discount = couponDiscount(subtotal, coupon, createdAt.getTime());
      const printCharges = customizationTotal(items);
      const total = subtotal - discount + delivery + printCharges;
      if (input.expectedTotal !== total) {
        throw new OrderConflict('The order total changed. Refresh the cart to review the current prices.');
      }
      for (const [slug, quantity] of quantities) {
        const product = catalog.find(item => item.slug === slug);
        const updated = await products.updateOne({
          _id: slug, active: true, archivedAt: null, quantity: { $gte: quantity },
        }, { $inc: { quantity: -quantity, inventoryVersion: 1 } }, opts);
        if (!updated.matchedCount) throw new OrderConflict('Not enough stock for ' + product.name + '. Update your cart and try again.');
      }
      const counter = await db.collection('counters').findOneAndUpdate(
        { _id: 'orders' }, { $inc: { value: 1 } }, { ...opts, upsert: true, returnDocument: 'after' },
      );
      const order = {
        orderNumber: 'NF' + String(counter.value).padStart(4, '0'), customer, items, subtotal, delivery, paymentMethod,
        total, ...(printCharges && { printCharges }), ...(coupon && { coupon, discount }),
        date: createdAt.toLocaleString('en-GB', {
          timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
        }),
      };
      await orders.insertOne({
        _id: id, requestHash, createdAt, order, ...(printCharges && { printReferences }),
        email: { attempts: 0, nextAttemptAt: createdAt },
        customerEmail: { attempts: 0, nextAttemptAt: createdAt },
      }, opts);
      return { order, created: true };
    });

    after(async () => {
      try { await deliverOrderEmails(id); } catch { console.error('Order email delivery failed'); }
    });
    return Response.json(result, { status: result.created ? 201 : 200 });
  } catch (error) {
    if (error instanceof OrderConflict) return jsonError(error.message, 409);
    if (error.code === 11000) {
      const existing = await (await database()).collection('orders').findOne({ _id: id });
      if (existing?.requestHash === requestHash) return Response.json({ order: existing.order, created: false });
      if (existing) return jsonError('This order reference is already used. Review your cart and retry.', 409);
    }
    return jsonError('Could not save the order. Please retry.', 503);
  }
}

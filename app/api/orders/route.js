import { createHash } from 'node:crypto';
import { database, hasDatabase } from '../../../lib/db';
import { getProducts } from '../../../lib/catalog';
import { boundedString, jsonError, sameOrigin } from '../../../lib/http';
import { deliveryPrice } from '../../../lib/shop';

function getCustomer(input) {
  const phone = value => {
    const digits = boundedString(value, 11, 25).replace(/\D/g, '');
    if (!/^03\d{9}$/.test(digits)) throw new Error('Enter a valid Pakistani mobile number.');
    return digits.slice(0, 4) + '-' + digits.slice(4);
  };
  return {
    name: boundedString(input?.name, 1, 120),
    whatsapp: phone(input?.whatsapp),
    contact: phone(input?.contact),
    address: boundedString(input?.address, 1, 500),
    landmark: boundedString(input?.landmark, 1, 180),
    postal: boundedString(input?.postal, 0, 20),
    city: boundedString(input?.city, 1, 100).replace(/\s+/g, ' '),
  };
}

function orderItems(lines, products) {
  return lines.map(line => {
    const product = products.find(product => product.slug === line.slug);
    if (!product || !product.sizes.includes(line.size) || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 50) {
      throw new Error('An item or size is unavailable. Update your cart and try again.');
    }
    const colour = product.colors.find(color => color.name === line.colorName);
    if ((product.colors.length || line.colorName) && !colour) throw new Error('An item colour is unavailable.');
    return { slug: product.slug, name: product.name, category: product.category, size: line.size,
      colorName: colour?.name ?? null, price: product.price, qty: line.qty };
  });
}

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  if (!hasDatabase()) return jsonError('Checkout is unavailable until the shop database is connected.', 503);
  const input = await request.json().catch(() => null);
  if (!input || typeof input.key !== 'string' || !/^[a-f\d-]{36}$/i.test(input.key) || !Array.isArray(input.items)
    || !input.items.length || input.items.length > 40 || !input.items.every(line => line && typeof line.slug === 'string')) {
    return jsonError('Check the items in your cart.', 400);
  }
  let customer;
  try { customer = getCustomer(input.customer); } catch (error) { return jsonError(error.message, 400); }
  const requestHash = createHash('sha256').update(JSON.stringify([input.items, customer])).digest('hex');
  try {
    const db = await database();
    const orders = db.collection('orders');
    const respond = doc => doc.requestHash === requestHash
      ? Response.json({ order: doc.order })
      : jsonError('This order reference is already used. Review your cart and retry.', 409);
    const existing = await orders.findOne({ _id: input.key });
    if (existing) return respond(existing);
    let items;
    try { items = orderItems(input.items, await getProducts()); } catch (error) { return jsonError(error.message, 409); }
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const delivery = deliveryPrice(customer.city);
    if (input.expectedTotal !== subtotal + delivery) return jsonError('The order total changed. Refresh the cart to review the current prices.', 409);
    const counter = await db.collection('counters').findOneAndUpdate({ _id: 'orders' }, { $inc: { value: 1 } },
      { upsert: true, returnDocument: 'after' });
    const createdAt = new Date();
    const order = {
      orderNumber: 'NF' + String(counter.value).padStart(4, '0'), customer, items, subtotal, delivery,
      total: subtotal + delivery,
      date: createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    };
    try {
      await orders.insertOne({ _id: input.key, requestHash, createdAt, order });
    } catch (error) {
      if (error.code === 11000) {
        const concurrentOrder = await orders.findOne({ _id: input.key });
        if (concurrentOrder) return respond(concurrentOrder);
      }
      throw error;
    }
    return Response.json({ order, created: true }, { status: 201 });
  } catch {
    return jsonError('Could not save the order. Please retry.', 503);
  }
}

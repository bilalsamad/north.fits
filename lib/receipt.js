import { formatPrice, paymentLabel } from './shop';

export function receiptText(order) {
  const c = order.customer;
  return [
    'North Fits — Order Receipt ' + order.orderNumber,
    'Placed: ' + order.date,
    'Payment: ' + paymentLabel(order.paymentMethod, c.city),
    '',
    'Customer: ' + c.name,
    'WhatsApp: ' + c.whatsapp,
    'Phone: ' + c.contact,
    ...(c.email ? ['Email: ' + c.email] : []),
    'Address: ' + c.address,
    'Landmark: ' + c.landmark,
    'Location: ' + [c.city, c.postal].filter(Boolean).join(' '),
    '',
    ...order.items.map(item => [
      item.name, item.size, item.colorName, '× ' + item.qty, formatPrice(item.price * item.qty),
    ].filter(Boolean).join(' · ')),
    '',
    'Subtotal: ' + formatPrice(order.subtotal),
    ...(order.discount ? ['Coupon ' + order.coupon + ': −' + formatPrice(order.discount)] : []),
    ...(order.printCharges ? ['Customization charges: ' + formatPrice(order.printCharges)] : []),
    'Delivery: ' + formatPrice(order.delivery),
    'Total: ' + formatPrice(order.total),
  ].join('\n');
}

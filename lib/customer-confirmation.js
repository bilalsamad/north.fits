import 'server-only';
import { formatPrice, ONLINE_TRANSFER, isKarachi, paymentLabel } from './shop';

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, char => entities[char]);
}

export function customerConfirmation(order) {
  const greeting = 'Dear ' + order.customer.name + ',';
  const online = order.paymentMethod === ONLINE_TRANSFER;
  const advance = online && !isKarachi(order.customer.city);
  const confirmation = online
    ? (advance
      ? 'Thank you for shopping with North Fits. We have received your order. Full payment by online transfer is required before dispatch. Please reply with your order reference for transfer instructions.'
      : 'Thank you for shopping with North Fits. We have received your order. Please reply with your order reference for online transfer instructions.')
    : 'Thank you for shopping with North Fits. We have received your order. Payment is due on delivery.';
  const signoff = 'If you have a question or need to update your order, reply to this email with your order reference.';
  const summary = [
    ['Order reference', order.orderNumber],
    ['Order date (Pakistan time)', order.date],
    ['Payment method', paymentLabel(order.paymentMethod, order.customer.city)],
  ];
  const items = order.items.map(item => ({
    description: [item.name, 'Size ' + item.size, item.colorName].filter(Boolean).join(' · '),
    quantity: item.qty,
    amount: formatPrice(item.price * item.qty),
  }));
  const totals = [
    ['Items subtotal', formatPrice(order.subtotal)],
    ...(order.discount ? [['Coupon discount (' + order.coupon + ')', '−' + formatPrice(order.discount)]] : []),
    ...(order.printCharges ? [['Customization charges', formatPrice(order.printCharges)]] : []),
    ['Delivery charges', formatPrice(order.delivery)],
    [online ? (advance ? 'Full advance due' : 'Total to transfer') : 'Total due on delivery', formatPrice(order.total)],
  ];
  const text = [
    greeting, '', confirmation, '',
    ...summary.map(([label, value]) => label + ': ' + value), '',
    ...items.map(item => item.description + ' × ' + item.quantity + ' — ' + item.amount), '',
    ...totals.map(([label, value]) => label + ': ' + value), '',
    signoff, '', 'Kind regards,', 'North Fits Customer Care',
  ].join('\n');

  const rows = values => values.map(([label, value]) => `<tr>
    <th scope="row" style="padding:6px 12px 6px 0;text-align:left">${escapeHtml(label)}</th>
    <td style="padding:6px 0;text-align:right">${escapeHtml(value)}</td>
  </tr>`).join('');
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:16px;background:#f6f1e6;color:#172b21;font-family:Arial,sans-serif;line-height:1.5">
  <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e1dacd">
    <div style="padding:20px 24px;background:#122b1e;color:#fff">
      <p style="margin:0;font-size:14px;letter-spacing:2px">NORTH FITS</p>
      <h1 style="margin:6px 0 0;font-size:26px">Order confirmation</h1>
    </div>
    <div style="padding:20px 24px">
      <p>${escapeHtml(greeting)}</p><p>${confirmation}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows(summary)}</table>
      <h2 style="font-size:18px;margin:24px 0 8px">Order summary</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <thead><tr style="background:#f6f1e6"><th scope="col" style="padding:8px;text-align:left">Item</th>
          <th scope="col" style="padding:8px">Qty</th><th scope="col" style="padding:8px;text-align:right">Amount</th></tr></thead>
        <tbody>${items.map(item => `<tr><td style="padding:8px;overflow-wrap:anywhere">${escapeHtml(item.description)}</td>
          <td style="padding:8px;text-align:center">${item.quantity}</td>
          <td style="padding:8px;text-align:right">${escapeHtml(item.amount)}</td></tr>`).join('')}</tbody>
      </table>
      <table style="width:100%;margin-top:12px;border-top:1px solid #e1dacd;font-size:14px">${rows(totals)}</table>
      <p>${signoff}</p>
      <p>Kind regards,<br><strong>North Fits Customer Care</strong></p>
    </div>
  </div>
</body></html>`;
  return { subject: 'North Fits order confirmation · ' + order.orderNumber, text, html };
}

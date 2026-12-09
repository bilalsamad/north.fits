import { notFound, redirect } from 'next/navigation';
import { isAdmin } from '../../../../../lib/admin-session';
import { database } from '../../../../../lib/db';
import { formatPrice } from '../../../../../lib/shop';
import PrintReceipt from '../../../../../components/PrintReceipt';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order receipt', robots: { index: false, follow: false } };

export default async function OrderReceiptPage({ params }) {
  if (!await isAdmin()) redirect('/northmanage.html');
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound();
  const saved = await (await database()).collection('orders').findOne({ _id: id }, { projection: { order: 1 } });
  if (!saved) notFound();
  const { order } = saved;
  const customer = order.customer;

  return <main className="container admin admin-receipt-page">
    <nav className="admin-receipt-actions"><a href="/northmanage.html/sales">Back to order history</a><PrintReceipt /></nav>
    <h1>North Fits order receipt</h1>
    <p>{order.orderNumber} · {order.date}</p>
    <section aria-label="Customer and shipping">
      <h2>Delivery details</h2>
      <p>{customer.name} · {customer.whatsapp} · {customer.contact}</p>
      {customer.email && <p>{customer.email}</p>}
      <p>{customer.address}</p>
      <p>{customer.landmark} · {customer.city} {customer.postal}</p>
    </section>
    <h2>Items</h2>
    <table><thead><tr><th scope="col">Product</th><th scope="col">Qty</th><th scope="col">Amount</th></tr></thead>
      <tbody>{order.items.map((item, i) => <tr key={i}>
        <td>{item.name} · {item.size}{item.colorName ? ' · ' + item.colorName : ''}</td>
        <td>{item.qty}</td><td>{formatPrice(item.price * item.qty)}</td>
      </tr>)}</tbody>
    </table>
    <dl className="admin-sales">
      <div><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
      <div><dt>Delivery</dt><dd>{formatPrice(order.delivery)}</dd></div>
      <div><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
    </dl>
  </main>;
}

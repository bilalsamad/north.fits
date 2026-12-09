import { adminConfigured, isAdmin } from '../../lib/admin-session';
import { getAdminProducts, LOW_STOCK } from '../../lib/catalog';
import { database } from '../../lib/db';
import { getSignatureImages } from '../../lib/signature-images';
import Admin from '../../components/Admin';
import { formatPrice } from '../../lib/shop';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Store Admin', robots: { index: false, follow: false } };

const PAGE_SIZE = 25;

async function readOrders(searchParams) {
  const raw = Number((await searchParams).ordersPage);
  const orders = (await database()).collection('orders');
  const [sales] = await orders.aggregate([{
    $group: { _id: null, orders: { $sum: 1 }, merchandise: { $sum: '$order.subtotal' },
      delivery: { $sum: '$order.delivery' }, total: { $sum: '$order.total' } },
  }]).toArray();
  const totals = sales ?? { orders: 0, merchandise: 0, delivery: 0, total: 0 };
  const pageCount = Math.max(1, Math.ceil(totals.orders / PAGE_SIZE));
  const page = Number.isSafeInteger(raw) ? Math.max(1, Math.min(raw, pageCount)) : 1;
  const rows = await orders.find({}, { projection: { order: 1, email: 1 } })
    .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray();
  return { rows, totals, page, pageCount };
}

export default async function AdminPage({ searchParams }) {
  const configured = adminConfigured();
  const signedIn = await isAdmin();
  const [products, signatureImages, history] = signedIn
    ? await Promise.all([getAdminProducts(), getSignatureImages(), readOrders(searchParams)])
    : [[], [], null];

  return <main className="container admin">
    <header><p className="eyebrow">North Fits</p><h1>Store Admin</h1><a href="/">View storefront</a></header>
    {configured ? <Admin products={products} signedIn={signedIn} signatureImages={signatureImages} lowStock={LOW_STOCK} />
      : <p role="status">Admin email verification opens after MongoDB and the mail server are connected.</p>}
    {history && <section className="admin-orders">
      <h2>Sales and order history</h2>
      <dl className="admin-sales">
        <div><dt>Orders</dt><dd>{history.totals.orders}</dd></div>
        <div><dt>Merchandise</dt><dd>{formatPrice(history.totals.merchandise)}</dd></div>
        <div><dt>Delivery</dt><dd>{formatPrice(history.totals.delivery)}</dd></div>
        <div><dt>Placed order value</dt><dd>{formatPrice(history.totals.total)}</dd></div>
      </dl>
      <p>Totals reflect orders placed, including cash-on-delivery orders.</p>
      {!history.rows.length && <p>No orders yet.</p>}
      {history.rows.map(({ _id, order, email }) => <details key={_id}>
        <summary>{order.orderNumber} · {formatPrice(order.total)} · {order.customer.city}</summary>
        <p>{order.date} · {order.customer.name} · {order.customer.whatsapp}</p>
        <p>{order.customer.contact} · {order.customer.address} · {order.customer.landmark} · {order.customer.postal}</p>
        <ul>{order.items.map((item, index) => <li key={index}>
          {item.name} · {item.size} · {item.colorName} × {item.qty}
        </li>)}</ul>
        <p>Delivery {formatPrice(order.delivery)}</p>
        <p>{email?.sentAt ? 'Order email sent' : email ? 'Order email pending' : 'Order email status unavailable'}</p>
        <a href={'/admin/orders/' + encodeURIComponent(_id) + '/receipt'}>Open saved receipt</a>
      </details>)}
      {history.pageCount > 1 && <nav className="admin-pagination" aria-label="Order history pages">
        {history.page > 1 && <a href={'/admin.html?ordersPage=' + (history.page - 1)}>Newer orders</a>}
        <span>Page {history.page} of {history.pageCount}</span>
        {history.page < history.pageCount && <a href={'/admin.html?ordersPage=' + (history.page + 1)}>Older orders</a>}
      </nav>}
    </section>}
  </main>;
}

import { adminConfigured, isAdmin } from '../../lib/admin-session';
import { getAdminProducts } from '../../lib/catalog';
import { database } from '../../lib/db';
import Admin from '../../components/Admin';
import { formatPrice } from '../../lib/shop';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Store Admin', robots: { index: false, follow: false } };

export default async function AdminPage() {
  const configured = adminConfigured();
  const signedIn = await isAdmin();
  const products = signedIn ? await getAdminProducts() : [];
  const orders = signedIn ? await (await database()).collection('orders')
    .find({}, { projection: { _id: 0, order: 1 } }).sort({ createdAt: -1 }).limit(30).toArray() : [];
  return <main className="container admin">
    <header><p className="eyebrow">North Fits</p><h1>Store Admin</h1><a href="/">View storefront</a></header>
    {configured ? <Admin products={products} signedIn={signedIn} />
      : <p role="status">Set MONGODB_URI, ADMIN_PASSWORD and ADMIN_SESSION_SECRET to enable admin access.</p>}
    {signedIn && <section className="admin-orders"><h2>Recent orders</h2>
      {!orders.length && <p>No orders yet.</p>}
      {orders.map(({ order }) => <details key={order.orderNumber}>
        <summary>{order.orderNumber} · {formatPrice(order.total)} · {order.customer.city}</summary>
        <p>{order.date} · {order.customer.name} · {order.customer.whatsapp}</p>
        <p>{order.customer.address} · {order.customer.landmark} · {order.customer.city} {order.customer.postal}</p>
        <ul>{order.items.map((item, index) => <li key={index}>
          {item.name} · {item.size} · {item.colorName} × {item.qty}
        </li>)}</ul>
        <p>Delivery {formatPrice(order.delivery)}</p>
      </details>)}
    </section>}
  </main>;
}

import { redirect } from 'next/navigation';
import { isAdmin } from '../../../lib/admin-session';
import { database } from '../../../lib/db';
import { formatPrice, paymentLabel } from '../../../lib/shop';
import AdminNavigation from '../../../components/AdminNavigation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sales & Invoices', robots: { index: false, follow: false } };

const PAGE_SIZE = 25;

async function readOrders(searchParams) {
  const raw = Number((await searchParams).ordersPage);
  const orders = (await database()).collection('orders');
  const [sales, productSales] = await Promise.all([orders.aggregate([{
    $group: { _id: null, orders: { $sum: 1 }, merchandise: { $sum: '$order.subtotal' },
      discounts: { $sum: '$order.discount' }, delivery: { $sum: '$order.delivery' }, total: { $sum: '$order.total' } },
  }]).next(), orders.aggregate([
    { $unwind: '$order.items' },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: '$order.items.slug', name: { $first: '$order.items.name' },
      units: { $sum: '$order.items.qty' },
      value: { $sum: { $multiply: ['$order.items.price', '$order.items.qty'] } } } },
    { $sort: { value: -1, name: 1, _id: 1 } },
  ]).toArray()]);
  const totals = sales ?? { orders: 0, merchandise: 0, discounts: 0, delivery: 0, total: 0 };
  const pageCount = Math.max(1, Math.ceil(totals.orders / PAGE_SIZE));
  const page = Number.isSafeInteger(raw) ? Math.max(1, Math.min(raw, pageCount)) : 1;
  const rows = await orders.find({}, { projection: { order: 1, email: 1 } })
    .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray();
  return { rows, totals, productSales, page, pageCount };
}

export default async function SalesPage({ searchParams }) {
  if (!await isAdmin()) redirect('/northmanage.html');
  const history = await readOrders(searchParams);

  return <main className="container admin">
    <header><p className="eyebrow">North Fits</p><h1>Sales &amp; invoices</h1></header>
    <AdminNavigation section="sales" />
    <section className="admin-orders">
      <h2>Sales overview</h2>
      <dl className="admin-sales">
        <div><dt>Orders</dt><dd>{history.totals.orders}</dd></div>
        <div><dt>Products before discounts</dt><dd>{formatPrice(history.totals.merchandise)}</dd></div>
        <div><dt>Coupon discounts</dt><dd>{formatPrice(history.totals.discounts)}</dd></div>
        <div><dt>Delivery charges</dt><dd>{formatPrice(history.totals.delivery)}</dd></div>
        <div><dt>Placed order value</dt><dd>{formatPrice(history.totals.total)}</dd></div>
      </dl>
      <p>Totals reflect placed orders. Online transfers may still be pending.</p>
      <h2>Sales by product</h2>
      {history.productSales.length ? <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th scope="col">Product</th><th scope="col">Units ordered</th><th scope="col">Sales before discounts</th></tr></thead>
          <tbody>{history.productSales.map(item => <tr key={item._id}>
            <th scope="row">{item.name}</th><td>{item.units}</td><td>{formatPrice(item.value)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>Product sales will appear after the first order.</p>}
      <h2>Orders and invoices</h2>
      {!history.rows.length && <p>No orders yet.</p>}
      {history.rows.map(({ _id, order, email }) => <details key={_id}>
        <summary>{order.orderNumber} · {formatPrice(order.total)} · {order.customer.city}</summary>
        <p>{order.date} · {order.customer.name} · {order.customer.whatsapp}</p>
        <p>{order.customer.contact} · {order.customer.address} · {order.customer.landmark} · {order.customer.postal}</p>
        <ul>{order.items.map((item, index) => <li key={index}>
          {item.name} · {item.size} · {item.colorName} × {item.qty}
        </li>)}</ul>
        <p>Delivery {formatPrice(order.delivery)} · {paymentLabel(order.paymentMethod, order.customer.city)}</p>
        <p>{email?.sentAt ? 'Order email sent' : email ? 'Order email pending' : 'Order email status unavailable'}</p>
        <a href={'/northmanage.html/orders/' + encodeURIComponent(_id) + '/receipt'}>Preview / download receipt</a>
      </details>)}
      {history.pageCount > 1 && <nav className="admin-pagination" aria-label="Order history pages">
        {history.page > 1 && <a href={'/northmanage.html/sales?ordersPage=' + (history.page - 1)}>Newer orders</a>}
        <span>Page {history.page} of {history.pageCount}</span>
        {history.page < history.pageCount && <a href={'/northmanage.html/sales?ordersPage=' + (history.page + 1)}>Older orders</a>}
      </nav>}
    </section>
  </main>;
}

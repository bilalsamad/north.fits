import { notFound, redirect } from 'next/navigation';
import { isAdmin } from '../../../../../lib/admin-session';
import { database } from '../../../../../lib/db';
import AdminInvoice from '../../../../../components/AdminInvoice';
import './invoice.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order receipt', robots: { index: false, follow: false } };

export default async function OrderReceiptPage({ params }) {
  if (!await isAdmin()) redirect('/northmanage.html');
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound();
  const saved = await (await database()).collection('orders').findOne({ _id: id }, { projection: { order: 1, printReferences: 1 } });
  if (!saved) notFound();
  const { order } = saved;

  return <main className="container admin-invoice">
    <AdminInvoice order={order} />
    {saved.printReferences && <section aria-label="Custom print references">
      <h2>Custom print references</h2>
      {Object.entries(saved.printReferences).map(([index, reference]) => {
        const item = order.items[index];
        if (!item) return null;
        return <figure key={index}>
          <figcaption>{item.name} · {item.colorName} · {item.size} × {item.qty}</figcaption>
          <img src={reference} alt="Customer's back print reference" width="180" />
          <p><a href={reference} download={order.orderNumber + '-print-' + (Number(index) + 1)}>Download original</a></p>
        </figure>;
      })}
    </section>}
  </main>;
}

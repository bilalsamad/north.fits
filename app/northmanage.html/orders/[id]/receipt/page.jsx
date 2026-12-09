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
  const saved = await (await database()).collection('orders').findOne({ _id: id }, { projection: { order: 1 } });
  if (!saved) notFound();
  const { order } = saved;

  return <main className="container admin-invoice"><AdminInvoice order={order} /></main>;
}

'use client';

import { useEffect, useState } from 'react';
import PrintReceipt from './PrintReceipt';
import { invoicePng, renderInvoiceImages } from '../lib/invoice-image';

export default function AdminInvoice({ order }) {
  const [pages, setPages] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let urls = [];
    async function prepare() {
      try {
        const canvases = await renderInvoiceImages(order);
        const images = await Promise.all(canvases.map(invoicePng));
        if (active) {
          urls = images.map(image => URL.createObjectURL(image));
          setPages(urls);
        }
      } catch {
        if (active) setError('Could not prepare the receipt. Reload this page to retry.');
      }
    }
    prepare();
    return () => { active = false; urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [order]);

  return <>
    <div className="admin-invoice-tools">
      <a href="/northmanage.html/sales">Back to order history</a>
      <h1>Invoice {order.orderNumber}</h1>
      <p>Saved with the order · 5 × 7 inches · Landscape</p>
      {pages.map((url, index) => <a key={url} className="btn btn-solid" href={url}
        download={order.orderNumber + (pages.length > 1 ? '-page-' + (index + 1) : '') + '.png'}>
        {pages.length > 1 ? 'Download page ' + (index + 1) : 'Download PNG'}
      </a>)}
      {pages.length > 0 && <PrintReceipt />}
      {!pages.length && <p role="status">{error || 'Preparing receipt preview…'}</p>}
    </div>
    <div className="admin-invoice-preview">
      {pages.map((url, index) => <img key={url} src={url} width="2100" height="1500"
        alt={`Invoice ${order.orderNumber}, page ${index + 1} of ${pages.length}`} />)}
    </div>
  </>;
}

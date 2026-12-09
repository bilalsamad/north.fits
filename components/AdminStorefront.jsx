'use client';

import { useState } from 'react';
import { adminPost } from './AdminSignIn';

export default function AdminStorefront({ signatureImages }) {
  const [images, setImages] = useState(signatureImages);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function apply(task) {
    setBusy(true);
    setNotice('');
    try { await task(); } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }

  return <section className="admin-stock">
    <h2>Signature collection images</h2>
    <p>These two images appear on the home and collections pages.</p>
    <div className="admin-signatures">
      {images.map((url, index) => <label key={index}>
        {index === 0 ? 'Signature Hoodies image' : 'Signature Tops image'}
        <img src={url} alt="" />
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
          const file = event.currentTarget.files[0];
          event.currentTarget.value = '';
          if (!file) return;
          apply(async () => {
            if (file.size > 2 * 1024 * 1024) throw new Error('Images must be 2 MB or smaller.');
            const upload = await adminPost('media', file, file.type);
            setImages(previous => previous.map((image, i) => i === index ? upload.url : image));
          });
        }} />
      </label>)}
    </div>
    <button type="button" className="btn btn-solid" disabled={busy}
      onClick={() => apply(async () => {
        await adminPost('storefront', { images });
        setNotice('Storefront images saved.');
      })}>Save signature images</button>
    <p role="status">{notice}</p>
  </section>;
}

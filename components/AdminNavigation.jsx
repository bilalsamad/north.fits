'use client';

import { useState } from 'react';
import { adminPost } from './AdminSignIn';
import '../app/northmanage.html/admin.css';

export default function AdminNavigation({ section }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function signOut() {
    setBusy(true);
    setNotice('');
    try {
      await adminPost('logout', {});
      window.location.assign('/northmanage.html');
    } catch (error) {
      setNotice(error.message);
      setBusy(false);
    }
  }

  return <>
    <nav className="admin-nav" aria-label="Admin sections">
      <a className={'btn ' + (section === 'products' ? 'btn-solid' : 'btn-ghost')}
        href="/northmanage.html" aria-current={section === 'products' ? 'page' : undefined}>Products</a>
      <a className={'btn ' + (section === 'sales' ? 'btn-solid' : 'btn-ghost')}
        href="/northmanage.html/sales" aria-current={section === 'sales' ? 'page' : undefined}>Sales &amp; invoices</a>
      <button className="btn btn-ghost admin-sign-out" type="button" disabled={busy} onClick={signOut}>Sign out</button>
    </nav>
    {notice && <p role="status">{notice}</p>}
  </>;
}

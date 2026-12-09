'use client';

import { useState } from 'react';

export async function adminPost(path, value, mimeType = 'application/json') {
  const response = await fetch('/api/admin/' + path, {
    method: 'POST',
    headers: { 'Content-Type': mimeType },
    body: mimeType === 'application/json' ? JSON.stringify(value) : value,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'The request failed. Try again.');
  return result;
}

export default function AdminSignIn() {
  const [email, setEmail] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event, verify) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setNotice('');
    try {
      if (verify) {
        await adminPost('verify', { email, code: data.get('code') });
        window.location.reload();
      } else {
        await adminPost('login', { email });
        setCodeSent(true);
        setNotice('Check your email for a six-digit code. It expires in 10 minutes.');
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <form onSubmit={event => submit(event, false)}>
      <label>Admin email <input name="email" type="email" autoComplete="email" required
        value={email} onChange={event => { setEmail(event.target.value); setCodeSent(false); }} /></label>
      <button className="btn btn-solid" disabled={busy}>{codeSent ? 'Send another code' : 'Send code'}</button>
    </form>
    {codeSent && <form onSubmit={event => submit(event, true)}>
      <label>Six-digit code <input name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
        pattern="[0-9]{6}" maxLength={6} required autoFocus /></label>
      <button className="btn btn-solid" disabled={busy}>Verify code</button>
    </form>}
    <p role="status">{notice}</p>
  </>;
}

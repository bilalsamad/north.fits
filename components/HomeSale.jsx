'use client';

import { useEffect, useState } from 'react';
import { SALE_START, SALE_END, SALE_RATE, salePhase } from '../lib/promotion';
import './home-sale.css';

function saleTime(now, live) {
  const seconds = Math.max(0, Math.ceil(((live ? SALE_END : SALE_START) - now) / 1000));
  return [
    ['Hours', Math.floor(seconds / 3600)],
    ['Minutes', Math.floor(seconds / 60) % 60],
    ['Seconds', seconds % 60],
  ];
}

export default function HomeSale({ initialNow, children }) {
  const [now, setNow] = useState(initialNow);
  const phase = salePhase(now);

  useEffect(() => {
    if (phase === 'ended') return;
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [phase]);

  if (phase === 'ended') return children;
  const live = phase === 'live';

  return <section className="home-sale" aria-labelledby="home-sale-title">
    <img className="home-sale__poster" src="/12-12-wow-day.webp" width={1672} height={941} fetchPriority="high"
      alt="North Fits 12.12 WOW DAY. Upgrade Your Outfits. A presenter points to a brown hoodie and cream trousers." />
    <div className="home-sale__details">
      <h1 id="home-sale-title">{live ? 'Sale Live Till' : 'Sale Live From'}</h1>
      <p className="home-sale__deadline">{live ? '13 December' : '12 December'} · 12:00 AM PKT</p>
      <div className="home-sale__clock" role="timer" aria-live="off">
        {saleTime(now, live).map(([label, value]) => <span key={label}>
          <strong>{String(value).padStart(2, '0')}</strong>
          <small>{label}</small>
        </span>)}
      </div>
      <p className="home-sale__offer">{SALE_RATE}% off with coupon{live && <> · <a href="/collections">Shop the sale</a></>}</p>
    </div>
  </section>;
}

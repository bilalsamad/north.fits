'use client';

import { useEffect, useState } from 'react';
import { SALE_START, SALE_END, SALE_RATE, salePhase } from '../lib/promotion';
import './home-hero.css';

function SaleCountdown({ now, live }) {
  const secondsLeft = Math.max(0, Math.ceil(((live ? SALE_END : SALE_START) - now) / 1000));
  const parts = [
    ['Hours', Math.floor(secondsLeft / 3600)],
    ['Minutes', Math.floor(secondsLeft / 60) % 60],
    ['Seconds', secondsLeft % 60],
  ];

  return (
    <div className="home-hero__countdown">
      <p>{live ? 'Sale ends in' : 'Sale starts in'}</p>
      <div className="home-hero__clock" role="timer" aria-live="off">
        {parts.map(([label, value]) => (
          <div key={label} className="home-hero__unit">
            <strong>{String(value).padStart(2, '0')}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomeHero({ initialNow }) {
  const [now, setNow] = useState(initialNow);
  const phase = salePhase(now);
  const campaign = phase !== 'ended';
  const live = phase === 'live';

  useEffect(() => {
    if (initialNow >= SALE_END) return;

    const tick = () => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= SALE_END) window.clearInterval(interval);
    };

    const interval = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    tick();
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [initialNow]);

  return (
    <section className={campaign ? 'home-hero home-hero--sale' : 'home-hero'} aria-labelledby="home-hero-title">
      <div className="home-hero__layout">
        <div className="home-hero__copy">
          <p className="home-hero__brand">North Fits</p>
          {campaign ? (
            <>
              <h1 id="home-hero-title">12.12 <em>Sale</em></h1>
              <p className="home-hero__offer"><strong>{SALE_RATE}% off</strong> with the coupon</p>
              <SaleCountdown now={now} live={live} />
              <p className="home-hero__description">Find the coupon code in the comments on our 12.12 Instagram reel.</p>
            </>
          ) : (
            <>
              <h1 id="home-hero-title">Tailored for <em>every day.</em></h1>
              <p className="home-hero__description">Relaxed layers, clean silhouettes and signature trousers from North Fits.</p>
            </>
          )}
          <div className="home-hero__actions">
            <a className="home-hero__button home-hero__button--primary" href="/arrivals">Shop New Arrivals</a>
            {campaign ? (
              <a className="home-hero__button" href="https://www.instagram.com/north._fits/" target="_blank" rel="noopener noreferrer">
                Get the Coupon on Instagram
              </a>
            ) : (
              <a className="home-hero__button" href="/collections">Explore Collections</a>
            )}
          </div>
        </div>
        <figure className="home-hero__photo">
          <img src="/uploads/product2-7.jpg" alt="Forest green North Fits Signature Hoodie with embroidered chest logo" fetchPriority="high" />
          <figcaption>Signature Hoodie <span aria-hidden="true">·</span> Forest Green</figcaption>
        </figure>
      </div>
    </section>
  );
}

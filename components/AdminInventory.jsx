'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminInventory({ products, lowStock }) {
  const router = useRouter();
  const audio = useRef(null);
  const previousLow = useRef(new Set());
  const [sound, setSound] = useState(false);
  const currentLow = products.filter(p => p.active && !p.archivedAt && p.quantity != null && p.quantity <= lowStock);
  const lowIds = currentLow.map(product => product.slug).sort().join('|');

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 30000);
    return () => clearInterval(timer);
  }, [router]);

  useEffect(() => {
    const nextLow = new Set(lowIds ? lowIds.split('|') : []);
    const newLow = [...nextLow].some(slug => !previousLow.current.has(slug));
    previousLow.current = nextLow;
    const ctx = audio.current;
    if (sound && newLow && ctx?.state === 'running') {
      const tone = ctx.createOscillator();
      const volume = ctx.createGain();
      tone.frequency.value = 620;
      volume.gain.value = 0.10;
      tone.connect(volume).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.4);
    }
  }, [lowIds, sound]);

  async function toggle() {
    if (sound) {
      setSound(false);
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio.current ??= new Audio();
    try {
      await audio.current.resume();
      previousLow.current = new Set();
      setSound(true);
    } catch {
      setSound(false);
    }
  }

  return <section className="admin-stock" aria-label="Stock alerts">
    <h2>Stock alerts</h2>
    <p>Low stock starts at {lowStock} pieces.</p>
    <ul aria-live="polite">{currentLow.map(product => <li key={product.slug}>{product.name} · {product.quantity === 0 ? 'Out of stock' : product.quantity + ' left'}</li>)}</ul>
    {!currentLow.length && <p>No low-stock products.</p>}
    <button type="button" className="btn btn-ghost" aria-pressed={sound} onClick={toggle}>
      {sound ? 'Mute low-stock sound' : 'Enable low-stock sound'}
    </button>
  </section>;
}

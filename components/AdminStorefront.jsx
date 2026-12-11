'use client';

import { useState } from 'react';
import { HOME_SLIDE_LINKS, HOME_SLIDE_LIMITS } from '../lib/home-slides';
import { adminPost } from './AdminSignIn';

async function uploadImage(file) {
  if (file.size > 2 * 1024 * 1024) throw new Error('Images must be 2 MB or smaller.');
  const { url } = await adminPost('media', file, file.type);
  return url;
}

export default function AdminStorefront({ signatureImages, homeSlides }) {
  const [images, setImages] = useState(signatureImages);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function apply(task) {
    setBusy(true);
    setNotice('');
    try { await task(); } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }

  return <>
    <HomepageSlides slides={homeSlides} />
    <section className="admin-stock">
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
            const url = await uploadImage(file);
            setImages(previous => previous.map((image, i) => i === index ? url : image));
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
    </section>
  </>;
}

function HomepageSlides({ slides }) {
  const [draft, setDraft] = useState(slides);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  function changeSlide(index, patch) {
    setDraft(previous => previous.map((slide, i) => i === index ? { ...slide, ...patch } : slide));
    setNotice('');
  }

  async function submit(task, message = '') {
    setBusy(true);
    setNotice('');
    try {
      await task();
      setNotice(message);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-stock">
    <h2>Homepage slideshow</h2>
    <p>Replace the photos, edit the text or choose where each Shop Now button leads.</p>
    <form onSubmit={event => {
      event.preventDefault();
      submit(() => adminPost('storefront', { slides: draft }), 'Homepage slides saved.');
    }}>
      <div className="admin-signatures admin-home-slides">
        {draft.map((slide, index) => <fieldset key={index} disabled={busy}>
          <legend>Slide {index + 1}</legend>
          <img src={slide.image} alt={'Preview for slide ' + (index + 1)} />
          <label>Replace photo
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
              const file = event.currentTarget.files[0];
              event.currentTarget.value = '';
              if (file) submit(async () => changeSlide(index, { image: await uploadImage(file) }));
            }} />
          </label>
          <label>Heading
            <input required value={slide.title} maxLength={HOME_SLIDE_LIMITS.title}
              onChange={event => changeSlide(index, { title: event.target.value })} />
          </label>
          <label>Text under heading
            <input value={slide.line} maxLength={HOME_SLIDE_LIMITS.line}
              onChange={event => changeSlide(index, { line: event.target.value })} />
          </label>
          <label>Shop Now destination
            <select value={slide.href} onChange={event => changeSlide(index, { href: event.target.value })}>
              {Object.entries(HOME_SLIDE_LINKS).map(([path, label]) => <option key={path} value={path}>{label}</option>)}
            </select>
          </label>
        </fieldset>)}
      </div>
      <button className="btn btn-solid" disabled={busy}>{busy ? 'Working…' : 'Save homepage slides'}</button>
      <p role="status">{notice}</p>
    </form>
  </section>;
}

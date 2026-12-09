'use client';

import { useState } from 'react';
import { productPath } from '../lib/shop';

const locations = ['new', 'trousers', 'outfits', 'collections'];
const blank = { slug: '', name: '', category: 'Outfit', desc: '', price: '', oldPrice: '', sizes: [],
  colors: [], images: [], colorImages: {}, locations: ['collections'], insta: '', active: true, new: false };

async function post(path, value, mimeType = 'application/json') {
  const response = await fetch('/api/admin/' + path, { method: 'POST', headers: { 'Content-Type': mimeType },
    body: mimeType === 'application/json' ? JSON.stringify(value) : value });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'The request failed. Try again.');
  return result;
}

export default function Admin({ signedIn, products }) {
  const [product, setProduct] = useState(blank);
  const [images, setImages] = useState([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const [colorImages, setColorImages] = useState({});
  const choose = selected => {
    setProduct(selected);
    setImages(selected.images);
    setColorImages(selected.colorImages || {});
    setEditorVersion(v => v + 1);
    setNotice('');
  };
  async function run(task) {
    setBusy(true);
    setNotice('');
    try { await task(); } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  if (!signedIn) return <form onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    run(async () => { await post('login', { password: data.get('password') }); window.location.reload(); });
  }}>
    <label>Admin password <input name="password" type="password" autoComplete="current-password" required /></label>
    <button className="btn btn-solid" disabled={busy}>Sign in</button>
    <p role="status">{notice}</p>
  </form>;

  return <>
    <button className="btn btn-ghost" type="button" disabled={busy}
      onClick={() => run(async () => { await post('logout', {}); window.location.reload(); })}>Sign out</button>
    <div className="admin-grid">
      <aside>
        <h2>Products</h2>
        <button className="btn btn-ghost" type="button" onClick={() => choose(blank)} disabled={busy}>New product</button>
        <ul>{products.map(item => <li key={item.slug}>
          <button type="button" onClick={() => choose(item)} disabled={busy}>{item.name}{item.active ? '' : ' (hidden)'}</button>
        </li>)}</ul>
      </aside>
      <form key={editorVersion} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        run(async () => {
          const selectedLocations = data.getAll('locations');
          if (data.has('new') && !selectedLocations.includes('new')) selectedLocations.push('new');
          const colors = String(data.get('colors')).split('\n').filter(line => line.trim()).map(line => {
            const [name, hex] = line.split('|');
            return { name: name.trim(), hex: hex?.trim() };
          });
          await post('products', {
            originalSlug: product.slug || undefined, name: data.get('name'), slug: data.get('slug'),
            category: data.get('category'), price: Number(data.get('price')),
            oldPrice: data.get('oldPrice') ? Number(data.get('oldPrice')) : null, desc: data.get('desc'),
            insta: data.get('insta'), sizes: String(data.get('sizes')).split(',').map(v => v.trim()).filter(Boolean),
            colors, images, colorImages, locations: selectedLocations, active: data.has('active'), new: data.has('new'),
          });
          window.location.reload();
        });
      }}>
        <h2>{product.slug ? 'Edit product' : 'New product'}</h2>
        {product.slug && product.active && <a href={productPath(product.slug)}>View product page</a>}
        <label>Name <input name="name" defaultValue={product.name} maxLength={120} required /></label>
        {!product.slug && <label>URL slug <input name="slug" placeholder="Generated from the name if blank" maxLength={100} /></label>}
        <label>Category <select name="category" defaultValue={product.category}><option>Outfit</option><option>Trousers</option></select></label>
        <label>Price (Rs.) <input type="number" min="1" name="price" defaultValue={product.price} required /></label>
        <label>Original price (optional) <input type="number" min="1" name="oldPrice" defaultValue={product.oldPrice ?? ''} /></label>
        <label>Description <textarea name="desc" rows={4} defaultValue={product.desc} maxLength={2500} /></label>
        <label>Sizes <input name="sizes" placeholder="S, M, L" defaultValue={product.sizes.join(', ')} required /></label>
        <label>Colours (one per line: name | #RRGGBB)
          <textarea name="colors" defaultValue={product.colors.map(color => color.name + ' | ' + color.hex).join('\n')} />
        </label>
        <label>Instagram details link (optional) <input name="insta" type="url" defaultValue={product.insta} /></label>
        <fieldset>
          <legend>Show in</legend>
          {locations.map(location => <label key={location}><input type="checkbox" name="locations" value={location}
            defaultChecked={product.locations?.includes(location)} /> {location}</label>)}
        </fieldset>
        <fieldset>
          <legend>Storefront status</legend>
          <label><input type="checkbox" name="active" defaultChecked={product.active} /> Visible</label>
          <label><input type="checkbox" name="new" defaultChecked={product.new} /> Mark as new</label>
        </fieldset>
        <fieldset className="admin-images">
          <legend>Product images</legend>
          <label>Upload JPEG, PNG or WebP (up to 2 MB per image)
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={event => {
              const files = Array.from(event.currentTarget.files);
              event.currentTarget.value = '';
              run(async () => {
                if (images.length + files.length > 16) throw new Error('Choose up to 16 images per product.');
                for (const file of files) {
                  if (file.size > 2 * 1024 * 1024) throw new Error(file.name + ' exceeds 2 MB.');
                  const { url } = await post('media', file, file.type);
                  setImages(previous => [...previous, url]);
                }
              });
            }} />
          </label>
          <ul>{images.map((url, index) => <li key={url}>
            <img src={url} alt={'Product image ' + (index + 1)} />
            {index > 0 && <button type="button" disabled={busy}
              onClick={() => setImages(previous => [url, ...previous.filter(path => path !== url)])}>Set as cover</button>}
            <button type="button" disabled={busy} onClick={() => setImages(previous => previous.filter(path => path !== url))}>Remove</button>
          </li>)}</ul>
          {product.colors.map(color => <label key={color.name}>{color.name} photo
            <select value={images.includes(colorImages[color.name]) ? colorImages[color.name] : ''}
              onChange={event => setColorImages({ ...colorImages, [color.name]: event.target.value })}>
              <option value="">Use gallery default</option>
              {images.map((url, index) => <option value={url} key={url}>Image {index + 1}</option>)}
            </select>
          </label>)}
        </fieldset>
        <button className="btn btn-solid" disabled={busy}>Save product</button>
        <p role="status">{notice}</p>
      </form>
    </div>
  </>;
}

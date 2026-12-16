'use client';

import { useRef, useState } from 'react';
import { adminPost } from './AdminSignIn';
import AdminInventory from './AdminInventory';
import AdminStorefront from './AdminStorefront';
import { formatPrice, productPath } from '../lib/shop';

const locations = [
  ['new', 'New Arrivals'],
  ['outfits', 'Tops'],
  ['trousers', 'Bottoms'],
  ['collections', 'Collections'],
];
const blank = { slug: '', name: '', category: 'Outfit', desc: '', price: '', oldPrice: '', sizes: [],
  colors: [], images: [], colorImages: {}, colorBackImages: {}, locations: ['collections'], insta: '', active: true, new: false, quantity: '', inventoryVersion: 0 };

export default function Admin({ products, signatureImages, homeSlides, lowStock }) {
  const [product, setProduct] = useState(blank);
  const [images, setImages] = useState([]);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState('');
  const busy = Boolean(pending);
  const [editorVersion, setEditorVersion] = useState(0);
  const [colorImages, setColorImages] = useState({});
  const [colorBackImages, setColorBackImages] = useState({});
  const [visibilityUpdates, setVisibilityUpdates] = useState({});
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState({ name: '', price: '', badgeText: '' });
  const editorHeading = useRef(null);
  const archived = products.filter(item => item.archivedAt);
  const visibleProducts = products.map(item => visibilityUpdates[item.slug] || item).filter(item => !item.archivedAt &&
    (item.name + ' ' + item.category).toLowerCase().includes(search.trim().toLowerCase()));

  const choose = selected => {
    setProduct(selected);
    setImages(selected.images);
    setPreview({ name: selected.name, price: selected.price, badgeText: selected.badge?.label ?? '' });
    setColorImages(selected.colorImages || {});
    setColorBackImages(selected.colorBackImages || {});
    setEditorVersion(v => v + 1);
    setNotice('');
    requestAnimationFrame(() => editorHeading.current?.focus());
  };
  async function run(message, task) {
    setPending(message);
    setNotice('');
    try { await task(); } catch (error) { setNotice(error.message); } finally { setPending(''); }
  }

  return <>
    <div className="admin-grid">
      <aside className="admin-catalog" aria-labelledby="admin-products-title">
        <div className="admin-section-heading">
          <h2 id="admin-products-title">Products</h2>
          <button className="btn btn-solid" type="button" onClick={() => choose(blank)} disabled={busy}>Add product</button>
        </div>
        <label className="admin-search">Search products
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <ul className="admin-product-list">{visibleProducts.map(item => <li key={item.slug} className="admin-product">
          <div className="admin-product-photo">{item.images[0] && <img src={item.images[0]} alt="" loading="lazy" />}</div>
          <div className="admin-product-info">
            <strong>{item.name}</strong>
            <span>{item.category} · {formatPrice(item.price)}</span>
            <small className="admin-product-status">
              {item.quantity == null ? 'Set stock' : item.quantity === 0 ? 'Out of stock' : item.quantity <= lowStock
                ? `Low stock · ${item.quantity} left` : `${item.quantity} in stock`}
              {!item.active && ' · Hidden'}
            </small>
          </div>
          <div className="admin-product-links">
            <button className="btn btn-ghost" type="button" onClick={() => choose(item)} disabled={busy}
              aria-label={`Edit ${item.name}`}>Edit</button>
            {item.active && <a href={productPath(item.slug)} aria-label={`View ${item.name} on store`}>View on store</a>}
          </div>
        </li>)}</ul>
        {!visibleProducts.length && <p>No products found.</p>}
        {archived.length > 0 && <details>
          <summary>Deleted products</summary>
          <ul>{archived.map(item => <li key={item.slug}>
            {item.name}{' '}
            <button type="button" disabled={busy} onClick={() => run('Restoring product…', async () => {
              await adminPost('products', { originalSlug: item.slug, inventoryVersion: item.inventoryVersion, action: 'restore' });
              window.location.reload();
            })}>Restore</button>
          </li>)}</ul>
        </details>}
        {pending === 'Restoring product…' && <p role="status">{pending}</p>}
      </aside>
      <form className="admin-editor" key={editorVersion} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        run('Saving product…', async () => {
          const selectedLocations = data.getAll('locations');
          if (data.has('new') && !selectedLocations.includes('new')) selectedLocations.push('new');
          const colors = String(data.get('colors')).split('\n').filter(line => line.trim()).map(line => {
            const [name, hex] = line.split('|');
            return { name: name.trim(), hex: hex?.trim() };
          });
          await adminPost('products', {
            originalSlug: product.slug || undefined, inventoryVersion: product.inventoryVersion,
            quantity: data.get('quantity') === '' ? null : Number(data.get('quantity')),
            name: data.get('name'), slug: data.get('slug'),
            category: data.get('category'), price: Number(data.get('price')),
            oldPrice: data.get('oldPrice') ? Number(data.get('oldPrice')) : null, desc: data.get('desc'),
            insta: data.get('insta'), sizes: String(data.get('sizes')).split(',').map(v => v.trim()).filter(Boolean),
            colors, images, colorImages, colorBackImages, customizable: data.has('customizable'), badgeText: data.get('badgeText'), locations: selectedLocations, active: product.slug ? product.active : data.has('active'), new: data.has('new'),
          });
          window.location.reload();
        });
      }}>
        <h2 ref={editorHeading} tabIndex={-1}>{product.slug ? 'Edit product' : 'Add product'}</h2>
        {product.slug && <fieldset>
          <legend>Website visibility</legend>
          <p role="status">{product.active ? 'Visible on website' : 'Hidden from website'}</p>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => {
            const active = !product.active;
            run(active ? 'Showing product…' : 'Hiding product…', async () => {
              const { inventoryVersion } = await adminPost('products', {
                originalSlug: product.slug, inventoryVersion: product.inventoryVersion, action: active ? 'show' : 'hide',
              });
              const updated = { ...product, active, inventoryVersion };
              setProduct(updated);
              setVisibilityUpdates(previous => ({ ...previous, [product.slug]: updated }));
              setNotice(active ? 'Product is visible on the website.' : 'Product is hidden from the website.');
            });
          }}>{product.active ? 'Hide from website' : 'Show on website'}</button>
        </fieldset>}
        <div className="admin-product-preview" aria-label="Product preview">
          <div className="admin-product-photo">{images[0] && <img src={images[0]} alt="Product cover preview" />}</div>
          <div><small>Store preview</small><strong>{preview.name || 'Product name'}</strong>
            {Number(preview.price) > 0 && <span>{formatPrice(Number(preview.price))}</span>}
            {preview.badgeText.trim() && <span className="admin-badge-preview">{preview.badgeText.trim()}</span>}
          </div>
        </div>
        <label>Name <input name="name" value={preview.name} maxLength={120} required
          onChange={event => setPreview({ ...preview, name: event.target.value })} /></label>
        {!product.slug && <label>URL slug <input name="slug" placeholder="Generated from the name if blank" maxLength={100} /></label>}
        <label>Category <select name="category" defaultValue={product.category}><option>Outfit</option><option>Trousers</option></select></label>
        <label>Stock quantity <input type="number" min="0" max="1000000" step="1" name="quantity"
          defaultValue={product.quantity ?? ''} required /></label>
        <label>Price (Rs.) <input type="number" min="1" name="price" value={preview.price} required
          onChange={event => setPreview({ ...preview, price: event.target.value })} /></label>
        <label>Original price (optional) <input type="number" min="1" name="oldPrice" defaultValue={product.oldPrice ?? ''} /></label>
        <label>Description <textarea name="desc" rows={4} defaultValue={product.desc} maxLength={2500} /></label>
        <label>Sizes <input name="sizes" placeholder="S, M, L" defaultValue={product.sizes.join(', ')} required /></label>
        <label>Colours (one per line: name | #RRGGBB)
          <textarea name="colors" defaultValue={product.colors.map(color => color.name + ' | ' + color.hex).join('\n')} />
        </label>
        <label>View Detailing link (Instagram, optional) <input name="insta" type="url" defaultValue={product.insta} /></label>
        <fieldset>
          <legend>Show in</legend>
          {locations.map(([location, label]) => <label key={location}><input type="checkbox" name="locations" value={location}
            defaultChecked={product.locations?.includes(location)} /> {label}</label>)}
        </fieldset>
        <fieldset>
          <legend>Storefront status</legend>
          <label><input type="checkbox" name="customizable" defaultChecked={product.customizable} /> Allow custom back print (Rs. 250)</label>
          {!product.slug && <label><input type="checkbox" name="active" defaultChecked={product.active} /> Show on website</label>}
          <label><input type="checkbox" name="new" defaultChecked={product.new} /> Mark as new</label>
        </fieldset>
        <label>Badge text (optional)
          <input name="badgeText" maxLength={40} placeholder="e.g. Limited Edition" value={preview.badgeText}
            onChange={event => setPreview({ ...preview, badgeText: event.target.value })} />
        </label>
        <fieldset className="admin-images">
          <legend>Product images</legend>
          <label>Upload JPEG, PNG or WebP (up to 2 MB per image)
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={event => {
              const files = Array.from(event.currentTarget.files);
              event.currentTarget.value = '';
              if (!files.length) return;
              run('Uploading images…', async () => {
                if (images.length + files.length > 16) throw new Error('Choose up to 16 images per product.');
                for (const file of files) {
                  if (file.size > 2 * 1024 * 1024) throw new Error(file.name + ' exceeds 2 MB.');
                  const { url } = await adminPost('media', file, file.type);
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
            </select><select aria-label={color.name + " back photo"} value={images.includes(colorBackImages[color.name]) ? colorBackImages[color.name] : ''}
              onChange={event => setColorBackImages({ ...colorBackImages, [color.name]: event.target.value })}>
              <option value="">Use gallery default</option>
              {images.map((url, index) => <option value={url} key={url}>Back image {index + 1}</option>)}
            </select>
          </label>)}
        </fieldset>
        <button className="btn btn-solid" disabled={busy}>{pending === 'Saving product…' ? 'Saving…' : 'Save product'}</button>
        {product.slug && <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => {
          if (!window.confirm('Delete this product from the store? You can restore it later.')) return;
          run('Deleting product…', async () => {
            await adminPost('products', { originalSlug: product.slug, inventoryVersion: product.inventoryVersion, action: 'archive' });
            window.location.reload();
          });
        }}>Delete product</button>}
        <p role="status">{pending || notice}</p>
      </form>
    </div>
    <AdminInventory products={products} lowStock={lowStock} />
    <AdminStorefront signatureImages={signatureImages} homeSlides={homeSlides} />
  </>;
}

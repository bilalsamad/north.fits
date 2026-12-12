'use client';

import { useState } from 'react';

export default function ProductImages({ product }) {
  const [index, setIndex] = useState(0);
  const image = product.images[index];
  return <div className="product-detail-gallery" data-image-gallery>
    <div className="product-detail-main">
      {image && <img data-gallery-main src={image} alt={product.name + ' – image ' + (index + 1)} fetchPriority="high" />}
      {image && <button type="button" className="photo-expand" data-gallery-expand={index}
        aria-label="Open full-size product image" aria-haspopup="dialog" />}
    </div>
    {product.images.length > 1 && <div className="product-detail-thumbnails">
      {product.images.map((src, i) => <button key={src + i} type="button" onClick={() => setIndex(i)}
        aria-label={'Show image ' + (i + 1)} aria-pressed={i === index}>
        <img data-gallery-thumbnail src={src} alt="" loading="lazy" />
      </button>)}
    </div>}
  </div>;
}

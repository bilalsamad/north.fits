'use client';

import { useState } from 'react';

export default function ProductImages({ product }) {
  const [index, setIndex] = useState(0);
  const image = product.images[index];
  return <div className="product-detail-gallery">
    <div className="product-detail-main">
      {image && <img src={image} alt={product.name + ' – image ' + (index + 1)} fetchPriority="high" />}
    </div>
    {product.images.length > 1 && <div className="product-detail-thumbnails">
      {product.images.map((src, i) => <button key={src + i} type="button" onClick={() => setIndex(i)}
        aria-label={'Show image ' + (i + 1)} aria-pressed={i === index}>
        <img src={src} alt="" loading="lazy" />
      </button>)}
    </div>}
  </div>;
}

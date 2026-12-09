'use client';

import { useEffect, useRef } from 'react';
import { mountStorefront } from './storefront-client';

export default function StoreInteractions({ products }) {
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    mountStorefront(products);
  }, [products]);

  return null;
}

import './checkout-payment.css';
import './store-controls.css';
import './product-gallery.css';
import { StoreHeader, StoreFooter } from './StoreChrome';
import StoreInteractions from './StoreInteractions';

export default function Store({ current, products, children }) {
  return <>
    <StoreHeader current={current} />
    {children}
    <StoreFooter />
    <StoreInteractions products={products} />
  </>;
}

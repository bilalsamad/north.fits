import { notFound } from 'next/navigation';
import { getProduct, getProducts } from '../../../../lib/catalog';
import { isIndexableSite, seoMetadata, siteOrigin } from '../../../../lib/site';
import { SALE_END } from '../../../../lib/promotion';
import { hasDatabase } from '../../../../lib/db';
import { SITE_NAME, productPath, formatPrice } from '../../../../lib/shop';
import JsonLd from '../../../../components/JsonLd';
import Store from '../../../../components/Store';
import { REFERENCE_ACCEPT, PRINT_FEE } from '../../../../lib/customization';
import ProductImages from '../../../../components/ProductImages';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const description = product.desc || `Shop ${product.name} from North Fits, with delivery across Pakistan.`;
  return seoMetadata(productPath(product.slug), product.name, description, product.images[0]);
}

export default async function ProductPage({ params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const products = await getProducts();
  const origin = siteOrigin();
  const path = productPath(product.slug);
  const categoryPath = product.category === 'Trousers' ? '/bottoms' : '/tops';
  const categoryName = product.category === 'Trousers' ? 'Bottoms' : 'Tops';
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: categoryName, path: categoryPath },
    { name: product.name, path },
  ];
  const structuredData = isIndexableSite() && [
    {
      '@type': 'Product',
      name: product.name,
      url: origin + path,
      ...(product.desc && { description: product.desc }),
      ...(product.images.length > 0 && { image: product.images.map(image => origin + image) }),
      brand: { '@type': 'Brand', name: SITE_NAME },
      ...(hasDatabase() && { offers: {
        '@type': 'Offer',
        url: origin + path,
        price: product.price,
        priceCurrency: 'PKR',
        availability: 'https://schema.org/' + (product.inStock ? 'InStock' : 'OutOfStock'),
      } }),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: origin + crumb.path,
      })),
    },
  ];
  return <Store current={path} products={products}>
    <main className="product-detail container">
      <nav aria-label="Breadcrumb" className="crumb">
        <a href="/">Home</a>{' / '}<a href={categoryPath}>{categoryName}</a>{' / '}
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="product-detail-grid">
        <ProductImages product={product} />
        <section>
          <p className="eyebrow">{product.category}</p>
          <h1>{product.name}</h1>
          {product.customizable && <p className="product-stock-status">Customization available</p>}
          <div className="price coupon-price-preview" data-coupon-price={product.inStock === false ? 0 : product.price}>
            <span data-coupon-base>{formatPrice(product.price)}</span>{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
            <strong data-coupon-price-result hidden />
          </div>
          {product.inStock === false ? <p className="product-stock-status">Out of stock</p> :
            Date.now() < SALE_END && <form className="cart-coupon product-coupon" data-coupon-form>
              <label htmlFor="product-coupon-code">Coupon code</label>
              <div className="cart-coupon-field">
                <input id="product-coupon-code" name="coupon" placeholder="Enter coupon" maxLength={32} autoComplete="off" />
                <button className="btn btn-ghost" type="submit">Apply</button>
                <button className="btn btn-ghost" type="button" data-coupon-remove hidden>Remove</button>
              </div>
              <p data-coupon-status role="status"></p>
            </form>}
          <form className="product-detail-options" data-product-order={product.slug}>
            <fieldset className="product-choices">
              <legend>Size</legend>
              <div>{product.sizes.map(size => <label key={size}>
                <input name="size" type="radio" value={size} required /><span>{size}</span>
              </label>)}</div>
            </fieldset>
            {product.colors.length > 0 && <fieldset className="product-choices">
              <legend>Colour</legend>
              <div>{product.colors.map((color, index) => <label key={color.name}>
                <input name="color" type="radio" value={color.name} defaultChecked={index === 0} />
                <span><i style={{ backgroundColor: color.hex }} aria-hidden="true" />{color.name}</span>
              </label>)}</div>
            </fieldset>}
            {product.customizable && <label className="co-field">
              Add reference picture for print (optional)
              <input name="printReference" type="file" accept={REFERENCE_ACCEPT} disabled={product.inStock === false} />
              <small>Customization charges are extra: Rs. {PRINT_FEE} per hoodie. JPEG, PNG or WebP, up to 1 MB.</small>
            </label>}
            <button type="submit" className="btn btn-solid" disabled={product.inStock === false}>
              {product.inStock === false ? 'Out of stock' : 'Add to cart'}
            </button>
          </form>
          <p className="product-detail-description">{product.desc}</p>
          {product.insta && <a className="product-instagram" href={product.insta} target="_blank" rel="noreferrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1"/></svg>
            {product.customizable ? "View Detailing" : "View on Instagram"}
          </a>}
        </section>
      </div>
      {structuredData && <JsonLd data={{ '@context': 'https://schema.org', '@graph': structuredData }} />}
    </main>
  </Store>;
}

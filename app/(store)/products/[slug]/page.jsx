import { notFound } from 'next/navigation';
import { getProduct, getProducts } from '../../../../lib/catalog';
import { seoMetadata, siteOrigin } from '../../../../lib/site';
import { productPath, formatPrice } from '../../../../lib/shop';
import Store from '../../../../components/Store';
import ProductImages from '../../../../components/ProductImages';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  return seoMetadata(productPath(product.slug), product.name, product.desc || product.name, product.images.slice(0, 1));
}

export default async function ProductPage({ params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const products = await getProducts();
  const origin = siteOrigin();
  const path = productPath(product.slug);
  const structuredData = origin && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.desc,
    image: product.images.map(image => origin + image),
    brand: { '@type': 'Brand', name: 'North Fits' },
    offers: {
      '@type': 'Offer', url: origin + path, price: product.price, priceCurrency: 'PKR',
          },
  };
  return <Store current={path} products={products}>
    <main className="product-detail container">
      <a className="text-link" href="/collections">Back to collections</a>
      <div className="product-detail-grid">
        <ProductImages product={product} />
        <section>
          <p className="eyebrow">{product.category}</p>
          <h1>{product.name}</h1>
          <p className="price">{formatPrice(product.price)}{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</p>
          <p className="product-detail-description">{product.desc}</p>
          {product.insta && <a className="text-link" href={product.insta} target="_blank" rel="noreferrer">View details on Instagram</a>}
          <form className="product-detail-options" data-product-order={product.slug}>
            <label>Size <select name="size" required defaultValue="">
              <option value="" disabled>Select a size</option>
              {product.sizes.map(size => <option key={size}>{size}</option>)}
            </select></label>
            {product.colors.length > 0 && <label>Colour <select name="color" defaultValue={product.colors[0].name}>
              {product.colors.map(color => <option key={color.name}>{color.name}</option>)}
            </select></label>}
            <button type="submit" className="btn btn-solid">Add to cart</button>
            <button type="button" className="btn btn-ghost" data-product="" data-index={products.findIndex(item => item.slug === product.slug)}>
              Quick view and zoom
            </button>
          </form>
        </section>
      </div>
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
      }} />}
    </main>
  </Store>;
}

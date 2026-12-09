import { notFound } from 'next/navigation';
import { getProduct, getProducts } from '../../../../lib/catalog';
import { isIndexableSite, seoMetadata, siteOrigin } from '../../../../lib/site';
import { hasDatabase } from '../../../../lib/db';
import { SITE_NAME, productPath, formatPrice } from '../../../../lib/shop';
import JsonLd from '../../../../components/JsonLd';
import Store from '../../../../components/Store';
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
            <button type="submit" className="btn btn-solid" disabled={product.inStock === false}>
              {product.inStock === false ? 'Out of stock' : 'Add to cart'}
            </button>
            <button type="button" className="btn btn-ghost" data-product="" data-index={products.findIndex(item => item.slug === product.slug)}>
              Quick view and zoom
            </button>
          </form>
        </section>
      </div>
      {structuredData && <JsonLd data={{ '@context': 'https://schema.org', '@graph': structuredData }} />}
    </main>
  </Store>;
}

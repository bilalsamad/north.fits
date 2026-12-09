import { notFound } from 'next/navigation';
import { getSignatureImages } from '../../../lib/signature-images';
import { getProducts } from '../../../lib/catalog';
import { isIndexableSite, seoMetadata, siteOrigin, SITE_LOGO, storefrontPages } from '../../../lib/site';
import { SITE_NAME } from '../../../lib/shop';
import * as Pages from '../../../components/ShopPages';
import JsonLd from '../../../components/JsonLd';
import Store from '../../../components/Store';

export const dynamic = 'force-dynamic';

const content = {
  '/': Pages.IndexPageContent,
  '/about': Pages.AboutPageContent,
  '/arrivals': Pages.ArrivalsPageContent,
  '/bottoms': Pages.BottomsPageContent,
  '/tops': Pages.TopsPageContent,
  '/collections': Pages.CollectionsPageContent,
};

async function pathname(params) {
  const { page = [] } = await params;
  const path = '/' + page.join('/');
  if (!Object.hasOwn(storefrontPages, path)) notFound();
  return path;
}

export async function generateMetadata({ params }) {
  const path = await pathname(params);
  const { title, description } = storefrontPages[path];
  return seoMetadata(path, title, description);
}

export default async function ShopPage({ params }) {
  const path = await pathname(params);
  const Content = content[path];
  const [products, signatureImages] = await Promise.all([
    getProducts(), path === '/' || path === '/collections' ? getSignatureImages() : null,
  ]);
  const origin = siteOrigin();
  return <Store current={path} products={products}>
    <Content products={products} signatureImages={signatureImages} />
    {path === '/' && isIndexableSite() && <JsonLd data={{
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': origin + '/#organization',
      name: SITE_NAME,
      url: origin + '/',
      logo: origin + SITE_LOGO,
    }} />}
  </Store>;
}

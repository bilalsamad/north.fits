import { isIndexableSite, siteOrigin } from '../lib/site';

export const dynamic = 'force-dynamic';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    ...(isIndexableSite() && { sitemap: siteOrigin() + '/sitemap.xml' }),
  };
}

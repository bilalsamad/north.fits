import 'server-only';

export function siteOrigin() {
  if (!process.env.SITE_URL) return undefined;
  const url = new URL(process.env.SITE_URL);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('SITE_URL must be an HTTP(S) site origin');
  }
  return url.origin;
}

export function seoMetadata(path, title, description, images = []) {
  const origin = siteOrigin();
  return {
    title,
    description,
    alternates: origin ? { canonical: origin + path } : undefined,
    openGraph: { title, description, ...(origin ? { url: origin + path, images } : {}) },
  };
}

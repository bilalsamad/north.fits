import './globals.css';
import { SITE_LOGO, STORE_DESCRIPTION, isIndexableSite, siteOrigin } from '../lib/site';

const origin = siteOrigin();

export const metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title: { default: 'North Fits', template: '%s | North Fits' },
  description: STORE_DESCRIPTION,
  icons: { icon: SITE_LOGO },
  robots: { index: isIndexableSite(), follow: true },
  verification: isIndexableSite() && process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function Layout({ children }) {
  return <html lang="en-PK"><body>{children}</body></html>;
}

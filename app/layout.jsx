import './globals.css';
import { siteOrigin } from '../lib/site';

const origin = siteOrigin();
export const metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title: { default: 'North Fits', template: '%s | North Fits' },
  description: 'Shop North Fits hoodies, tops and tailored trousers in Pakistan.',
  icons: { icon: '/NORTH%20FITS%20LOGO.png' },
};

export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}

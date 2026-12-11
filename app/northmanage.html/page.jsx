import { redirect } from 'next/navigation';
import { adminConfigured, isAdmin } from '../../lib/admin-session';
import { getAdminProducts, LOW_STOCK } from '../../lib/catalog';
import { getHomeSlides } from '../../lib/home-slide-settings';
import { getSignatureImages } from '../../lib/signature-images';
import Admin from '../../components/Admin';
import AdminNavigation from '../../components/AdminNavigation';
import AdminSignIn from '../../components/AdminSignIn';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Store Admin', robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }) {
  const configured = adminConfigured();
  const signedIn = await isAdmin();
  const { ordersPage } = await searchParams;
  // Keep existing order-history bookmarks working after the move to a separate page.
  if (signedIn && ordersPage !== undefined) {
    redirect('/northmanage.html/sales?ordersPage=' + encodeURIComponent(String(ordersPage)));
  }
  const [products, signatureImages, homeSlides] = signedIn
    ? await Promise.all([getAdminProducts(), getSignatureImages(), getHomeSlides()])
    : [[], [], []];

  return <main className="container admin">
    <header><p className="eyebrow">North Fits</p><h1>{signedIn ? 'Product management' : 'Store Admin'}</h1><a href="/">View storefront</a></header>
    {signedIn ? <>
      <AdminNavigation section="products" />
      <Admin products={products} signatureImages={signatureImages} homeSlides={homeSlides} lowStock={LOW_STOCK} />
    </> : configured ? <AdminSignIn />
      : <p role="status">Admin email verification opens after MongoDB and the mail server are connected.</p>}
  </main>;
}

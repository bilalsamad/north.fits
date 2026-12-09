# North Fits Copy

Next.js storefront and admin for the separate `north.fits` repository.

## Local setup

1. Use Node.js 22 or newer. Run `npm ci`.
2. Copy `.env.example` to `.env.local`. The seeded catalog is browsable with no credentials.
3. Run `npm run dev` and open `http://localhost:3000`. Run `npm run build` to verify a production build.

## Catalog, admin and orders

Set `MONGODB_URI` for your MongoDB database and use a separate database name
for the copy, such as the default `northfits_copy`. The first database-backed
catalog read seeds the seven imported products. An existing product is never
overwritten by the seed. Checkout requires MongoDB, revalidates the price and
variants, and saves the order before showing a receipt.

Set `ADMIN_PASSWORD` to a unique password of at least 12 characters and
`ADMIN_SESSION_SECRET` to a separately generated random secret of at least
32 characters. On an HTTPS host, set `SITE_URL` to the same HTTPS origin.
Open `/admin.html` to manage listings, upload images and view recent orders.
New products get a unique `/products/<slug>` address. Editing a product
preserves its address. Uncheck **Visible** to take a listing off the storefront.
Uploads accept JPEG, PNG and WebP files up to 2 MB each, stored in MongoDB.

`NEXT_PUBLIC_INQUIRY_EMAIL` optionally enables the existing FormSubmit
notifications during a build. Use a mailbox authorized for this copy.
The admin order list is the source for persisted orders.

## Domain and SEO

Set `SITE_URL` to the final public origin, for example `https://your-domain.store`,
in the production deployment and redeploy. It supplies canonical URLs,
Open Graph and Twitter share cards, product and breadcrumb structured data,
and the sitemap. Without `SITE_URL`, and on Vercel preview deployments,
pages request no indexing and the sitemap remains empty.

Verify the domain property in Google Search Console with the DNS TXT record
it provides. For HTML-tag verification of a URL-prefix property, set the
optional `GOOGLE_SITE_VERIFICATION` to the tag's content value and redeploy.
Submit `https://your-domain.store/sitemap.xml` after the production site and
database are live. Check one live product with URL Inspection and Rich Results
Test. Structured offers display the catalog price in PKR when the database is
configured.

The previous storefront `.html` URLs redirect to their new routes. The admin
login is excluded from search indexing. Use the DNS records supplied by the
hosting project when connecting a domain.

# North Fits Copy

Next.js storefront and admin for the separate `north.fits` repository.

## Local setup

1. Use Node.js 22 or newer. Run `npm ci`.
2. Copy `.env.example` to `.env.local`. The seeded catalog is browsable with no credentials.
3. Run `npm run dev` and open `http://localhost:3000`. Run `npm run build` to verify a production build.

## Catalog, admin and orders

Set `MONGODB_URI` for a MongoDB replica set, such as an Atlas cluster, and use
a separate database name for the copy, such as `northfits_copy`. The first
database-backed catalog read seeds the seven imported products without
overwriting existing products. Assign each seeded product a real stock
quantity before taking orders. Stock is shared across a product's sizes
and colours. Checkout verifies prices, saves the order and deducts stock
together in one database transaction.

Open `/admin.html` on HTTPS. The only allowed email is
`salels.northfits@gmail.com`. Sign-in sends a single-use code that expires
after ten minutes, with retry limits and an eight-hour session. There is no
password login or public signup. Set `ADMIN_SESSION_SECRET` to a separate random
secret of at least 32 characters and configure server-side `SMTP_*` settings
before using the admin. For Gmail SMTP, use an app password belonging to an
eligible account with two-step verification enabled.

Admin can add, edit, hide, delete or restore products; configure product
images and quantities; replace the two signature images; and inspect order
history, sales totals and saved receipts. Deleted products leave the catalog
and retain their history. Original receipts are snapshots unaffected by
subsequent product changes. Stock alerts show at five or fewer, with an
optional sound while the admin tab is open. JPEG, PNG and WebP uploads are
limited to 2 MB per image and stored in MongoDB.

Order emails go to `salels.northfits@gmail.com` using the same SMTP transport.
The database tracks pending delivery and retries. Set a random
`CRON_SECRET` on the Vercel production project to authorize the scheduled
retry route. The ten-minute retry schedule needs a Vercel plan that supports
that frequency. `NEXT_PUBLIC_INQUIRY_EMAIL` is optional and applies only to
the existing FormSubmit storefront inquiry form.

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

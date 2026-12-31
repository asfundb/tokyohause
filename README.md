# tokyohause

Coming soon page for tokyohause.com, built with Astro and the Node adapter.

    npm install
    npm run dev      # http://localhost:4325
    npm run build
    npm start

## Email sign-ups

Saved as `email,date` rows in `~/tokyohause-data/signups.csv` on whichever
machine runs the site. Set `SIGNUPS_FILE` to store them somewhere else.

## Hosting

Needs Node hosting (not static-only), because the sign-up form posts to
`/api/subscribe`. Build with `npm run build`, start with `npm start`.

## Shop (the `shop` branch)

Headless Shopify: home, `/shop`, `/collections/<category>`, `/search`, `/account`
and `/cart`. The home page replaces the coming soon page. With nothing set it
shows a demo catalogue from mock.shop. To use a real store, set these where the
site runs (or in `.env` locally):

- `SHOPIFY_STORE_DOMAIN`, e.g. `your-store.myshopify.com`
- `SHOPIFY_PRIVATE_TOKEN`, the Storefront API private token from the Headless channel
- `SHOPIFY_ACCOUNT_URL`, the customer sign-in address from Shopify

Also create a collection for each category in `src/lib/categories.ts`.

Don't merge into `main` before those are set: `main` deploys to tokyohause.com.

Brand pages come from each product's Vendor field in Shopify. The demo assigns
real brand names to sample products (`src/lib/brands.ts`), so don't publish it
in demo mode.

Before launch: fill every highlighted `<mark>` on `/about`, `/delivery`,
`/returns` and `/contact`, add logos to `src/assets/brands/`, and check the
brand introductions in `src/lib/brands.ts`.

## Free PDFs

`/free` lists the PDFs in `src/lib/printables.ts`; the files go in `src/printables/`.
Downloading needs an email, which is saved to `signups.csv` (marked `free-pdf`)
and added to Resend contacts. A cookie then lets that browser download the rest.
`downloads.csv`, beside the sign-up list, has a line for each download.
The PDFs are made by `scripts/printables/calendars.mjs`, `papers.mjs` and `planners.mjs`, which need Google Chrome.
The plan for which PDFs to make is in `docs/free-pdfs.md`.

## Local product preview

Before a store is connected, `src/data/catalogue.local.json` (with a photo for each variant at `public/catalogue/<handle>--<code>.jpg`) replaces the sample products. Both are ignored by Git because the data comes from the supplier's catalogues and the photos from the makers (their official stores; Midori's from the catalogue): don't commit or publish them without permission. Without these files the demo shows the mock.shop samples.

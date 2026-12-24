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

Headless Shopify: `/shop`, `/shop/<product>` and `/cart`. With nothing set it
shows a demo catalogue from mock.shop. To use a real store, set these where the
site runs (or in `.env` locally):

- `SHOPIFY_STORE_DOMAIN`, e.g. `your-store.myshopify.com`
- `SHOPIFY_PRIVATE_TOKEN`, the Storefront API private token from the Headless channel
- `SHOPIFY_COLLECTION`, optional collection handle to show (default: all products)

Don't merge into `main` before those are set: `main` deploys to tokyohause.com.

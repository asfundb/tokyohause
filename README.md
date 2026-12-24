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

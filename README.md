<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b24ab588-7030-4e6d-b3db-9efbb5901e7e

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy [.env.example](.env.example) to `.env.local` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to your Supabase project's URL and publishable/anon key.
3. In the Supabase Dashboard, open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql) to create the tables and booking policies.
4. To enable the AI Design Studio, also set `GEMINI_API_KEY` in `.env.local`.
5. Run the app:
   `npm run dev`

The server loads `.env.local` first, then `.env`. Booking submissions are inserted into the Supabase `bookings` table when configured; the booking response shows a storage warning if Supabase is unavailable.

## Deploy to Netlify with automatic updates

1. Push this project to a GitHub repository. Keep `.env.local` out of Git; it is ignored.
2. In Netlify, choose **Add new site → Import an existing project**, connect GitHub, and select the repository. The included [`netlify.toml`](netlify.toml) configures the Vite build and Express API function.
3. In the Netlify site settings, add the needed environment variables: `SUPABASE_URL` and `SUPABASE_ANON_KEY`; add `GEMINI_API_KEY` for AI design, and the email/SMS provider variables from `.env.example` if those notifications are required.
4. Deploy the site. After setup, commit and push changes to the connected production branch; Netlify builds and deploys them automatically.

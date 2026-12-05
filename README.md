# Alloy — City parking and EV charging

A responsive city mobility demo with separate screens for overview, location search, reservation requests, usage history, saved places, settings, and issue reports. Location directions open Google Maps for the selected place.

## Deploy on Render with Supabase

### 1. Create the database tables

In Supabase, open **SQL Editor**, paste the contents of `database.sql`, and run it. This creates the `reservation_requests` and `reports` tables.

### 2. Add server-only database settings

In Render, open your web service → **Environment** and add:

- `SUPABASE_URL` — your Supabase Project URL
- `SUPABASE_SECRET_KEY` — your Supabase secret key

Keep the secret key in Render only. Never place it in `index.html` or commit it to GitHub. Save the environment changes.

### 3. Deploy these files together

Place `Dockerfile`, `index.html`, `package.json`, `server.js`, `database.sql`, and `README.md` at the root of the GitHub repository connected to Render. Commit the changes to the service's deployment branch and wait for Render to finish deploying. This bundle uses the Dockerfile.

### 4. What to expect

- Reservation buttons submit a request to `/api/reservations`; successful requests are written to Supabase and also shown in the visitor's browser history.
- Problem reports submit to `/api/reports` and are written to Supabase.
- Google Maps directions are opened for the selected destination.
- Preferences and the visitor's own request list are stored in that browser.

## Prototype data limits

Parking and charger locations, prices, connector details, and availability counts are illustrative sample data. They are not connected to live parking operators or charger networks. A saved reservation is a request, not a confirmed booking. Connect verified operator inventory and booking APIs before advertising live availability or confirmed reservations.

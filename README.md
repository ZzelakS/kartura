# Karturah

Perfumes, bags and purses from Baltimore, the Karturah Fragrance Bar, and online appointments with deposits.

**Stack:** Vite, React 18, TypeScript, Tailwind, Three.js (the hero), Convex (database, auth, server functions), Stripe Checkout, Resend (email), ImageKit (photos).

This version rebuilds the site on the same architecture as Calary Beauty (a Vite single-page app with a Convex backend), so the admin dashboard, products, appointments, calendar, orders, newsletter and Stripe payments all work the same way. The design is new.

---

## Run it locally

```bash
npm install
npx convex dev                 # creates the Convex project, writes VITE_CONVEX_URL to .env.local
npx @convex-dev/auth           # one time: sets the auth keys on the deployment
npx convex env set ADMIN_EMAILS "simisolashitta@yahoo.com"
npm run dev                    # http://localhost:5173
```

Open `/admin`, create an account with an address from `ADMIN_EMAILS`, and you are in.
Without `VITE_CONVEX_URL` the site still loads, but the shop and appointments are empty and `/admin` explains what is missing.

## Deploy

1. **Convex:** `npx convex deploy`, then set the production environment variables listed in `.env.example` (`ADMIN_EMAILS`, `SITE_URL`, Stripe, Resend, ImageKit).
2. **Vercel:** this is now a Vite app, not Next.js. `vercel.json` sets the framework, but also check *Project Settings > Build & Development > Framework Preset* says **Vite**. Add `VITE_CONVEX_URL` and the other `VITE_` values from `.env.example`.
3. **Stripe:** add a webhook endpoint at `https://<your-deployment>.convex.site/stripe-webhook` and put its signing secret in `STRIPE_WEBHOOK_SECRET`. Start with `STRIPE_MODE=test`.

> **Use a new Convex deployment.** The previous Karturah site stored products and orders in a different shape. This version will not deploy onto that data, so create a fresh Convex project (or export, then clear, the old tables first). Photos already in ImageKit are unaffected: paste their URLs into the new product form.

## Running the shop (Admin)

| Tab | What it does |
| --- | --- |
| **Products** | Add, edit, hide or delete. Perfumes can have sizes (15, 50, 100 ml), each with its own price and optional sale price. Tick *Coming soon* to show a piece with no price or buy button. Tick *In stock* off to show Sold out. *Load previous scents as drafts* brings in the 15 perfumes from the old site as hidden drafts with no prices. |
| **Appointment types** | The things people can book: consultations, the Fragrance Bar, favors. Each has options with their own price and length, a $20 or $50 deposit, and an add-ons list. *Load starter appointments* adds three templates **hidden**, with placeholder prices. |
| **Appointments** | Paid bookings, with status, notes and reschedule. |
| **Calendar** | Day view of bookings, holds and blocked time. Block off time you are unavailable. |
| **Orders** | Product orders, refunds. |
| **Newsletter** | Confirmed subscribers, CSV export. |

Customers only ever see products that are visible and appointment types that are switched on.

## Things to check before launch

These are values I could not know. Each is one line to change.

- **WhatsApp number:** the old site still had a placeholder. Set `VITE_WHATSAPP_NUMBER`.
- **Appointment prices and descriptions:** the starter prices are placeholders (see `shared/services.ts`). Set real ones in Admin before turning anything on.
- **Booking hours:** Tuesday to Saturday, 11am to 7pm Eastern, taken from the old site. Change them in `shared/bookingHours.ts`. Events on Sundays or evenings need a wider window.
- **Delivery fee:** flat $10 per order, free local pickup (`shared/pricing.ts`).
- **Policies:** `src/data/policies.ts` is a draft (24-hour reschedule notice, 7-day damage claims). Edit it to match how you work.
- **Email footers:** set `MAILING_ADDRESS` to a real postal address. US law requires one on marketing email.

## Where things live

```
convex/          backend: products, services, scheduling, appointments, orders, newsletter, stripe, imagekit
shared/          rules used by both browser and server (pricing, booking hours, validation)
src/components/  storefront        src/admin/   dashboard        src/three/   the hero shader
src/data/        content: media.ts (every photo), story.json, policies.ts, contact.ts
tools/payment-tests/   the test runner (npm test)
scripts/check-media.mjs   fails the build if a picture is used twice
```

## Design notes

- Marcellus for headlines, Hanken Grotesk for text, both self-hosted. Gold is used like a pen line, never a fill.
- Motion: a staged hero, one-time reveals on scroll, slow hover zooms, sliding drawers, and inertial scrolling for mouse users. Everything switches off for people who prefer reduced motion.
- No arrows on links. Image viewer controls keep theirs, since they are buttons.
- **Each photograph appears once.** `src/data/media.ts` is the single list, and `npm run build` runs `check-media` to enforce it. Photos left out (near-duplicates, and two films) are in `assets-unused/`.

## Tests

```bash
npm test          # 62 tests: payments, bookings, products, newsletter, rendering
npm run typecheck
```

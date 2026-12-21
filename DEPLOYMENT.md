# MOJO — Deployment Checklist

Work through this top to bottom on a **staging** site first, then repeat on production.

## Quick path (recommended setup, about an hour once you have the accounts)

| Part | Suggested service | Notes |
|---|---|---|
| Database | MongoDB Atlas, free M0 cluster, region near you | Create a database user with its own password. Name the database in the connection string, e.g. `.../mojo?retryWrites=true`. |
| Backend (Node API) | Render, Railway or Fly.io | Root folder `server`, build `npm ci --omit=dev`, start `npm start`, health check path `/api/health`. Free tiers usually **sleep when idle**, so the first visitor waits; for a business site use a small always-on paid plan (check current pricing). |
| Frontend (static) | Cloudflare (Workers static assets), Netlify or Vercel | Root folder `client`, build `npm run build`, output `dist`. Cloudflare: `client/wrangler.jsonc` makes refreshes on `/shop` or `/admin/...` work (deploy command `npx wrangler deploy`). Vercel: `vercel.json` does it. For Netlify, add a `client/public/_redirects` file containing `/*  /index.html  200` (do not keep it on Cloudflare, which handles this itself). |
| Domain | Any registrar | `www.yourdomain` for the site and `api.yourdomain` for the API, so the login cookie can stay `SameSite=Strict`. |

Steps:
1. **Atlas:** create the cluster, a database user, and allow network access. Hosts with changing IPs need `0.0.0.0/0`; with a strong password that is acceptable on the free tier.
2. **Backend:** deploy `server/`, paste the variables from section 2, and open `https://<api>/api/health`.
3. **Check the variables before and after you deploy:** `npm run check:env -- path\to\copy-of-production.env` (in `server/`). Fix every ❌. Run `npm run check:env` on the host too. It never prints secrets.
4. **Frontend:** set `VITE_API_URL=https://<api>/api` as a **build-time** variable, build, deploy. If you change it you must rebuild.
5. **Your current data:** your working data lives in the database named `test`. To move it: `npm run backup` against the old database, put the NEW connection string in `server/.env`, then `npm run restore -- <backup-folder> --yes`. Do not reuse the development `JWT_SECRET` in production.
6. **First admin:** register on the live site, then set that user's `role` to `admin` in Atlas (section 5). Never run the seed script there.
7. Work through sections 5 to 8 below on the staging site first.

**Staging on the hosts' free addresses** (e.g. `*.onrender.com` and `*.netlify.app`): the site and API are on different domains, so logins will fail with the strict cookie. For staging only, set `COOKIE_SAMESITE=none` on the backend (needs https; `check:env` flags it as a reminder). Remove it once both sit under your own domain.

## 0. Before anything else
- [ ] `git init`, make a first commit. Confirm `.env` files are NOT committed (they are in `.gitignore`).
- [ ] Decide hosting: frontend (static files) + backend (Node 20+) + MongoDB.
- [ ] Decide domains. **Recommended: same site**, e.g. `www.example.com` (frontend) and `api.example.com` (backend).
      The login cookie is `SameSite=Strict` in production, which works when both share the same registrable domain.
      If they must be on different domains, set `COOKIE_SAMESITE=none` on the backend (it then also forces `Secure`, so HTTPS is required).

## 1. Database (MongoDB)
- [ ] Use a managed MongoDB (e.g. Atlas) with a **dedicated database user** (not admin), strong password.
- [ ] Restrict network access to your backend host's IP.
- [ ] Turn on automated backups and test one restore. The free Atlas tier (M0) has **no** automatic backups, so use the built-in script:
      - `npm run backup` (in `server/`) saves every collection to `backups/mojo-backup-<date>/` and keeps the newest 14
        (`--keep 30` to change, `--out "D:\path"` to save elsewhere, e.g. a synced cloud folder). Run it daily; on Windows use Task Scheduler,
        on a server use cron, e.g. `0 3 * * * cd /app/server && npm run backup`.
      - `npm run restore -- <backup-folder>` shows what a backup holds and changes nothing; add `--yes` to load it into empty collections,
        and `--yes --drop` to replace existing data. Restart the server afterwards so indexes are rebuilt.
      - Backups contain customer data and password hashes: store them privately (the `backups/` folder is git-ignored) and copy them off the server.
      - Try one restore into a scratch database before you rely on it.
- [ ] **NEVER run `npm run seed` against the live database.** It deletes ALL users, products, categories, settings and pages,
      and creates admin accounts with known passwords (`seed/seedData.js`).

## 2. Backend environment variables (`server/.env` on the host)
| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | whatever the host expects |
| `MONGODB_URI` | production connection string |
| `JWT_SECRET` | 64+ random chars (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). Use a NEW one, not the dev one |
| `JWT_EXPIRES_IN` / `JWT_COOKIE_EXPIRES_IN` | `7d` / `7` |
| `COOKIE_SAMESITE` | optional: `strict` (default in production), `lax`, or `none` (only if the website and API are on different domains) |
| `CLIENT_URL` | exact frontend URL, e.g. `https://www.example.com` (used for CORS, emails, Google redirect) |
| `CLOUDINARY_CLOUD_NAME`, `_API_KEY`, `_API_SECRET` | needed for product image uploads |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | needed for password-reset / welcome emails **and the new-inquiry alert emails** |
| `EMAIL_FROM` | a real address on a domain you own (the current default `...co.Canada` is not valid) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | only if you want Google sign-in |

- [ ] The server refuses to start in production if `JWT_SECRET` is short or looks like a placeholder.
- [ ] Email: set up SPF/DKIM/DMARC for your sending domain or reset emails will land in spam.
      Create an account with a mail provider (e.g. Brevo or Resend), verify your sending address or domain there, copy its SMTP host, port 587,
      login and SMTP key into `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and set `EMAIL_FROM` to the verified sender.
      **On Render's free plan use `SMTP_PORT=2525`.** The usual ports (587, 465, 25) are blocked there, so password-reset emails fail with
      "Failed to send password reset email" even though the same settings work on your own computer. Brevo accepts 2525 everywhere.
      Then run `npm run email:test -- you@yourdomain.com` (in `server/`): it logs in, sends one real message and explains common errors.
      Also run a password reset and send a test inquiry to confirm the alert arrives (Admin → Settings → inquiry alert email).
- [ ] Google sign-in: in Google Cloud Console add the redirect URI `https://api.example.com/api/auth/google/callback`
      and the authorised origin of your frontend.

## 3. Frontend build
- [ ] In `client/`, set `VITE_API_URL` (e.g. `https://api.example.com/api`) — see `client/.env.example`.
      If frontend and API share one domain via a reverse proxy, leave it unset (defaults to `/api`).
- [ ] `npm ci && npm run build` → upload the `dist/` folder.
- [ ] Configure the static host for **SPA fallback** (every unknown path serves `index.html`), otherwise
      refreshing `/shop`, `/inquiry` or `/admin/...` gives 404.
- [ ] Confirm `public/videos/mojo-hero.mp4` is deployed (check its size/loading speed on mobile).
- [ ] Add security headers on the frontend host: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
      `X-Frame-Options: DENY`, `Referrer-Policy`, and a Content-Security-Policy.

## 4. Backend deployment
- [ ] `npm ci --omit=dev`, start with `npm start` (NOT `npm run dev`).
- [ ] Run under a process manager (PM2, systemd, or the host's own) so it restarts after a crash.
- [ ] HTTPS only (redirect HTTP → HTTPS). The app already sets `trust proxy` in production for hosts behind a proxy.
- [ ] Health check: `GET /api/health` should return `success: true`.
- [ ] Logs go to stdout — make sure the host keeps them. Consider error monitoring (e.g. Sentry).

## 5. First-time data setup (production)
- [ ] Create the first admin **without the seed script**: register normally, then set `role: "admin"` on that user
      in the database (e.g. via Atlas / mongosh).
- [ ] Use a strong, unique admin password. Make sure NO `admin@gmail.com / Admin123` or `*@mojosoftdrinks...` seed accounts exist.
- [ ] Admin → Settings: set **Email for new-inquiry alerts** (up to 5 addresses; needs SMTP working) and send a test inquiry to confirm the alert arrives.
- [ ] Admin → Settings: set **WhatsApp number** (digits only with country code, e.g. `14165551234`), site name, phone, email, social links.
- [ ] Create categories and products (set stock in cartons, minimum cartons, pack size, images).
- [ ] Product photos: add the Cloudinary keys, then run `npm run import:photos -- --list` / `--dry-run` / the real import (see README → Product photos). Check a few products on a phone.
- [ ] Create static pages: `about-us`, `privacy-policy`, `terms-and-conditions`, `refund-returns` (footer links point to these).
- [ ] Fix content that still says UK/£/"United Kingdom" if it doesn't apply to your business.

## 6. Test on staging (every item, on desktop AND a real phone)
- [ ] Browse shop and product pages — **no prices visible anywhere** (also check page source / network tab).
- [ ] Add to inquiry list → fill details → send → WhatsApp opens with the right message to the right number (iPhone and Android).
- [ ] Inquiry appears in Admin → Inquiries with a reference; status changes save.
- [ ] Quantity cannot exceed stock; out-of-stock products can't be inquired.
- [ ] Register, log in, log out, refresh the page (stays logged in), wrong password (rate limit message after repeated failures).
- [ ] Forgot password: email arrives, link works, new password accepted, old one rejected.
- [ ] Google sign-in (if enabled).
- [ ] Admin: create/edit/delete product, upload images, categories, pages, newsletter list, customers.
- [ ] Reviews: submit as customer → appears under pending → approve → visible, rating updates.
- [ ] Logged-in as admin you do NOT see inquiry buttons (expected).
- [ ] `/cart`, `/checkout` and `/account/orders` show the "Page not found" page; `/api/orders/*` and `/api/payments/*` return 404 (the shop code was removed).

## 7. Security checks before launch
- [ ] `npm audit --omit=dev` in both `server/` and `client/` → 0 vulnerabilities.
- [ ] No secrets in the repository or frontend bundle; `.env` not publicly reachable.
- [ ] CORS only allows your real frontend origin (try a request from another origin).
- [ ] Rate limiting works behind your proxy (the limiter must see the real visitor IP, not the proxy's).
- [ ] Optional hardening: log out other sessions after password change; per-account login attempt limits.

## 8. Launch day
- [ ] DNS + HTTPS certificates active for both domains.
- [ ] Search and sharing, with the final domain: in `client/index.html` change the three `https://mojo.toufiqanim1.workers.dev` addresses (og:url, og:image, twitter:image) to the real domain, and add the sitemap address to `client/public/robots.txt` once a sitemap exists.
- [ ] Visitor statistics: add the site in Cloudflare > Analytics & Logs > Web Analytics, and set the token as `VITE_CF_BEACON_TOKEN` in the frontend's build variables, then redeploy.
- [ ] Final smoke test of section 6 on production (use a throwaway customer account, then delete it).
- [ ] Set up uptime monitoring on `/api/health` and the homepage.
- [ ] Document where secrets live and who can access hosting, database, Cloudinary, email and domain accounts.

## 9. After launch
- [ ] Re-run `npm audit` monthly; update dependencies.
- [ ] Verify database backups are running; test a restore quarterly.
- [ ] Watch the Inquiries page and WhatsApp number daily — inquiries are your only sales channel.

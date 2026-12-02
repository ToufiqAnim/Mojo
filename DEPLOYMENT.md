# MOJO — Deployment Checklist

Work through this top to bottom on a **staging** site first, then repeat on production.

## 0. Before anything else
- [ ] `git init`, make a first commit. Confirm `.env` files are NOT committed (they are in `.gitignore`).
- [ ] Decide hosting: frontend (static files) + backend (Node 20+) + MongoDB.
- [ ] Decide domains. **Recommended: same site**, e.g. `www.example.com` (frontend) and `api.example.com` (backend).
      The login cookie is `SameSite=Strict` in production, which works when both share the same registrable domain.
      If they must be on different domains, set `COOKIE_SAMESITE=none` on the backend (it then also forces `Secure`, so HTTPS is required).

## 1. Database (MongoDB)
- [ ] Use a managed MongoDB (e.g. Atlas) with a **dedicated database user** (not admin), strong password.
- [ ] Restrict network access to your backend host's IP.
- [ ] Turn on automated backups and test one restore.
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
- [ ] Final smoke test of section 6 on production (use a throwaway customer account, then delete it).
- [ ] Set up uptime monitoring on `/api/health` and the homepage.
- [ ] Document where secrets live and who can access hosting, database, Cloudinary, email and domain accounts.

## 9. After launch
- [ ] Re-run `npm audit` monthly; update dependencies.
- [ ] Verify database backups are running; test a restore quarterly.
- [ ] Watch the Inquiries page and WhatsApp number daily — inquiries are your only sales channel.

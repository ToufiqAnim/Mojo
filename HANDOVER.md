# MOJO website: handover checklist

Akij Food & Beverage Canada: a wholesale site where buyers pick cartons, send an inquiry and continue the price talk on WhatsApp.
Please read this page, tick the boxes and send the items under **"What we need from you"**.

## 1. Accounts you should own
Everything that costs money or holds your data should be in **your** name. Add the developer as a team member / collaborator so they can help without owning anything.

| Account | What it is for | Typical cost* | Done |
|---|---|---|---|
| Domain (e.g. `yourname.ca`) | Your web address and email address | Yearly renewal | [ ] |
| DNS (the registrar's, or Cloudflare) | Points the domain at the website | Free | [ ] |
| Frontend host (Cloudflare Pages / Netlify) | Serves the website pages | Free to start | [ ] |
| Backend host (Render / Railway) | Runs the server (inquiries, logins) | Monthly (small always-on plan) | [ ] |
| MongoDB Atlas | The database: products, users, inquiries | Free tier, paid when you grow | [ ] |
| Cloudinary | Stores the product photos | Free to start | [ ] |
| Email provider (Brevo / Resend) | Password-reset and "new inquiry" emails | Free to start | [ ] |
| GitHub | The website's source code | Free | [ ] |

*Prices change. Check each provider's current plans. Use a company email address for every account and keep the logins in a password manager.

## 2. What we need from you
- [ ] **WhatsApp number** that receives inquiries (digits with country code, e.g. `1416…`). Confirm it is a business number you will check daily.
- [ ] **Business phone, email and address** to show in the footer and contact details.
- [ ] **Email address(es)** that should get an alert for every new inquiry (up to 5).
- [ ] **Legal details** for the privacy policy and terms: legal business name, address, and who answers privacy requests.
- [ ] **Final product list:** names, pack sizes (e.g. 12 x 330ml), minimum cartons, stock and photos. One clear photo per product (JPG/PNG, square or portrait).
- [ ] **Logo and brand colours** if they differ from what is on the site.
- [ ] **Decision on the newsletter** (currently switched off), Google sign-in (optional) and anything else you want later.

## 3. What the developer hands over
- [ ] Source code in a GitHub repository you own (private).
- [ ] The running website on your domain with HTTPS (`www.` for the site, `api.` for the server).
- [ ] An **admin account in your name** with a strong password (change it on first login).
- [ ] A list of every service and who pays for it (section 1).
- [ ] Production settings stored in a password manager, with a **new** secret key (never reused from testing).
- [ ] Guides: `DEPLOYMENT.md` (how it is hosted), `README.md` (how to run it).
- [ ] Database **backups**: `npm run backup` is set up to run daily and the backups are saved somewhere outside the server. One restore has been tested.
- [ ] A test inquiry sent end to end on a phone, then deleted.

## 4. Day to day (for you)
- [ ] Check **Admin → Inquiries** and WhatsApp every day. Inquiries are the only way customers order.
- [ ] Update products, stock and photos in **Admin → Products**; contact details and the WhatsApp number in **Admin → Settings**; legal pages in **Admin → Pages**.
- [ ] Keep the backups running; ask for a restore test every few months.
- [ ] Renew the domain on time and keep payment details current on the hosting accounts.

## 5. Agree before launch
- [ ] Who pays hosting and the domain renewal (you, directly to the provider).
- [ ] Who looks after backups and updates after launch, and what that costs.
- [ ] Who to contact if the site goes down, and the expected response time.
- [ ] Anything not included (e.g. online payments, a newsletter, new features) is quoted separately.

## 6. Security checklist (do before launch and when accounts move)
The backend was reviewed on 2026-12-16: logins, cookies, input checks, admin-only routes, uploads and secrets handling are in good shape. These items are still open:
- [ ] **Cookie setting:** staging uses `COOKIE_SAMESITE=none`. Once the site and the API share one domain (for example `yourdomain.com` and `api.yourdomain.com`), delete that variable on Render so it returns to the safe default (`strict` in production). Do not launch with `none`.
- [ ] **Database access:** Atlas currently allows `0.0.0.0/0` (any address, password still required). If the backend moves to a paid Render plan, restrict access to Render's addresses.
- [ ] **Clean-up:** delete test inquiries and test users, and the old `test` and `mojo-test-*` databases in Atlas.
- [ ] **Admin account:** the only admin is the client's, with a strong unique password. Any password ever pasted into chat or notes is changed or not used anywhere.
- [ ] **Change every secret when the accounts move:** JWT secret (32+ random characters), database user password, Cloudinary API secret, Brevo SMTP key, Google client secret. Keep them in a password manager, never in chat or email.
- [ ] **Two-factor sign-in** on GitHub, Render, Cloudflare, MongoDB Atlas, Cloudinary, Brevo and the domain registrar.
- [ ] **Minor, can wait:** run `npm audit fix` in `server/` (one moderate `semver` advisory). Password reset links contain a one-time token that shows in Render's request logs; it expires and works once, so the risk is low.

## Contacts
Developer: [name, email, phone]  ·  Client owner: [name, email, phone]  ·  Handover date: [date]

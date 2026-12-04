# MOJO: launch checklist

Last updated: 2026-12-04. Status: ✅ done · 🟡 in progress · ⬜ to do · ⏳ waiting on the client
Owner: **Dev** = developer, **Client** = business owner, **Both** = together.
Related: `HANDOVER.md` (accounts and what to give the client), `DEPLOYMENT.md` (how it is hosted).

## 1. Website and server (built and tested)
| Item | Owner | Status |
|---|---|---|
| Browse products, inquiry list, save inquiry, WhatsApp handoff, "My inquiries" | Dev | ✅ |
| Admin: products, categories, inquiries, customers, pages, settings | Dev | ✅ |
| Security hardening, rate limits, automated tests (130+), CI on GitHub | Dev | ✅ |
| Database backup and restore scripts, production env checker | Dev | ✅ |
| Phone number required on every inquiry (server and form) | Dev | ✅ |
| Hero video on all devices, cleaner product strip, red only for main actions | Dev | ✅ |
| Check the layout once on a real phone (Android and iPhone) | Dev | ⬜ |
| Browser tests (Safari / iPhone login) once a shared domain exists | Dev | ⏳ needs the domain |

## 2. Hosting (staging is live)
| Item | Owner | Status |
|---|---|---|
| MongoDB Atlas cluster, limited database user, database `mojo` | Dev | ✅ |
| Backend on Render, health check passes | Dev | ✅ |
| Frontend on Cloudflare, deep links work, deploys on every push | Dev | ✅ |
| Email through Brevo (password reset works; Render needs `SMTP_PORT=2525`) | Dev | ✅ |
| Test the **inquiry alert email** on staging | Dev | ⬜ |
| Daily backup scheduled and stored outside the server | Dev | ⬜ |
| One restore tested into a scratch database | Dev | ⬜ |
| Always-on backend plan (free Render sleeps when idle) | Client pays | ⏳ |
| Move everything to the **client's own accounts** (see section 5) | Both | ⏳ |

## 3. Settings and content (Admin → Settings / Pages / Products)
| Item | Owner | Status |
|---|---|---|
| **Shop WhatsApp number** (digits, country code, e.g. `14165550100`) | Client gives, Dev enters | ⏳ |
| Business phone, email, address, social links | Client gives, Dev enters | ⏳ |
| Top bar line "3-5 days shipping": confirm or change | Client | ⏳ |
| **Inquiry alert email(s)** (1 to 5 addresses) | Client | ⏳ |
| Final product list: names, pack sizes, minimum cartons, stock | Client | ⏳ |
| Photos for any products still missing one | Client | ⏳ |
| Logo and brand colours, if different from today | Client | ⏳ |
| Legal pages: fill in the drafts (`legal-drafts/`), have them reviewed, publish | Both | ⏳ |
| About Us text approved by the client | Client | ⏳ |

## 4. Clean-up before anyone outside sees the site
| Item | Owner | Status |
|---|---|---|
| Delete the seed accounts (`admin@mojosoftdrinks.co.canada`, `customer@test.com`) | Dev | ⬜ |
| Strong admin password for the real admin account; change any password shared in chat | Dev | ⬜ |
| Delete the test inquiries | Dev | ⬜ |
| Delete the old `mojo-test-…` databases and the old `test` database in Atlas | Dev | ⬜ |
| Never run `npm run seed` on the live database | Dev | rule |
| Point tests at a local MongoDB (`MONGODB_URI_TEST`) | Dev | ⬜ |

## 5. Accounts the client should own (add the developer as a team member)
| Account | Purpose | Client has it? |
|---|---|---|
| Domain (registrar) and DNS | Web address, `www.` for the site, `api.` for the server | ⬜ |
| Cloudflare | Hosts the website pages | ⬜ |
| Render (or Railway) | Runs the server | ⬜ |
| MongoDB Atlas | Database | ⬜ |
| Cloudinary | Product photos | ⬜ |
| Brevo (or Resend) | Emails; verify a sender on their domain | ⬜ |
| GitHub | Source code (private repository) | ⬜ |

## 6. Go-live steps (after sections 3 to 5)
1. Client buys the domain; add `www.` (site) and `api.` (server) in Cloudflare and Render.
2. In Render set `COOKIE_SAMESITE` back to default (remove `none`) and `CLIENT_URL` to the `www.` address.
3. Verify the sender domain in Brevo (SPF and DKIM records) and change `EMAIL_FROM` to an address on it.
4. Run `npm run check:env` with the production values; fix every ❌.
5. Restore the data into the client's cluster (`npm run backup`, then `npm run restore`).
6. Create the client's admin account; remove the developer's test admin.
7. Test on staging first, then production, on desktop and a real phone: browse, inquiry, WhatsApp (opens once), alert email, password reset, admin.
8. Turn on uptime monitoring for `/api/health` and the home page.

## 7. After launch
- Check **Admin → Inquiries** and WhatsApp every day. Inquiries are the only way customers order.
- Backups running; test a restore every few months.
- Email key (Brevo) expires after 1 year or 90 days unused; run `npm run email:test` now and then.
- Update dependencies monthly (`npm audit`).

## 8. Agree in writing
| Question | Answer |
|---|---|
| Who pays hosting and the domain? | |
| Who keeps backups and updates the site, and at what cost? | |
| Who to contact if the site is down; response time? | |
| What is not included (online payments, newsletter, new features)? | |
| Launch date | |

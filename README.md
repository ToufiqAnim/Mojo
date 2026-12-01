# MOJO Soft Drinks — Bulk Inquiry Platform

A full-stack MERN website for **Mojo Soft Drinks Canada** that sells products in **bulk cartons without public prices**.
Buyers browse the catalogue, choose a number of cartons, and send an inquiry. The site saves the inquiry and opens
**WhatsApp** with a pre-filled message, where buyer and seller negotiate the price and terms.

## How it works

1. A buyer browses products (drinks, snacks, dairy, agro & grocery). **No prices are shown** — the public API never returns them.
2. On a product page they pick a **number of cartons** (respecting the product's minimum order and available stock) and press **Inquire on WhatsApp**,
   or add several products to an **inquiry list** and send them in one message.
3. The inquiry is saved (reference such as `INQ-2026-0001`), then WhatsApp opens with the message ready to send to your business number.
4. Admins manage inquiries (status: new → contacted → negotiating → won / lost), see a dashboard and keep the catalogue up to date.

There is no online checkout: the site has no cart, orders or card payments. Prices and payment are agreed directly with the buyer.

## Features

**Buyers**
- Catalogue with categories, search and filters; product pages with carton selector
- Inquiry list (saved per account in the browser; a guest's list merges into their account on login)
- Sticky "Inquire" bar on phones, mobile-first layout
- Register / login / Google sign-in, password reset by email, saved addresses, profile
- Reviews with admin moderation

**Admin panel** (`/admin`)
- Dashboard: new inquiries, weekly trend, pipeline by status, most requested products, low stock
- Inquiries: search, filter, change status, open the buyer's WhatsApp chat
- Products (with image upload), categories, static pages, customers, newsletter subscribers
- Site settings, including the **WhatsApp number** used for inquiries

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, Zustand, React Router 7, Framer Motion |
| Backend | Node.js 20+, Express 5, MongoDB with Mongoose 9 |
| Auth | JWT in an httpOnly cookie, Google OAuth (Passport) |
| Images | Cloudinary |
| Email | Nodemailer (SMTP) |
| Security | Helmet, CORS, rate limiting, input validation, HTML sanitising (DOMPurify) |

## Getting started

### Prerequisites
- Node.js 20 or newer
- A MongoDB database (local or Atlas)
- Optional: Cloudinary (image upload), an SMTP account (emails), Google OAuth credentials

### Install

```bash
npm run install:all
```

### Configure

Copy the example files and fill in your values (see the comments inside each file):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env      # optional in development
```

Required: `MONGODB_URI` and `JWT_SECRET`. Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Run (server and client together)

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000/api (health check: `/api/health`)

In development Vite proxies `/api` to the backend, so no extra client configuration is needed.

### First admin account

There is no default admin. Register an account on the site, then give it the admin role in the database, for example with `mongosh`:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

Then log in, open **Admin → Settings** and enter the **WhatsApp number** (digits only, with country code, e.g. `14165551234`).
Create categories and products from the admin panel.

## Scripts

| Command (from the repo root) | What it does |
|---|---|
| `npm run dev` | Starts server and client together |
| `npm run install:all` | Installs dependencies in the root, `server/` and `client/` |
| `npm run build` | Builds the frontend into `client/dist` |
| `npm start` | Starts the backend for production |
| `npm test` | Runs the backend test suite |

## Tests

```bash
npm test
```

About 80 automated backend tests (Node's built-in test runner, no extra packages) cover registration and login,
session invalidation after a password change, rate limiting, inquiries (stock and minimum-order rules, admin
management), the price-free public catalogue, newsletter consent and unsubscribe, and access control.

The tests **never touch your real data**: each test file creates its own temporary `mojo-test-…` database on the
server named in `MONGODB_URI` and deletes it afterwards (they refuse to run against any other database name).
Your MongoDB user therefore needs permission to create and drop databases. No emails or third-party services are used.

## Project structure

```
MOJO/
├── client/                 React frontend (Vite)
│   └── src/
│       ├── api/            API calls (axios)
│       ├── components/     Layout, product and common components
│       ├── pages/          Public pages, account pages, admin pages
│       ├── stores/         Zustand stores (auth, inquiry list, settings)
│       └── utils/          WhatsApp message builder, HTML sanitiser, helpers
├── server/                 Express backend
│   └── src/
│       ├── config/         Environment, database, passport, cloudinary
│       ├── controllers/    Request handlers
│       ├── middleware/     Auth, admin, validation, rate limiting, errors, uploads
│       ├── models/         Mongoose models (User, Product, Category, Inquiry, ...)
│       ├── routes/         API routes
│       ├── services/       Business logic
│       ├── utils/          Helpers
│       └── validators/     Request validation rules
├── DEPLOYMENT.md           Step-by-step deployment checklist
└── package.json            Root scripts (run server + client together)
```

## API overview

All routes are under `/api`.

| Route | Access | Purpose |
|---|---|---|
| `POST /inquiries` | public (rate-limited) | Save an inquiry before opening WhatsApp |
| `GET /inquiries`, `/inquiries/stats`, `PUT/DELETE /inquiries/:id` | admin | Manage inquiries, dashboard numbers |
| `GET /products`, `/products/:slug`, `/products/featured` | public | Catalogue (no prices) |
| `/products/admin/*`, `POST/PUT/DELETE /products` | admin | Product management (prices are internal only) |
| `/categories`, `/pages`, `/settings` | public read, admin write | Categories, static pages, site settings |
| `/auth/*`, `/users/*` | public / user / admin | Register, login, password reset, profile, addresses |
| `/reviews/*` | user / admin | Reviews and moderation |
| `/newsletter/*` | public / admin | Subscribe, list subscribers |

## Security notes

- Login uses an httpOnly cookie; the token is never exposed to page scripts.
- Public product queries accept only whitelisted filters and sort fields; search input is escaped.
- Admin-written HTML (product descriptions, static pages) is sanitised before display.
- Rate limits protect the API and especially login, registration and inquiries.
- In production the server refuses to start with a weak `JWT_SECRET`.
- Never commit `.env` files. Run `npm audit` regularly in `server/` and `client/`.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for the full checklist (database, environment variables, frontend build, hosting, testing, launch).

## License

ISC

# MOJO Soft Drinks — MERN E-Commerce Platform

## 1. Project Analysis

### Reference Site Summary

The reference site (mojosoftdrinks.co.Canada) is a WooCommerce-based soft drinks e-commerce store with:

- **Brand**: Mojo Soft Drinks Canada — regional Canada partner for Akij Food & Beverage
- **Product Line**: Cola, Clemon, Clemon Mojito, Clemon Zero, Mojo Zero — sold as 24-packs of 250ml cans
- **Color Palette**: Primary Red `#C42128`, Dark Green `#1F6A44`, Light Grey `#F7F7F7`, White
- **Pricing Model**: Original price → Discounted (Sale) price, all products on sale
- **Shipping**: £6.99 flat-rate, 3-5 days mainland Canada, minimum order £25.80
- **Payment**: Card + Google Pay + Apple Pay
- **Features**: Hero banner, product grid (4-col desktop), newsletter signup, account system

### Full Feature List

| #   | Feature                                                      | Priority |
| --- | ------------------------------------------------------------ | -------- |
| 1   | Top info bar (shipping info, phone, login, cart)             | P0       |
| 2   | Responsive navigation with mobile hamburger                  | P0       |
| 3   | Hero banner with CTA                                         | P0       |
| 4   | Shop page — product grid with sale badges                    | P0       |
| 5   | Product detail — gallery, pricing, qty selector, add to cart | P0       |
| 6   | Cart — line items, quantity update, remove, subtotals        | P0       |
| 7   | Checkout — shipping address, Stripe payment, order confirm   | P0       |
| 8   | User auth — register, login, logout, JWT                     | P0       |
| 9   | Google OAuth login                                           | P1       |
| 10  | Forgot/reset password                                        | P1       |
| 11  | User dashboard — profile, addresses, order history           | P1       |
| 12  | Preorder product support                                     | P1       |
| 13  | Related products section                                     | P1       |
| 14  | Newsletter subscription                                      | P1       |
| 15  | Static pages — About, Privacy, Terms, Refund/Returns         | P1       |
| 16  | Admin dashboard — product CRUD                               | P0       |
| 17  | Admin — category CRUD                                        | P0       |
| 18  | Admin — order management                                     | P0       |
| 19  | Admin — customer management                                  | P1       |
| 20  | Admin — banner/settings management                           | P1       |
| 21  | Admin — static page content management                       | P2       |
| 22  | Admin — newsletter subscriber management                     | P2       |
| 23  | SEO meta tags & clean URLs                                   | P1       |
| 24  | Minimum order validation                                     | P1       |
| 25  | Compare products feature                                     | P2       |

---

## 2. Database Schema Design

### MongoDB Collections & Mongoose Models

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    USER ||--o{ ADDRESS : has
    USER ||--o{ REVIEW : writes
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER_ITEM }|--|| PRODUCT : references
    PRODUCT }|--|| CATEGORY : belongs_to
    PRODUCT ||--o{ REVIEW : has
    NEWSLETTER_SUBSCRIBER ||--o| USER : optionally_linked
    SITE_SETTINGS ||--|| BANNER : has_many
    STATIC_PAGE ||--o| STATIC_PAGE : standalone
```

### User Schema

```js
{
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, select: false },          // bcrypt hashed
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  avatar: String,
  phone: String,
  googleId: String,                                    // Google OAuth
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  isEmailVerified: { type: Boolean, default: false },
  passwordResetToken: String,
  passwordResetExpires: Date,
  addresses: [addressSubdocSchema],                    // embedded subdocs
  createdAt, updatedAt                                 // timestamps: true
}
```

### Address Subdocument

```js
{
  label: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
  fullName: String,
  line1: { type: String, required: true },
  line2: String,
  city: { type: String, required: true },
  county: String,
  postcode: { type: String, required: true },
  country: { type: String, default: 'United Kingdom' },
  phone: String,
  isDefault: { type: Boolean, default: false }
}
```

### Category Schema

```js
{
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  image: String,
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
  createdAt, updatedAt
}
```

### Product Schema

```js
{
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  shortDescription: String,
  sku: { type: String, unique: true },
  category: { type: ObjectId, ref: 'Category', required: true },
  images: [{ url: String, alt: String, isPrimary: Boolean }],
  price: { type: Number, required: true },                    // original price
  salePrice: Number,                                           // discounted price
  isOnSale: { type: Boolean, default: false },
  stock: { type: Number, default: 0 },
  isInStock: { type: Boolean, default: true },
  isPreorder: { type: Boolean, default: false },
  preorderMessage: String,                                     // e.g. "Expected dispatch: March 2025"
  preorderReleaseDate: Date,
  weight: Number,                                              // in grams
  packSize: String,                                            // e.g. "250ml x 24"
  tags: [String],
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  averageRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  createdAt, updatedAt
}
```

### Order Schema

```js
{
  orderNumber: { type: String, unique: true },                 // auto-generated e.g. MOJO-20250001
  user: { type: ObjectId, ref: 'User', required: true },
  items: [{
    product: { type: ObjectId, ref: 'Product' },
    name: String,                                              // snapshot at order time
    image: String,
    price: Number,
    quantity: Number,
    subtotal: Number
  }],
  shippingAddress: {                                           // snapshot, not ref
    fullName: String, line1: String, line2: String,
    city: String, county: String, postcode: String, country: String, phone: String
  },
  paymentMethod: { type: String, default: 'stripe' },
  paymentResult: {
    stripePaymentIntentId: String,
    status: String,
    paidAt: Date
  },
  itemsTotal: Number,                                          // sum of line subtotals
  shippingCost: { type: Number, default: 6.99 },
  tax: { type: Number, default: 0 },                           // VAT
  totalAmount: Number,                                         // items + shipping + tax
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
    default: 'pending'
  },
  trackingNumber: String,
  notes: String,
  createdAt, updatedAt
}
```

### Review Schema

```js
{
  user: { type: ObjectId, ref: 'User', required: true },
  product: { type: ObjectId, ref: 'Product', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  title: String,
  comment: String,
  isApproved: { type: Boolean, default: false },
  createdAt, updatedAt
}
// Index: { user: 1, product: 1 } unique — one review per user per product
```

### Newsletter Subscriber Schema

```js
{
  email: { type: String, required: true, unique: true, lowercase: true },
  isActive: { type: Boolean, default: true },
  subscribedAt: { type: Date, default: Date.now },
  unsubscribedAt: Date
}
```

### Site Settings Schema (Singleton)

```js
{
  siteName: { type: String, default: 'Mojo Soft Drinks Canada' },
  tagline: String,
  contactPhone: String,
  contactEmail: String,
  shippingInfoText: String,                                    // "3-5 days SHIPPING (Mainland Canada)"
  minimumOrderAmount: { type: Number, default: 25.80 },
  flatShippingRate: { type: Number, default: 6.99 },
  freeShippingThreshold: Number,
  vatRate: { type: Number, default: 0 },                       // 0% for soft drinks in Canada
  banners: [{
    title: String,
    subtitle: String,
    image: String,
    ctaText: String,
    ctaLink: String,
    isActive: Boolean,
    sortOrder: Number
  }],
  socialLinks: {
    facebook: String, instagram: String, twitter: String, tiktok: String
  },
  updatedAt
}
```

### Static Page Schema

```js
{
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },       // e.g. 'about-us'
  content: { type: String, required: true },                   // rich text / HTML
  metaTitle: String,
  metaDescription: String,
  isPublished: { type: Boolean, default: true },
  createdAt, updatedAt
}
```

---

## 3. REST API Design

### API Response Format (Consistent)

```json
// Success
{ "success": true, "data": { ... }, "message": "..." }

// Error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }

// Paginated
{ "success": true, "data": [...], "pagination": { "page": 1, "limit": 12, "total": 45, "pages": 4 } }
```

### Auth Routes — `POST /api/auth/*`

| Method | Endpoint                          | Auth   | Description               |
| ------ | --------------------------------- | ------ | ------------------------- |
| POST   | `/api/auth/register`              | Public | Register new user         |
| POST   | `/api/auth/login`                 | Public | Login with email/password |
| POST   | `/api/auth/google`                | Public | Google OAuth login        |
| POST   | `/api/auth/logout`                | User   | Logout (clear cookie)     |
| POST   | `/api/auth/forgot-password`       | Public | Send reset email          |
| POST   | `/api/auth/reset-password/:token` | Public | Reset password            |
| GET    | `/api/auth/me`                    | User   | Get current user profile  |

### User Routes — `/api/users/*`

| Method | Endpoint                   | Auth  | Description              |
| ------ | -------------------------- | ----- | ------------------------ |
| GET    | `/api/users/profile`       | User  | Get user profile         |
| PUT    | `/api/users/profile`       | User  | Update user profile      |
| PUT    | `/api/users/password`      | User  | Change password          |
| GET    | `/api/users/addresses`     | User  | Get saved addresses      |
| POST   | `/api/users/addresses`     | User  | Add address              |
| PUT    | `/api/users/addresses/:id` | User  | Update address           |
| DELETE | `/api/users/addresses/:id` | User  | Delete address           |
| GET    | `/api/users`               | Admin | List all users           |
| GET    | `/api/users/:id`           | Admin | Get user by ID           |
| PUT    | `/api/users/:id`           | Admin | Update user (role, etc.) |

### Product Routes — `/api/products/*`

| Method | Endpoint                    | Auth   | Description                           |
| ------ | --------------------------- | ------ | ------------------------------------- |
| GET    | `/api/products`             | Public | List products (paginated, filterable) |
| GET    | `/api/products/featured`    | Public | Get featured products                 |
| GET    | `/api/products/:slug`       | Public | Get single product by slug            |
| GET    | `/api/products/:id/related` | Public | Get related products                  |
| POST   | `/api/products`             | Admin  | Create product                        |
| PUT    | `/api/products/:id`         | Admin  | Update product                        |
| DELETE | `/api/products/:id`         | Admin  | Delete product                        |
| POST   | `/api/products/:id/images`  | Admin  | Upload product image(s)               |

### Category Routes — `/api/categories/*`

| Method | Endpoint                | Auth   | Description                |
| ------ | ----------------------- | ------ | -------------------------- |
| GET    | `/api/categories`       | Public | List all categories        |
| GET    | `/api/categories/:slug` | Public | Get category with products |
| POST   | `/api/categories`       | Admin  | Create category            |
| PUT    | `/api/categories/:id`   | Admin  | Update category            |
| DELETE | `/api/categories/:id`   | Admin  | Delete category            |

### Order Routes — `/api/orders/*`

| Method | Endpoint                   | Auth  | Description                  |
| ------ | -------------------------- | ----- | ---------------------------- |
| POST   | `/api/orders`              | User  | Create order                 |
| GET    | `/api/orders/my-orders`    | User  | Get user's orders            |
| GET    | `/api/orders/:id`          | User  | Get single order             |
| GET    | `/api/orders`              | Admin | List all orders (filterable) |
| PUT    | `/api/orders/:id/status`   | Admin | Update order status          |
| PUT    | `/api/orders/:id/tracking` | Admin | Add tracking number          |

### Payment Routes — `/api/payments/*`

| Method | Endpoint                      | Auth   | Description                 |
| ------ | ----------------------------- | ------ | --------------------------- |
| POST   | `/api/payments/create-intent` | User   | Create Stripe PaymentIntent |
| POST   | `/api/payments/webhook`       | Stripe | Handle Stripe webhooks      |

### Review Routes — `/api/reviews/*`

| Method | Endpoint                          | Auth       | Description         |
| ------ | --------------------------------- | ---------- | ------------------- |
| GET    | `/api/reviews/product/:productId` | Public     | Get product reviews |
| POST   | `/api/reviews`                    | User       | Create review       |
| PUT    | `/api/reviews/:id`                | User       | Update own review   |
| DELETE | `/api/reviews/:id`                | User/Admin | Delete review       |

### Newsletter Routes — `/api/newsletter/*`

| Method | Endpoint                          | Auth   | Description       |
| ------ | --------------------------------- | ------ | ----------------- |
| POST   | `/api/newsletter/subscribe`       | Public | Subscribe         |
| GET    | `/api/newsletter/subscribers`     | Admin  | List subscribers  |
| DELETE | `/api/newsletter/subscribers/:id` | Admin  | Remove subscriber |

### Site Settings Routes — `/api/settings/*`

| Method | Endpoint        | Auth   | Description         |
| ------ | --------------- | ------ | ------------------- |
| GET    | `/api/settings` | Public | Get public settings |
| PUT    | `/api/settings` | Admin  | Update settings     |

### Static Pages Routes — `/api/pages/*`

| Method | Endpoint           | Auth   | Description          |
| ------ | ------------------ | ------ | -------------------- |
| GET    | `/api/pages`       | Public | List published pages |
| GET    | `/api/pages/:slug` | Public | Get page by slug     |
| POST   | `/api/pages`       | Admin  | Create page          |
| PUT    | `/api/pages/:id`   | Admin  | Update page          |
| DELETE | `/api/pages/:id`   | Admin  | Delete page          |

---

## 4. Frontend Architecture

### Tech Stack

- **React 18+** with Vite (fast builds, HMR)
- **React Router v6** for routing
- **Zustand** for state management (lighter than Redux for this scale)
- **Tailwind CSS v3** for styling
- **React Hook Form + Zod** for form validation
- **Axios** for HTTP requests
- **React Helmet Async** for SEO
- **Stripe React SDK** for payment
- **React Hot Toast** for notifications
- **Lucide React** for icons
- **Swiper** for carousels/sliders

### State Management Strategy (Zustand)

| Store              | Responsibility                                             |
| ------------------ | ---------------------------------------------------------- |
| `useAuthStore`     | User auth state, login/logout, token                       |
| `useCartStore`     | Cart items, quantities, totals (persisted to localStorage) |
| `useProductStore`  | Product list cache, filters, pagination                    |
| `useUIStore`       | Mobile menu, modals, loading states                        |
| `useSettingsStore` | Site-level settings fetched once                           |

### Routing Structure

```
/                         → HomePage
/shop                     → ShopPage
/shop/:category           → ShopPage (filtered)
/product/:slug            → ProductDetailPage
/cart                      → CartPage
/checkout                  → CheckoutPage (protected)
/order-confirmation/:id    → OrderConfirmationPage (protected)
/login                     → LoginPage
/register                  → RegisterPage
/forgot-password           → ForgotPasswordPage
/reset-password/:token     → ResetPasswordPage
/account                   → AccountLayout (protected)
  /account/profile         → ProfilePage
  /account/addresses       → AddressesPage
  /account/orders          → OrderHistoryPage
  /account/orders/:id      → OrderDetailPage
/about                     → StaticPage
/privacy-policy            → StaticPage
/terms-and-conditions      → StaticPage
/refund-returns            → StaticPage
/admin                     → AdminLayout (admin protected)
  /admin/dashboard         → AdminDashboard
  /admin/products          → ProductList
  /admin/products/new      → ProductForm
  /admin/products/:id/edit → ProductForm
  /admin/categories        → CategoryList
  /admin/orders            → OrderList
  /admin/orders/:id        → OrderDetail
  /admin/customers         → CustomerList
  /admin/settings          → SiteSettings
  /admin/pages             → PageList
  /admin/pages/new         → PageForm
  /admin/newsletter        → NewsletterSubscribers
```

---

## 5. Backend Architecture

### Tech Stack

- **Node.js 20+** with Express.js
- **MongoDB** with **Mongoose 8**
- **JWT** (access + refresh tokens in httpOnly cookies)
- **Passport.js** for Google OAuth
- **bcryptjs** for password hashing
- **Stripe Node SDK** for payments
- **Multer + Cloudinary** for image uploads
- **Nodemailer** for emails
- **express-validator** for input validation
- **helmet + cors + rate-limit** for security
- **Morgan + Winston** for logging
- **dotenv** for environment variables

### Architecture Pattern: Service → Controller → Route

```
Route (defines endpoint + middleware)
  → Controller (handles req/res, calls service)
    → Service (business logic, calls model)
      → Model (Mongoose schema + DB operations)
```

### Middleware Stack

```
1. helmet()       — Security headers
2. cors()         — CORS configuration
3. rateLimiter    — Rate limiting
4. morgan         — Request logging
5. express.json() — Body parsing
6. cookieParser   — Parse JWT cookies
7. authMiddleware — Token verification (on protected routes)
8. adminMiddleware — Role check (on admin routes)
9. validateRequest — Input validation (per route)
10. errorHandler  — Centralized error handling (last)
```

### Error Handling Strategy

```js
// Custom AppError class
class AppError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
  }
}

// Async wrapper — eliminates try/catch in every controller
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Global error handler middleware
const errorHandler = (err, req, res, next) => { ... };
```

---

## 6. Folder Structure

### Root

```
c:\Ai\MOJO\
├── client/                   # React frontend (Vite)
├── server/                   # Express backend
├── .gitignore
├── README.md
└── package.json              # root scripts (optional monorepo)
```

### Backend: `server/`

```
server/
├── src/
│   ├── config/
│   │   ├── db.js                  # MongoDB connection
│   │   ├── env.js                 # Environment variable validation
│   │   ├── cloudinary.js          # Cloudinary config
│   │   ├── stripe.js              # Stripe instance
│   │   └── passport.js            # Google OAuth strategy
│   ├── middleware/
│   │   ├── auth.js                # JWT verify + protect
│   │   ├── admin.js               # Admin role check
│   │   ├── validate.js            # express-validator runner
│   │   ├── errorHandler.js        # Global error handler
│   │   ├── asyncHandler.js        # Async wrapper
│   │   ├── rateLimiter.js         # Rate limiting
│   │   └── upload.js              # Multer config
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Category.js
│   │   ├── Order.js
│   │   ├── Review.js
│   │   ├── NewsletterSubscriber.js
│   │   ├── SiteSettings.js
│   │   └── StaticPage.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── product.routes.js
│   │   ├── category.routes.js
│   │   ├── order.routes.js
│   │   ├── payment.routes.js
│   │   ├── review.routes.js
│   │   ├── newsletter.routes.js
│   │   ├── settings.routes.js
│   │   ├── page.routes.js
│   │   └── index.js               # Route aggregator
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── product.controller.js
│   │   ├── category.controller.js
│   │   ├── order.controller.js
│   │   ├── payment.controller.js
│   │   ├── review.controller.js
│   │   ├── newsletter.controller.js
│   │   ├── settings.controller.js
│   │   └── page.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── product.service.js
│   │   ├── category.service.js
│   │   ├── order.service.js
│   │   ├── payment.service.js
│   │   ├── email.service.js
│   │   └── upload.service.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── product.validator.js
│   │   ├── order.validator.js
│   │   └── common.validator.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── apiFeatures.js         # Filtering, sorting, pagination
│   │   ├── generateToken.js
│   │   ├── generateOrderNumber.js
│   │   └── slugify.js
│   └── app.js                     # Express app setup
├── server.js                      # Entry point
├── .env.example
├── package.json
└── seed/
    └── seedData.js                # Database seeder
```

### Frontend: `client/`

```
client/
├── public/
│   ├── favicon.ico
│   └── og-image.jpg
├── src/
│   ├── api/
│   │   ├── axiosClient.js         # Axios instance + interceptors
│   │   ├── authApi.js
│   │   ├── productApi.js
│   │   ├── categoryApi.js
│   │   ├── orderApi.js
│   │   ├── paymentApi.js
│   │   ├── userApi.js
│   │   ├── settingsApi.js
│   │   └── newsletterApi.js
│   ├── assets/
│   │   ├── images/
│   │   └── fonts/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorState.jsx
│   │   │   ├── Badge.jsx
│   │   │   ├── Breadcrumb.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   └── SEO.jsx
│   │   ├── layout/
│   │   │   ├── Header/
│   │   │   │   ├── TopBar.jsx
│   │   │   │   ├── Navbar.jsx
│   │   │   │   ├── MobileMenu.jsx
│   │   │   │   └── CartIcon.jsx
│   │   │   ├── Footer/
│   │   │   │   ├── Footer.jsx
│   │   │   │   ├── NewsletterForm.jsx
│   │   │   │   └── FooterLinks.jsx
│   │   │   ├── MainLayout.jsx
│   │   │   ├── AccountLayout.jsx
│   │   │   └── AdminLayout.jsx
│   │   ├── product/
│   │   │   ├── ProductCard.jsx
│   │   │   ├── ProductGrid.jsx
│   │   │   ├── ProductGallery.jsx
│   │   │   ├── ProductInfo.jsx
│   │   │   ├── QuantitySelector.jsx
│   │   │   ├── PriceDisplay.jsx
│   │   │   ├── SaleBadge.jsx
│   │   │   ├── PreorderBanner.jsx
│   │   │   └── RelatedProducts.jsx
│   │   ├── cart/
│   │   │   ├── CartItem.jsx
│   │   │   ├── CartSummary.jsx
│   │   │   └── MinimumOrderWarning.jsx
│   │   ├── checkout/
│   │   │   ├── ShippingForm.jsx
│   │   │   ├── PaymentForm.jsx
│   │   │   ├── OrderReview.jsx
│   │   │   └── StripeWrapper.jsx
│   │   ├── auth/
│   │   │   ├── LoginForm.jsx
│   │   │   ├── RegisterForm.jsx
│   │   │   ├── GoogleAuthButton.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── account/
│   │   │   ├── ProfileForm.jsx
│   │   │   ├── AddressCard.jsx
│   │   │   ├── AddressForm.jsx
│   │   │   └── OrderCard.jsx
│   │   ├── home/
│   │   │   ├── HeroBanner.jsx
│   │   │   ├── FeaturedProducts.jsx
│   │   │   ├── BrandSection.jsx
│   │   │   └── CTASection.jsx
│   │   └── admin/
│   │       ├── Sidebar.jsx
│   │       ├── StatsCard.jsx
│   │       ├── DataTable.jsx
│   │       ├── ProductForm.jsx
│   │       ├── CategoryForm.jsx
│   │       ├── OrderStatusBadge.jsx
│   │       └── ImageUploader.jsx
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useCart.js
│   │   ├── useDebounce.js
│   │   ├── useMediaQuery.js
│   │   └── useScrollTop.js
│   ├── pages/
│   │   ├── HomePage.jsx
│   │   ├── ShopPage.jsx
│   │   ├── ProductDetailPage.jsx
│   │   ├── CartPage.jsx
│   │   ├── CheckoutPage.jsx
│   │   ├── OrderConfirmationPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── ForgotPasswordPage.jsx
│   │   ├── ResetPasswordPage.jsx
│   │   ├── StaticPage.jsx
│   │   ├── NotFoundPage.jsx
│   │   ├── account/
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── AddressesPage.jsx
│   │   │   ├── OrderHistoryPage.jsx
│   │   │   └── OrderDetailPage.jsx
│   │   └── admin/
│   │       ├── DashboardPage.jsx
│   │       ├── ProductListPage.jsx
│   │       ├── ProductFormPage.jsx
│   │       ├── CategoryListPage.jsx
│   │       ├── OrderListPage.jsx
│   │       ├── OrderDetailPage.jsx
│   │       ├── CustomerListPage.jsx
│   │       ├── SiteSettingsPage.jsx
│   │       ├── PageListPage.jsx
│   │       ├── PageFormPage.jsx
│   │       └── NewsletterPage.jsx
│   ├── stores/
│   │   ├── authStore.js
│   │   ├── cartStore.js
│   │   ├── uiStore.js
│   │   └── settingsStore.js
│   ├── utils/
│   │   ├── formatCurrency.js
│   │   ├── formatDate.js
│   │   ├── cn.js                  # classnames helper
│   │   └── constants.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css                  # Tailwind directives + custom styles
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
├── .env.example
├── index.html
└── package.json
```

---

## 7. Implementation Roadmap

### Phase 1: Foundation & Infrastructure (Steps 1-3)

> **Goal**: Project scaffolding, database, Express server, environment config

| Step | Task                                               | Files                                               |
| ---- | -------------------------------------------------- | --------------------------------------------------- |
| 1    | Initialize monorepo, set up `server/` with Express | `server.js`, `app.js`, `package.json`               |
| 2    | MongoDB connection, environment config             | `config/db.js`, `config/env.js`, `.env`             |
| 3    | Error handling infrastructure                      | `AppError.js`, `asyncHandler.js`, `errorHandler.js` |

### Phase 2: Authentication System (Steps 4-6)

> **Goal**: Complete auth with JWT, Google OAuth, password reset

| Step | Task                                                 |
| ---- | ---------------------------------------------------- |
| 4    | User model + auth service + auth controller          |
| 5    | Auth routes + JWT middleware + cookie handling       |
| 6    | Google OAuth + forgot/reset password + email service |

### Phase 3: Product & Category APIs (Steps 7-9)

> **Goal**: Full product + category CRUD with filtering/pagination

| Step | Task                                                   |
| ---- | ------------------------------------------------------ |
| 7    | Category model + CRUD                                  |
| 8    | Product model + CRUD + image upload                    |
| 9    | API features (filter, sort, paginate, search) + seeder |

### Phase 4: Frontend Foundation (Steps 10-13)

> **Goal**: Vite + React scaffold, routing, layouts, design system

| Step | Task                                                         |
| ---- | ------------------------------------------------------------ |
| 10   | Initialize Vite + React + Tailwind, configure design tokens  |
| 11   | Main layout (Header, TopBar, Navbar, Footer, Newsletter)     |
| 12   | Common components (Button, Input, Modal, Loading, SEO, etc.) |
| 13   | Zustand stores (auth, cart, UI, settings) + Axios client     |

### Phase 5: Core Shopping Experience (Steps 14-19)

> **Goal**: Home, Shop, Product Detail, Cart — full shopping flow

| Step | Task                                                           |
| ---- | -------------------------------------------------------------- |
| 14   | Home page — Hero, Featured Products, Brand Section, CTA        |
| 15   | Shop page — Product Grid, Filtering, Sorting, Pagination       |
| 16   | Product Detail page — Gallery, Info, Qty, Related Products     |
| 17   | Cart page — Items, Quantities, Summary, Min Order Warning      |
| 18   | Frontend auth pages — Login, Register, Google OAuth button     |
| 19   | Protected routes + user dashboard (Profile, Addresses, Orders) |

### Phase 6: Checkout & Payments (Steps 20-22)

> **Goal**: Stripe integration, order creation, confirmation

| Step | Task                                                    |
| ---- | ------------------------------------------------------- |
| 20   | Order model + service + controller + routes             |
| 21   | Stripe integration — PaymentIntent, webhook handling    |
| 22   | Checkout page — Shipping, Payment, Review, Confirmation |

### Phase 7: Admin Dashboard (Steps 23-27)

> **Goal**: Full admin panel for managing the store

| Step | Task                                                  |
| ---- | ----------------------------------------------------- |
| 23   | Admin layout + dashboard with stats                   |
| 24   | Admin product management (list, create, edit, delete) |
| 25   | Admin category + order management                     |
| 26   | Admin customer + site settings management             |
| 27   | Admin static pages + newsletter management            |

### Phase 8: Polish & Production (Steps 28-30)

> **Goal**: SEO, static pages, final responsive polish, seeder

| Step | Task                                                               |
| ---- | ------------------------------------------------------------------ |
| 28   | Static pages (About, Privacy, Terms, Returns)                      |
| 29   | SEO optimization, meta tags, Open Graph                            |
| 30   | Final responsive testing, loading states, accessibility, seed data |

---

## User Review Required

> [!IMPORTANT]
> **State Management**: I'm proposing **Zustand** over Redux Toolkit. Zustand is simpler for a project of this scale — fewer boilerplate files, no Provider wrapper, built-in persistence middleware. If you have a strong preference for Redux Toolkit, let me know.

> [!IMPORTANT]
> **Image Uploads**: I'm planning to use **Cloudinary** for image hosting (via Multer → Cloudinary upload). If you prefer local file storage or another service (S3, etc.), let me know.

> [!IMPORTANT]
> **Tailwind CSS Version**: You requested Tailwind CSS. I'll use **Tailwind CSS v3** (latest stable). Please confirm this is acceptable.

> [!WARNING]
> **Environment Variables Required**: Before Phase 2 implementation, you'll need:
>
> - MongoDB Atlas connection string (or local MongoDB)
> - Google OAuth Client ID + Secret
> - Stripe Secret Key + Publishable Key + Webhook Secret
> - Cloudinary Cloud Name + API Key + Secret
> - SMTP credentials for email (e.g., Gmail, SendGrid, Mailtrap for dev)
> - JWT secret key

## Verification Plan

### Automated Tests

- Each API route will be tested via Postman/REST client during development
- Backend validates all inputs with express-validator
- Frontend form validation with Zod schemas

### Manual Verification

- Browser testing for responsive design at breakpoints (375px, 768px, 1024px, 1440px)
- Full user flow testing: browse → add to cart → checkout → order confirmation
- Admin flow: login → manage products → manage orders
- Auth flow: register → login → forgot password → reset → login again
- Stripe test mode checkout with test cards

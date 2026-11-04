# CAFFENEXT

Coffee equipment commerce platform for Morocco. English, MAD, cash on delivery.
Development is local. The project includes the first React storefront, database-backed
catalog browsing, customer authentication, and server-enforced administrator access.
The product manager supports creation, editing, photos, stock, categories and
reversible archiving. Full administration, product detail pages, cart, and checkout are pending.

## Open the local website

With dependencies installed in both `backend` and `frontend`, open a terminal at
the repository root and run `npm.cmd run dev`. This builds the backend, starts
the API and Vite together, and serves the store at `http://localhost:5173`.
Keep that terminal open. Press Ctrl+C to stop both processes. If your terminal
is currently in `backend`, run `cd ..` first to reach the repository root.

The launcher uses the installed Node executable directly and does not require
additional root dependencies. After a fresh clone, run `npm ci` separately in
each of `backend` and `frontend`, then complete backend environment setup below.
Ports 4000 and 5173 must be available.

Pages in this increment: home, shop/search, login, registration, profile, about,
and administrator product management. The catalog reads only
active products in active categories. Until real inventory is added, it displays
an explicit empty state. Product detail actions, cart, wishlist, checkout,
shipping/contact details, newsletter, and legal policies remain future work.

Browser checks covered desktop (1280px), mobile (390px), mobile navigation,
category links, search, sorting, protected-route redirect, and real invalid-login
feedback. No horizontal overflow was observed on mobile. The browser was not
given the owner's password; successful authentication is covered by the Atlas
integration suite, and the owner can sign in with their administrator account.
See `DESIGN.md` for the generated hero image prompt and design assets.

## Architecture

- Frontend: React, TypeScript, Vite, Tailwind, React Router, Lucide.
- Backend: Express, TypeScript, Mongoose, MongoDB Atlas.
- `backend/src/config`: environment validation and database connection.
- `backend/src/scripts`: read-only connection check.
- `backend/src/utils`: credential-safe error descriptions.
- `backend/src/models`: category, product, and user schemas and offline tests.
- `backend/src/controllers`, `routes`, `services`, `middleware`, `validators`: authentication and access control.
- `backend/src/app.ts`: HTTP app and database health endpoint.
- `backend/src/server.ts`: local startup and shutdown.

## Local setup (Windows PowerShell)

Install Node.js with npm and Git. Open a new PowerShell terminal after installation.
Use `cd` followed by the backend folder path to change into that folder.
Run the following commands from `backend`:

1. `npm ci` installs the exact package versions recorded in the lockfile.
2. On a fresh clone, `Copy-Item .env.example .env` creates your private configuration.
   Do not copy over an existing configured `.env`.
3. Edit `.env` locally. Set `MONGODB_URI` with your Atlas database user, password,
   cluster hostname, and `/caffenext` database name. Percent-encode the password
   component only (for example, `@` becomes `%40`, and `%` becomes `%25`).
   Atlas database credentials are separate from your Atlas website login.
4. Allow your current IP address in Atlas Network Access.
   Run `npm run session:init` to generate a private session secret without printing it.
   Existing valid secrets are retained. Set `FRONTEND_ORIGIN` and `API_ORIGIN` to
   your local browser origins (defaults are localhost:5173 and 127.0.0.1:4000).
5. `npm run check:db` compiles TypeScript, connects, pings, and disconnects.
   It writes no application records and never prints the connection string.
6. `npm run build` compiles the backend into `dist`.
7. `npm start` starts the compiled API, bound to this computer at
   `http://127.0.0.1:4000`. Visit `/api/health` to check database availability.
   Press Ctrl+C to stop. Startup requires a working database connection.

`npm run dev` provides source-file watching through tsx. Its execution was blocked
in the Codex sandbox by a Windows user-information lookup error; use the compiled
build and `npm start` if you encounter the same issue.

## Credentials and version control

`.env`, `node_modules`, and compiled output are ignored. `.env.example` contains
placeholders only. Never put credentials into the frontend, Git, or chat.
Do not disable TLS verification to resolve a connection problem.
If Git's Windows certificate backend fails in the sandbox, a command-scoped
`-c http.sslBackend=openssl` can use Git's alternative TLS backend with verification
still enabled. GitHub push authentication has not yet been verified.

## Current verification

- Dependencies installed; npm reported zero known vulnerabilities at installation.
- TypeScript build passed.
- Atlas connection and read-only ping passed after correcting the local username.
- Live HTTP health check returned 200 with the database connected; unknown API
  routes returned 404. The temporary verification server was stopped afterward.
- Frontend and backend production builds pass. No production deployment exists yet.
- Ten offline tests pass (`npm test` from `backend`), including safe administrator setup diagnostics.
- The Atlas integration suite passes (`npm run test:integration`): registration,
  login, logout, persisted sessions, CSRF, cookie tampering, rate limits, disabled
  accounts, server-enforced admin access, catalog visibility, group filters,
  literal search, variant/discount pricing, and pagination. The suite uses only synthetic
  fixtures in a fresh `cauth_test_<random>` database, removes that database after
  the test, and never writes fixtures into `caffenext`. It checks database identity
  and initial emptiness before taking ownership for cleanup.

## Catalog and model conventions

Accessories are the main catalog focus: barista tools, espresso accessories,
milk tools, brewing accessories, measuring tools, cups, storage, and cleaning.
Additional sections cover capsules and pods, beans and ground coffee, machines
and grinders, and spare parts. These are the agreed organization, not seeded
categories or inventory. Real products, prices, and images must come from the owner.

Products support category references, specifications, compatibility, weight,
pack quantity, roast, images, draft/active/archive state, and variants.
Money uses integer MAD centimes: `12990` means MAD 129.90. Discounts must be
lower than regular prices. Products with variants use variant stock; parent
stock must stay zero. Variant codes are unique within their product; product
SKUs are globally unique once their declared index is created.

Categories support parent references. User records store bcrypt hashes, default
to the customer role, and omit hashes from document JSON/object serialization.
Registration/login use bcrypt (bcryptjs implementation, cost 12), strict input
allowlists, and database-backed sessions. Registration always creates customers;
role and account-status fields from callers are rejected. Model defaults alone
do not enforce authorization.

Indexes are declared for unique slugs, SKUs, emails, catalog browsing, and text
search. Automatic index creation remains disabled. Startup and administrator
creation explicitly ensure the unique email index before user writes. Startup
also ensures category/product indexes before catalog writes. No collections or indexes were created
as part of the offline model tests. A Mongoose unique index declaration alone
is not a validation check.

Future write services must load documents and call `save()` so cross-field
validation runs; direct query updates bypass document validation hooks. They
must also verify referenced categories exist, prevent category ancestry cycles,
and whitelist writable user fields. Availability will derive from active state
and stock, rather than a second flag that could drift out of sync.

## Authentication API

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/auth/csrf` | Establish an anonymous session and obtain its CSRF token. |
| POST | `/api/auth/register` | Accept only name, email, password; create customer and sign in. |
| POST | `/api/auth/login` | Accept only email and password; sign in. |
| POST | `/api/auth/logout` | Destroy the server-side session and clear its cookie. |
| GET | `/api/auth/me` | Return the current active customer's or administrator's public profile. |
| GET | `/api/admin/access` | Verify administrator access; not a dashboard or statistics endpoint. |

Send JSON for POST requests with `X-CSRF-Token` from the CSRF endpoint and the
session cookie. Registration/login rotate the session ID and return a new token.
Fetch callers must retain cookies. A future Vite frontend will proxy `/api` to
the backend, keeping browser calls on one origin; unrestricted CORS is not enabled.

Passwords require at least 12 characters and at most 72 UTF-8 bytes, without null
characters. They are never logged. Login failures share a generic message.
Session cookies are HttpOnly, SameSite=Lax, and limited to eight hours. MongoDB
stores sessions with a TTL index. Access checks load the current user from the
database, so disabling or demoting a user takes effect on their next request.
API and login/register rate limits currently apply per IP in one local process.
Before a multi-instance deployment, configure a shared rate-limit store and the
actual trusted proxy. Production requires HTTPS origins and secure cookies;
deployment configuration is deferred while development remains local.

## Create your first administrator privately

In VS Code, choose **Terminal > New Terminal**, change into the backend folder,
and run `npm.cmd run admin:create`. This compiles the code, asks for a name and
email, and prompts twice for a hidden password. No password is passed through
shell arguments, written to a file, or printed. Use a separate website password,
not your Atlas database password. The command creates a new admin directly in
MongoDB, rejects existing email addresses, and never promotes an existing account.
It requires a real interactive terminal. The owner has created their real
administrator account using this command. Automated tests create accounts only
in their temporary database. Use the store's Sign in page to access your account.

## Catalog API

`GET /api/catalog/products` reads the real database. Supported filters are `q`
(literal search, max 100 characters), `group` (accessories/capsules/coffee/machines/care),
`sort` (newest/price-asc/price-desc), `page` (1–1000), `limit` (1–24), and optional
`featured=true`. Invalid or unknown query fields return 400. Prices are sorted
using discounts or the lowest variant price, and inventory totals use variant
stock when variants exist. Public responses omit storage provider IDs.

See `CHECKLIST.md` for progress.

## Add products and photos

1. Restart the local application after backend changes: Ctrl+C in the running
   terminal, then `npm.cmd run dev` from the repository root.
2. Open `http://localhost:5173/login` and sign in with your website administrator
   email and password (not the Atlas database password).
3. Choose **Manage products & images**, then **Add product**. Direct URL:
   `http://localhost:5173/admin/products`.
4. Fill in the name, type, full description, unique SKU, price in MAD and stock.
   The URL slug is generated from the name and can be edited.
5. Select a category, or enter a new category name and click **Create category**.
   The category is created and selected immediately, independently of product save.
6. Under **Product photos**, choose up to six JPG, PNG or WebP images from your
   computer, each at most 5 MB and 20 megapixels. Images are optimized before
   transfer and independently decoded/re-encoded to WebP on the backend, with
   metadata removed and a maximum edge of 1600 pixels. The first image is the
   cover; **Make cover photo** changes its order. Add useful image descriptions.
7. Choose **Published — visible in shop** and click **Save product**. Draft and
   archived products remain hidden. A published product needs an image and an
   active category. Visit the shop to verify the listing.

**Edit** changes an existing product. **Archive** hides it without deleting the
record or images; reopen Edit and publish to restore it. Optional sale price
must be lower than the regular price. Compatibility, coffee weight, pack size,
roast and merchandising flags are supported. Existing variants are preserved,
but adding/editing variants is not yet part of this form.

Uploaded photos live in `backend/storage/products`; MongoDB holds their URLs.
That folder is excluded from Git. Back it up along with your Atlas database:
copying or pushing source code alone does not back up uploaded photos. Removing
a photo from a listing does not erase its disk file. Unattached uploads are
retained; automatic cleanup is deferred. Moving the store online will require
persistent storage or migration to Cloudinary/another image service.

Admin APIs require an active administrator session and CSRF token:

- `GET/POST /api/admin/categories`
- `GET/POST /api/admin/products`
- `GET/PUT /api/admin/products/:id`
- `POST /api/admin/products/:id/archive`
- `POST /api/admin/uploads` (multipart `images` field only)

Startup creates the declared category/product indexes before accepting writes,
including unique slugs and SKUs. Update services verify category references and
local image existence and save Mongoose documents to run cross-field validators.
Archive is reversible; no permanent-delete API is exposed in this increment.

Verification: ten backend offline tests, two frontend money/slug tests
(`node --test src/utils/product-form.test.ts` from `frontend`), and the Atlas
integration suite passed. Integration checks cover customer/admin permissions,
six-photo upload, oversized/invalid images, CSRF, served WebP images, duplicate
SKUs, draft visibility, publishing, price updates, category validation and archiving.
Browser QA used an isolated temporary database to sign in, create a category,
upload a photo, publish a product and verify its MAD price in the shop. Desktop
and 390px mobile editor layouts were checked. Test databases and uploaded files
are cleaned up; the owner's real catalog is not populated with test products.

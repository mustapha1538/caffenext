# Project checklist

## Environment and repository
- [x] Inspect installed tools and workspace.
- [x] Verify standalone Node.js, npm, Git, and VS Code installations.
- [x] Clone the empty GitHub repository and set project commit identity.
- [x] Create Atlas Free cluster (confirmed by screenshot).
- [x] Prepare ignored local credentials file and safe example.
- [x] Verify successful database authentication and network connectivity from this environment.
- [ ] Verify GitHub write authentication and push changes.

## Backend foundation
- [x] Install Express, Mongoose, Helmet, TypeScript, and development tooling.
- [x] Separate app, server, configuration, script, and utility modules.
- [x] Validate environment settings without printing credentials.
- [x] Add read-only database check and health endpoint.
- [x] Pass TypeScript build.
- [x] Pass database ping (local username mismatch corrected).
- [x] Verify live health endpoint and unknown-route 404 response.

## Future increments
- [x] Define and validate product, category, and user schemas with index declarations.
- [x] Pass seven offline model validation tests; no fixtures written to Atlas.
- [ ] Define database models, validation, and indexes.
- [x] Ensure unique user email index before authentication writes.
- [x] Ensure catalog indexes at startup before enabling catalog write APIs.
- [x] Implement registration, login, logout, persisted sessions, CSRF, validation, and rate limits.
- [x] Verify backend-enforced customer/admin permissions and disabled-account checks.
- [x] Pass ten backend offline tests and the isolated Atlas integration suite.
- [x] Provide private interactive administrator creation and session-secret setup commands.
- [x] Owner creates their real administrator account privately (confirmed by success screenshot).
- [x] Create React/TypeScript/Vite/Tailwind storefront with routing and icons.
- [x] Build responsive homepage, wordmark, category navigation, shop, and about page.
- [x] Connect login, registration, profile, logout, and admin access landing page.
- [x] Connect catalog browsing, literal search, group filters, price sorting, and pagination to MongoDB.
- [x] Verify desktop/mobile layouts and browser login error handling.
- [x] Pass catalog visibility, pricing, search, and pagination integration checks.
- [x] Provide one command to start frontend and backend together locally.
- [x] Add administrator product list, creation, editing and reversible archiving.
- [x] Add category creation and selection in the product editor.
- [x] Add local multi-image uploads, cover selection and descriptions.
- [x] Verify uploads, publishing, category references, duplicate SKUs, stock and price validation.
- [x] Verify the browser upload/publish/shop flow against an isolated test database.
- [ ] Add variant editing, permanent deletion, and unused-upload cleanup when needed.
- [x] Build brand wordmark, favicon, and storefront design system.
- [x] Build and connect catalog, category groups, search, and product details.
- [x] Confirm the owner's first real product is published (photo and MAD price shown).
- [x] Add product gallery, public specifications, variants, stock and related products.
- [x] Add browser-persisted cart, quantity controls, removal and server-verified totals.
- [x] Validate live prices, stock, variant selection, hidden items and cart input.
- [x] Verify refresh persistence, cross-tab synchronization and mobile cart layout.
- [x] Pass four frontend utility tests and expanded cart/details integration checks.
- [ ] Add account-linked cart synchronization between devices if needed.
- [ ] Build customer account, cart, wishlist, and orders.
- [ ] Implement stock-safe checkout with cash-on-delivery orders.
- [ ] Obtain contact, shipping fees, policies, and other missing business details.
- [ ] Build protected admin CRUD, inventory, orders, coupons, and reporting.
- [ ] Configure image storage with the owner's credentials.
- [ ] Verify authentication, permissions, commerce, and responsive layouts.
- [ ] Production deployment (deferred: local development requested).

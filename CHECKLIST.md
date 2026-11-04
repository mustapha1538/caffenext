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
- [ ] Create catalog/user indexes in Atlas before enabling write APIs.
- [ ] Implement authentication and backend-enforced roles.
- [ ] Build brand logo and storefront design system.
- [ ] Build and connect catalog, categories, search, and product details.
- [ ] Build customer account, cart, wishlist, and orders.
- [ ] Implement stock-safe checkout with cash-on-delivery orders.
- [ ] Obtain contact, shipping fees, policies, and other missing business details.
- [ ] Build protected admin CRUD, inventory, orders, coupons, and reporting.
- [ ] Configure image storage with the owner's credentials.
- [ ] Verify authentication, permissions, commerce, and responsive layouts.
- [ ] Production deployment (deferred: local development requested).

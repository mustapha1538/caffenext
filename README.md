# CAFFENEXT

Coffee equipment commerce platform for Morocco. English, MAD, cash on delivery.
Development is local. This repository currently contains the backend foundation;
the storefront, commerce APIs, authentication, and admin interface are pending.

## Architecture

- Planned frontend: React, TypeScript, Vite, Tailwind, React Router, Lucide.
- Backend: Express, TypeScript, Mongoose, MongoDB Atlas.
- `backend/src/config`: environment validation and database connection.
- `backend/src/scripts`: read-only connection check.
- `backend/src/utils`: credential-safe error descriptions.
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
- No storefront or production deployment exists yet.

See `CHECKLIST.md` for progress.

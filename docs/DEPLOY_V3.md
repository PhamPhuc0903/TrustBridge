# TrustBridge v3 — Windows + Vercel / Render / PostgreSQL cloud

## Architecture
React/Vite on Vercel; NestJS on Render (separate long-running Node service); PostgreSQL on Neon. The frontend calls HTTPS API at `VITE_API_URL`; the backend uses explicit CORS origins. Local mode still uses the Vite proxy and Docker. No framework changes. This is an invite-only classroom pilot, not a regulated investment service. Do not upload personal identity documents, sensitive real business data, or send money.

## 1. Test locally before deployment
Extract into a new folder, stop older services, start Docker Desktop, then run `start_windows.bat`. Existing local Docker volume may retain v2 data: use a dedicated volume/project or back up first. For a clean presentation database, reset only via local Admin; it deletes all pilot state. No cloud reset. Run `verify_windows.bat` with TEST only when you consent to deleting local data. Local accounts use `Demo123!` and are listed on login screen only. Open http://localhost:5173; Swagger http://localhost:8000/docs; http://localhost:8000/api/v1/ready.

## 2. Initialize a NEW cloud database (one-time)
Create a separate Neon project/database for the pilot. Copy the direct PostgreSQL connection string including `sslmode=require`. Never use a production database, never paste credentials in GitHub, Vercel frontend variables, screenshots or chat. In a dedicated PowerShell window at project root (Node 22, Internet):

```powershell
npm ci
$env:APP_MODE='cloud'
$env:DATABASE_URL='PASTE_NEW_NEON_DIRECT_CONNECTION_STRING'
$env:INIT_PILOT_DB='YES'
$env:DEMO_PASSWORD='REPLACE_WITH_RANDOM_NONADMIN_PASSWORD_16_PLUS_CHARS'
$env:ADMIN_PASSWORD='REPLACE_WITH_DIFFERENT_RANDOM_ADMIN_PASSWORD_16_PLUS_CHARS'
npm run db:generate
npm run db:push
npm run db:seed:cloud
```

Do NOT use `--accept-data-loss` or `--force-reset`. `db:push` is chosen for a new class pilot database; for a long-lived deployment use reviewed Prisma migrations with backups. The seed script refuses nonempty user tables. The five non-admin sample accounts share the supplied demo password for convenience; Admin has a separate password. Use a random password generator, not the placeholders. Close this PowerShell window afterwards so temporary variables do not affect local mode. Keep credentials privately. Accounts: `hai@demo.test`, `quan@demo.test`, `tea@demo.test`, `speak@demo.test`, `new@demo.test`; private admin `admin@demo.test`. Sample profiles are fictional. Do not share admin password with visitors.

## 3. Backend on Render
Push this extracted project root (contains package.json and render.yaml) to GitHub. Do not commit any .env files. Create a Render Web Service, select repo, root directory blank. Node 22. Build:
```
npm ci --include=dev && npm run db:generate && npm run build -w server
```
Start: `npm run start`. Health check path `/api/v1/ready`. Set environment variables:

| Key | Value |
|---|---|
| APP_MODE | cloud |
| DATABASE_URL | Neon pooled or direct SSL connection URL for this new database |
| JWT_SECRET | separate cryptographically random >=32 characters (do not use default) |
| CORS_ORIGINS | https://YOUR-PROJECT.vercel.app (exact origin, no trailing slash; set temporarily to http://localhost:5173 until Vercel URL is known) |
| AI_MODE | rules (or mock for fixed sample scores; http requires configured adapter) |
| ENABLE_SWAGGER | false; true only if you explicitly need API docs |
| REGISTRATION_CODE | random private invite >=12 chars; omit to disable new registrations |

Do not set DEMO_PASSWORD or ADMIN_PASSWORD on Render: they are needed only for the one-time seed. Render provides PORT; do not set localhost bind. `render.yaml` is an optional Blueprint alternative. After deployment, open backend URL + `/api/v1/ready`, verify `status: ready`.

## 4. Frontend on Vercel
Import the same GitHub repository; Root Directory is the repository root (not client). `vercel.json` sets Vite preset, install/build/output commands and SPA fallback. Node 22 if available in settings. In Project > Settings > Environment Variables set `VITE_API_URL=https://YOUR-API.onrender.com` (no `/api/v1` or trailing slash). Deploy. Copy the final Vercel production URL into the Render `CORS_ORIGINS` setting and restart/redeploy API. If using preview domains, add their exact origin separated by commas, never use wildcard. Redeploy frontend if VITE_API_URL changes. Test refresh on `/login`, `/app/discover` after signing in. Only VITE_API_URL is public; do NOT put database URLs, JWT or invite secrets into VITE variables. Vercel hosts the frontend, not the PostgreSQL server or NestJS process in this design.

## 5. Acceptance
Run non-destructive check from project root:
```powershell
$env:API_URL='https://YOUR-API.onrender.com'
npm run test:cloud
```
Optional `TEST_EMAIL` and `TEST_PASSWORD` environment values run login and check blind feed; never print or commit the password. Cloud check does not create deals or reset. Then manually test role workflow in browser. Verify database persistence by refreshing and re-login, and again after service restart. See DEMO_V3.md. On Render free plan, a service can sleep after inactivity; open readiness URL before class and keep local as fallback. Do not configure destructive test scripts to target cloud. The prepared config is not evidence of an actual successful deployment; account access and network needed to complete that step.

## 6. Operational boundaries
Real accounts and role-based data; rule scores check completeness, text signals, and self-declared tags, not actual revenue or success probability. Seed scores remain MOCK. `AI_MODE=http` is an adapter for a separately configured trusted scoring service. eKYC is Admin pilot verification, NDA is acknowledgement only, Smart Escrow has no bank integration, fees and ledger are simulated, no actual financial service. Data room encryption / genuine KYC / production penetration testing / legal licensing / backup and monitoring / distributed rate limiting are still required before a public financial launch. Rate limiting here is single-process, best-effort; behind a proxy IP grouping may throttle a class together. Use invitation-only access and fictional data for this presentation.

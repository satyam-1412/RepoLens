# RepoLens

AI-Powered GitHub Repository Analyzer

Use Node 24 and run `npm ci`, then `npm start`. Open http://127.0.0.1:3000. The previous profile reviewer is available at /portfolio. Restart after changes. Run `npm test` for offline tests.

Copy .env.example to .env only if .env does not exist. GITHUB_TOKEN is optional. Use a token limited to public data. GEMINI_API_KEY enables AI reports and GEMINI_MODEL selects the model. With AI enabled, public metadata, up to 12,000 README characters, 150 root entries and 100 dependency records are sent to Gemini. Verify generated advice before running any commands.

POST /api/analyze accepts JSON with a url field containing a public GitHub repository URL or owner/repo. The dashboard reads root package.json dependency groups and simple requirements.txt lines. It does not inspect nested source files or resolve transitive dependencies. Language percentages use GitHub byte counts.

## Accounts and private history

Run npm run db:setup once after npm ci. On Windows with PostgreSQL 18 installed this creates an isolated cluster in %LOCALAPPDATA%/RepoLens/postgres on loopback port 55432 when DATABASE_URL is empty. Alternatively provide a PostgreSQL DATABASE_URL before setup. Setup generates a JWT_SECRET when missing, applies migrations and generates Prisma Client. Keep .env private. npm start starts the managed database if needed. Set PORT to 3001 if 3000 is occupied.

Register with an email and a password of 12 to 256 characters. Signed-in repository analyses are saved automatically. History reopens snapshots without new API calls. Guest and portfolio results are transient. Sign-out clears the browser cookie. JWTs expire after seven days. This local version has no email verification, password recovery or server-side session revocation. npm test creates and removes temporary users when DATABASE_URL is configured.


## Background repository analysis

Set REDIS_URL to a dedicated Redis instance with noeviction, or leave it unset for direct analysis. This Windows installation uses the portable redis-windows community build under %LOCALAPPDATA%/RepoLens/Redis-8.12.2-Windows-x64-msys2. After extracting that build, node local-redis.mjs --init generates local settings. npm start starts managed Redis on loopback port 16379. Local Redis is ephemeral. Restarting Redis can lose pending jobs. Saved reports remain in PostgreSQL.

The API runs a BullMQ worker with concurrency 3. Send Prefer: respond-async to POST /api/analyze to get a jobId, then poll GET /api/jobs/{jobId} with the same account. HTTP 202 indicates pending work. Without this header the API waits for the result. Complete public reports with AI and no warnings are reused for ten minutes. Repository changes may take that long to appear. The portfolio reviewer uses its existing separate cache.

## Repository questions

Open Ask about on a live or saved report. The chat searches the latest default branch, even for historical reports. POST /api/chat accepts repo, question and optional previous question. It ranks paths and overlapping line excerpts by keyword matches. Up to eight selected public files under 100 KB are read per question. Gemini receives at most six excerpts plus the current and previous questions. Chat stays in browser memory. Coverage is partial, especially for large trees, generated code and unsupported languages. Verify claims with the commit-specific source links.

## Docker deployment

Use Docker Engine with Compose v2 and Node 24. For a new checkout, add GITHUB_TOKEN and GEMINI_API_KEY to .env for live integrations. Keep this file private. Run the following from the project directory.

```sh
npm run compose:smoke
```

This generates missing Compose-only settings, validates the configuration, builds the image, starts the services, waits for health checks and requests five routes. It leaves the services running. Open http://localhost:3002. The host port can be changed with REPOLENS_HTTP_PORT. The web container runs Prisma migrations before starting. Docker uses isolated database and Redis volumes, so existing native accounts and history stay in the native installation. Keep COMPOSE_DB_PASSWORD stable for an initialized database.

Use docker compose ps to inspect services, docker compose logs app to inspect startup and docker compose down to stop while retaining volumes. The deployment only publishes the app on loopback. For a hosted installation, use HTTPS, supply runtime secrets through the host, configure backups and check that /readyz returns HTTP 200. /healthz reports process health. /readyz also checks configured database access and queue availability. Do not publish database or Redis ports.

For native tests run npm ci, npm run build and npm test with a disposable test database and Redis configured. Integration tests create temporary records. Without service settings some tests are skipped.
 
## Render free deployment

Use render.yaml as a Blueprint with a new private repository. Check that the workspace has unused free database and Key Value slots and no payment method before applying. The Blueprint targets Singapore, creates isolated services and generates a JWT secret. It does not copy local data or API credentials. Keep automatic deploys disabled to conserve build minutes. For AI features, set GEMINI_API_KEY on the web service using a separate project without billing. GITHUB_TOKEN is optional and should have public read access only. Do not commit either value.

Check /readyz after deployment. Free PostgreSQL expires after 30 days, so export data before expiration. The free web service sleeps when idle and free Key Value data is temporary. See https://render.com/docs/free for limits.

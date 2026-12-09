# Ruhig Fit: netcup migration, 2026-10-23

## Live status
Frontend: https://ruhigfit.hellbyte.de, netcup server (Debian 13).
The existing transkript.hellbyte.de Caddy block and sprachnotiz-beta service are preserved.
Backend/Auth/Storage now run on netcup under https://ruhigfit.hellbyte.de/supabase. The old hosted project qzuyjhctzklobpmjngur is PAUSED (dashboard verified).

## Runtime
Independent Next.js standalone build, Node 22.23.4 verified against official SHA256 checksums.
Systemd service ruhigfit-web, account ruhigfit (nologin), listens only on 127.0.0.1:3101.
Caddy supplies HTTPS, forwards to that port and overrides CF-Connecting-IP with the actual client IP.
Environment: /etc/ruhigfit/frontend.env, root-only, frontend publishable key only, no service role.
APP_ORIGIN is explicitly https://ruhigfit.hellbyte.de. CSRF checks use it rather than an internal proxy URL.
Sites authentication headers cannot authenticate users on this host; Cloudflare fallback bindings fail closed.
Logouts are scoped to the current session.

## Paths and rollback
Current app: /srv/ruhigfit/release/work/ruhig-fit-netcup/server.js
Node: /opt/ruhigfit/node-v22.23.4-linux-x64/bin/node
Service file: /etc/systemd/system/ruhigfit-web.service
Caddy configuration backup: /etc/caddy/Caddyfile.before-ruhigfit-20261023
Runtime service sandbox needs .next/cache to exist and be owned by ruhigfit.
Only reload Caddy after validating its full config; preserve the other site's block.
Sites production checkout was not edited.

## Validation
Next production build and TypeScript passed. Security integration checks passed after adapting the Cloudflare test binding to the independent runtime shim.
HTTPS /login, /beta, /demo, /manifest.json, /sw.js return 200.
Foreign Origin to login returns 403. Unauthenticated /api/state returns 401.
The three existing accounts sign in and can read their own state and social API on the new domain.
Tobias: 16 stored sessions, 2 plans; Ronny: 3 sessions, 2 plans; MJ: 0 sessions, 3 plans at verification time.
transkript.hellbyte.de remained HTTP 200. No training data was written or deleted.

## Original preparation notes (completed below)
Need a verified database export (roles/schema/data, including auth.users), storage objects, Edge functions and cron tasks.
The Free project offers no downloadable scheduled backup. Source DB password is separate from app/root passwords.
Prepared local getpass helper: work/configure-ruhigfit-db-export.py (outside this source directory).
It writes only a mode-0600 pgpass in mode-0700 work/ruhigfit-migration-private, never echoes a password.
Next: export, deploy only necessary Supabase services with local/private database ports, restore, validate counts/IDs/friend relationships/auth and media, final synchronized cutover, then pause hosted Supabase.
No automatic source-backend switching is configured yet. New hostname has its own browser local storage; users should synchronize active sessions on the old hostname before switching.

## Completed backend cutover
Supabase Docker reference self-hosted/v0.8.3, reduced to db/auth/rest/storage/functions and a localhost-only API gateway. PostgreSQL patched to official image supabase/postgres:17.11.0.007 (actual PostgreSQL 17.11 verified). No public DB, Studio or service administration ports.
Source data exported with certificate and hostname verification using the provider CA. Source writes were held using SHARE locks during the final export. A single transaction restored auth.users/auth.identities and all 21 public application tables. Sorted row counts and data fingerprints matched for all 23 tables before enabling target access.
Original user UUIDs, password hashes, roles, plans, training history, friend relationships, beta settings and pending/deletion state were retained. Source storage.objects count was zero. A private fitwars-media bucket has matching 5 MB and JPEG/PNG/WebP restrictions. A temporary storage object was successfully uploaded, read and deleted.
After hosted Supabase was paused, production login/state/social checks passed for Tobias, Ronny and MJ. Unauthenticated training state returns 401; foreign Origin returns 403. Anonymous REST returns no private account rows. Ronny and MJ cannot access administrator approvals. Existing transkript site remained 200 throughout final verification.
New service-worker version excludes /supabase, and CSP is same-origin rather than allowing the retired cloud endpoint. No external AI service is configured. No SMTP credentials were available or configured; email delivery requires separate setup.
Backend lifecycle: ruhigfit-backend.service; queued beta cleanup and expired training trash: ruhigfit-maintenance.timer every minute; daily private SQL/storage/config backups: ruhigfit-backup.timer at 04:15 server local time. A manual post-cutover backup was verified. Server backup directories are root-only; final source and current recovery backups were copied over SSH to a local mode-0700 folder. Runtime source-password file was removed after use.
Server had approximately 1 GB RAM available after cutover; all containers and the pre-existing project remained running. Normal operations were verified; no large concurrency/load test or physical-phone test was performed.
The old chatgpt.site frontend was not changed; users should use the new ruhigfit.hellbyte.de address. The private GitHub mirror is updated with this independent Node adaptation. Deployments remain manual; a GitHub push does not automatically change production.

## 2026-10-23 privacy and encrypted backup update
Desktop launcher/week and template cards share space on wide screens. Body measurements, age, height, complaint profile and Health imports are retired. Client upgrades/imports and backend reads/writes strip those retired fields while preserving real exercise loads and repetitions. Existing three account rows contained no body measurements or Health events. Privacy and beta terms are explicit drafts with provider/contact fields marked “Folgt noch”; they are not ready for an open public beta. The project is currently private and non-commercial; future commercialization is undecided.
Daily backups are now encrypted using age v1.3.2 before final storage, with a 30-day server retention. Only a public recipient is on the server; the private identity is outside the repository on the operator Mac. A current encrypted snapshot is manually mirrored to private GitHub; GitHub upload is not scheduled. Git history retains that snapshot until repository-history removal. Never upload plaintext exports, generated runtime environment or private identity files.

## Account startup and efficient offline synchronization
The first-run dialog waits for the authenticated account snapshot. Existing server rows and established cached accounts are marked configured, without replacing templates/history; only confirmed empty new accounts get automatic setup. The demo intentionally starts fresh. Local edits are persisted immediately, then uploaded after a short debounce; visibility/reconnect wakes synchronization. Visible idle checks run every 60 seconds instead of 12, hidden/offline checks stop, and failures back off. Private conditional state requests authenticate normally and read only the revision when unchanged (304, no body). Independent changes can merge against a known base; ambiguous concurrent edits retain both versions for review. Auth is still checked by every private route; middleware no longer duplicates those API-route checks. No external AI, extra cache service or schema migration is introduced.


## 2026-10-27 conservative database memory adjustment
The database held approximately 12 MB of data at review. All Docker MemoryReservation values were zero; mem_limit values are ceilings, not preallocated RAM. PostgreSQL shared_buffers was reduced from 128 MB to 64 MB, with connection limits, work_mem, container memory caps, auth and function settings unchanged. An encrypted backup completed successfully before the controlled database-only restart. The previous server Compose file is /srv/ruhigfit/backend/compose.before-memory-20261027-181948.json. Restore that file and recreate only db to revert.

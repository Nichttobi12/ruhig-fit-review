# Ruhig Fit on netcup
Production: https://ruhigfit.hellbyte.de

This source copy contains the Node/Next.js adaptation. Original Sites source is retained separately and was not edited.
Build from this directory with Node >=22.13: npm run build:netcup. For the current shared workspace dependency layout, npm run package:netcup packages the standalone runtime and static media. This checkout expects its workspace location work/ruhig-fit-netcup when sharing dependencies with outputs/ruhig-fit.

The deploy/netcup folder contains the reduced backend stack and its upstream license. Generated credentials, data, backups, .env files, and the rendered gateway config are deliberately excluded. Never use example credentials to start a deployment.

Runtime details and validation are recorded in docs/netcup/MIGRATION.md. Application source/API code uses APP_ORIGIN for CSRF protection; Sites identity headers are disabled; Cloudflare fallback bindings fail closed. Session logout is local. /supabase requests are excluded from service-worker caching. Authentication and data now live on the same domain under /supabase.

The public API uses legacy HS256 anon/service keys generated on the server. DB and individual containers publish no public ports. The private gateway binds to localhost only and requires an API key. Caddy handles TLS and preserves the pre-existing transkript.hellbyte.de site.

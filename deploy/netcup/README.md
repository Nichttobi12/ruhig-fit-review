# Reduced Supabase stack for Ruhig Fit
Official Supabase self-hosted/v0.8.3 configuration, pinned images. Only PostgreSQL 17, GoTrue, PostgREST, Storage and Edge Runtime are retained. No Studio, metadata service, realtime, image proxy, analytics or connection pooler.
A private Nginx gateway on 127.0.0.1:8001 requires the configured anon/service API key. Public access is through the existing Caddy TLS endpoint under /supabase. Only fitwars-api is routed; beta-cleanup is private.
Runtime secrets are generated on the server. No generated .env or gateway configuration belongs in source control.
Docker ports for PostgreSQL and individual services are not published. Container memory caps, log rotation and PostgreSQL connection/memory tuning are configured for the small VPS.
Signup is disabled at GoTrue; beta account creation remains server-controlled through fitwars-api and existing administrator approval. No SMTP credentials were available; email delivery must be configured separately before password-reset emails can be offered.

The Next.js service uses server-only SUPABASE_INTERNAL_URL=http://127.0.0.1:8001 for backend requests. Keep the public URL unchanged for browser authentication cookies. Writes use the native Node HTTP transport with an exact byte Content-Length; this avoids the large-body stall observed with fetch on this deployment.

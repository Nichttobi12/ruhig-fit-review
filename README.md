# Ruhig Fit

Private, non-commercial fitness test project. Future commercialization is undecided. Production: https://ruhigfit.hellbyte.de/ . Current runtime is independent Next.js on netcup, with a self-hosted Supabase backend. The old hosted Supabase project is paused.

## Development
Use Node 22.13+ and install dependencies with the pinned pnpm version in package.json. Copy `.env.example` to `.env.local` and fill only the public publishable key from your own environment. Never copy service-role keys to frontend configuration. Run `pnpm exec next dev`. Build using `pnpm build:netcup`; packaging and runtime paths are documented in `docs/netcup/MIGRATION.md` and `deploy/netcup`. Deployment is manual and must preserve the other site on the server.

## Data and privacy
Only account information and training-related data are needed. Body measurements, age, height, complaint profiles and Health imports are retired; old imports are minimized on client upgrade and backend reads/writes. Exercise load and bodyweight-as-load mode are retained. Beta and privacy pages are drafts until provider/contact details and the remaining legal classification have been completed. Do not promote the open beta as legally ready while those fields say “Folgt noch”.

## Backups
`backups/` contains only encrypted age snapshots. The private decryption identity is separate from GitHub and the server. See `backups/README.md`. No plaintext database dumps, runtime secrets or real `.env` files belong in source control. Daily encrypted server backups have 30-day retention; the GitHub mirror is a manually created recovery snapshot retained in Git history.

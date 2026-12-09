# Closed beta launch

Public entry: `/beta`. The isolated `/demo` remains available without a real account. Current implementation and deployment details: [beta-lifecycle.md](beta-lifecycle.md).

1. Applicants choose username, email and password (10–128 characters) immediately, provide experience/device and accept the beta deletion notice. Supabase Auth stores the password hash; the new profile remains pending with the label **Nutzer Beta**. Optional `?source=gym`, `?source=instagram` or `?source=reddit` is a source label, without tracking cookies.
2. A private `/beta#<ticket>` link displays the application status. Only SHA-256 of the random 256-bit ticket is stored. The fragment is not sent in HTTP requests/referrers. There is no automatic email delivery, so applicants should save the link.
3. Tobias approves applications under Friends → Approve access. Access then lasts until Tobias closes beta. Existing permanent members do not count against the **50 additional beta places**. Approval and closure are transactional; no automatic approval or friendship occurs.
4. Applicants log in with their chosen credentials after approval. Old invitation-only applications remain supported, without a seven-day expiry. Tobias can rotate their private link if needed.
5. Rejecting deletes the application/account and associated data. Closing beta revokes and deletes all beta accounts, preserving permanent accounts and the explicitly protected Tobias, Ronny and MJ identities. Durable jobs retry incomplete deletion automatically. The admin must type **BETA SCHLIESSEN** to confirm closure.

The header Feedback icon lets users explicitly submit category, message and screen. No training, health information, screenshots or browser details are automatically attached. Feedback is admin-only and limited to ten submissions per rolling 24 hours.

Apply `friends-registration.sql`, `beta-access.sql`, then `beta-lifecycle.sql`. Deploy the four files in `supabase/functions/fitwars-api/` and the matching Sites source. No paid AI provider calls or new paid services are introduced.

Validation includes TypeScript, 218 app tests, social security integration, mocked deletion/credential/role/rate checks, actual PostgreSQL capacity and purge checks inside rolled-back transactions, and 320/390px previews. No real user was deleted and beta remains open.

Suggested rollout: invite 10 testers first, then 25, then 50. Ask for three real workouts and a short reflection; this is an optional feedback goal, never an access expiry. Recruit across experience levels, ages and phone platforms. Share only `/beta` publicly, never personal status links.

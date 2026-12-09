# Private friendships and approved registration

Registration is public from the login page; app membership remains closed until Tobias (the existing database admin) approves. New registrants supply an email, username and password. Auth credentials are created only on the server; no password is kept in application tables, logs or browser storage. This flow does not send a verification or approval email: the person can try logging in after Tobias has approved them. Manual approval is not proof that an email address belongs to a person.

A pending/rejected/missing membership is denied at password login and on every Edge Function request, including already-issued/direct Supabase tokens. The server-rendered home also checks membership. No authorization relies on editable `user_metadata`. There is no automatic status promotion. An inactive account is not made visible in the friend list.

Admin-only `/api/members` lists pending and rejected requests, and supports explicit approval or rejection. Approval creates an ordinary social profile with a random ID/handle and activates membership; it creates no friendship. Rejection is reversible. Concurrent/stale decisions use compare-and-set and cannot silently overwrite a changed status. Existing approved memberships cannot be modified through this registration review API. The moderation audit stores the decision and IDs, not credentials.

Friend IDs use the existing unique immutable social handle. Existing IDs are `tobias`, `ronny`, `mj`; new IDs are random `u-` IDs. Requests are case-insensitive and require the recipient to accept. Sending the opposite request is not acceptance. Either participant can remove/cancel/reject, and neither unrelated users nor the sender can accept another person's incoming request. Blocking removes sharing; unblocking does not restore it. Removal is checked server-side for history, progress, posts, comments and challenges; existing downloaded data cannot be remotely erased from another device.

All former `site` posts become friends-only. There is no directory of every user and no automatic friend creation. MJ, Ronny and Tobias's three existing accepted pairs remain unchanged. Demo behavior remains isolated.

Apply `supabase/friends-registration.sql` before the updated Edge Function. It adds recoverable rejection, registration dates, case-insensitive account uniqueness, unordered-pair friendship uniqueness, and a service-only rate reservation (5 requests per visitor/hour, 40 total/hour). The rate key hashes the forwarded visitor address with a server secret; plain IP addresses are not stored. The counter uses a transaction lock and old buckets expire. All exposed tables use RLS and service-only mutation grants. Account RLS also requires active membership.

Deploy `index.ts`, `membership.ts` and rebuilt `handlers.js` to the existing `fitwars-api`; do not replace the project or user data. The Supabase connection in this environment sees a different project, so deployment uses the authenticated Supabase dashboard for qzuyjhctzklobpmjngur. Do not apply changes to pokevault.

Verification: membership integration tests cover pending/active/rejected access, malformed/duplicate/rate-limited registrations, metadata injection, admin-only decisions, stale reviews and recoverable rejection. `tests/security.test.mjs` exercises actual social handlers against an isolated SQL database, checking requests, acceptance, removal, no auto-reconnection, blocked users, cross-user/private data isolation and role protection. No production account or friendship is modified for testing.

Supabase references: https://supabase.com/docs/reference/javascript/auth-admin-createuser and https://supabase.com/docs/guides/database/postgres/row-level-security .

# Delivery desk • sandbox runbook

The website branch includes the portal activity MVP and its WaaS ancestor. Use the repository root for the new Netlify rewrites. Keep the entire preview behind access controls and verify the published file allowlist before any release. Do not publish the repository wholesale.

1. Reconnect sandbox database access. Confirm the existing waas_accounts and activity migrations, backup and rollback plan. Review and apply the delivery migration in isolated staging only. Verify anon and authenticated cannot read or write directly and only the gateway can select and insert. Test two fictional accounts and concurrent same-revision writes.
2. Deploy the sandbox gateway only after reviewing the fixed allowed origin and sandbox project. Set WAAS_ADMIN_IDS server-side to exact staff auth UUIDs. Keep secrets in function settings. Require confirmed email and pre-enrolled verified TOTP. First authenticator enrollment is available at /admin/ for allowlisted accounts only. Enroll immediately after allowlisting, because until then the email inbox alone can claim it. Lost-device recovery is still manual in Supabase.
3. Open /admin/ at the authorized preview origin. Sign in by email code, complete the authenticator challenge and choose a fictional account. Use Add to Home Screen in the browser for a shortcut. No offline caching. /waas/ → Activity shows authenticated customers their own activity and approved summaries.
4. Record each evidence reference, assigned next task and due date. Never enter credentials, signed links or customer data in this sandbox. Use restart for changed artifacts. Follow the signed receipt steps below. Only check approval after verifying the exact decision and any shared summary. Alerts remain pending.
5. Run node --test tests/*.mjs and run both tests/portal_browser.py and tests/desk_browser.py with Python Playwright and CHROMIUM_PATH set. Browser tests use fictional responses. Verify real MFA denial and success, isolation, sign-out, mobile layout and route behavior again on the isolated origin.
6. Before any launch reconcile main and the actual hosting root, confirm regular Netlify credits and explicit deployment authorization, require secure staff session and MFA recovery review, private previews, automated receipt validation, final byte approval, rollback rehearsal and production access tests. Verify both routes, access denial and post-release evidence independently. Never infer launch from a branch or local pass.

## Sandbox integration handoff

Both repositories use feature/fulfillment-desk. Read sandbox_delivery.py and the sandbox Edge Function together. Never send secrets to chat or commit account packets. No production or hosted deployment occurred.

1. Confirm both delivery migrations in an isolated sandbox. Configure DELIVERY_ACCOUNTS in the function secret store as a JSON map keyed by fictional account UUID. Each entry contains actor (dedicated auth UUID), scope (website or visibility) and key (unique random secret per account, at least 32 bytes). On the private engine host set DELIVERY_ACCOUNT, DELIVERY_KEY and SANDBOX_ANON_JWT via its secret store. Never disable JWT verification. No service role is needed on the engine.
2. Record scope through work at /admin/ with MFA. Run python sandbox_delivery.py qa REV job.json private-preview using the displayed next revision. Supply the matching fingerprint and full measured reviews and independent gates except pending client approval. Only signed receipts advance to approval.
3. Verify the exact artifact decision with staff MFA, then separately authorize the sandbox copy. Record matching approved_digest and client_approval evidence in the private job. Run python sandbox_delivery.py release REV job.json private-preview. This copies to a fresh temporary directory, checks bytes and structure, then discards it. It cannot publish or verify a live URL. A failed copy requires restart. Retry interrupted transfers with identical inputs and original revision. A running claim may repeat the isolated copy. Stored decisions are idempotent. Inspect unresolved claims manually before recovery.
4. Set site in the job and use python sandbox_delivery.py monthly REV job.json care.json. The care packet account must be the same UUID. Review bilingual output locally with fulfillment.py monthly. Only aggregate evidence and a report fingerprint go to the desk. Share a reviewed summary separately.
5. Local checks passed for 14 focused Python tests, 10 Node tests including both workflows and a failed copy, and both mobile Chromium scripts. Run ENGINE_DIR=/path/to/engine node --test tests/*.mjs from the website. Auth, storage and external responses were simulated. Hosted database authentication failed before migrations. Verify migration grants, MFA, cross-account denial, receipt replay and origin enforcement on the real sandbox before release. Reconcile main, restore regular hosting credits and obtain separate production authorization. No production adapter is enabled.

## Admin portal (feature/admin-portal, December 28)

Branched from feature/fulfillment-desk at 48dc0cc. Adds no migration, billing or production change.

- /admin/ opens a project board: filters for overdue, blocked, your move and client requests, search, and preview and live links. Each project holds the delivery steps, client requests with replies and minutes, client-visible updates and links. English and Spanish.
- New gateway actions admin_board, admin_requests, admin_reply and admin_links require the allowlist and MFA. Replies and links write an audit row. Saving a link never changes the project stage.
- Blocking before artifact review, or during monthly care, keeps the current step. From client approval onward it still forces a restart.
- A run stuck for 15 minutes can be restarted by staff. A late engine result then fails its revision check.
- Two writers on one revision now return 409 instead of 502. Due dates use Central time.
- /admin/ and /waas/ send no-store, noindex and a Content Security Policy.

Checks: node --test tests/*.mjs with ENGINE_DIR, both browser scripts, and tests/delivery-security.sql after all five migrations on local Postgres 16 with stand-in auth and storage schemas. The board query uses PostgREST embedding and has not run against the hosted API.

Before the sandbox deploy: restore database access, compare applied migrations, run tests/delivery-security.sql, set the gateway origin to the preview that will serve this branch, and decide verify_jwt (the deployed version 5 has it off; the gateway validates user tokens and engine signatures itself).

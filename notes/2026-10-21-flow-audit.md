# Presora: account, reports, usage and billing review (2026-10-21)

## Implemented

- Authenticated manual scans now save the report on the server and return the real scan ID. The browser no longer performs a second insert, so bypassing the browser cannot skip the usage write.
- Browser and public API scans now share a database-backed reservation before AI calls: one active scan per account, a two-minute lease, brand and monthly allowance checks, and a monthly attempt budget of three times the plan allowance (capped at 10,000 attempts). Failed provider attempts count toward the spending guard, not toward the successful-analysis allowance. Failed or crashed requests cannot hold the lease indefinitely.
- The analysis insertion trigger now locks the profile row before checking and incrementing usage, preventing concurrent inserts from both spending the final allowance.
- Stripe webhook write failures now return HTTP 500 and release the event claim for retry. Credit increments no longer fall back to a non-atomic balance read/write. Unpaid Checkout sessions do not grant credits; asynchronous payment success is handled separately.
- Stripe period-end fields are read from subscription items where required by the current API shape. Invoice failure also supports the nested subscription reference.
- Billing identifiers and status fields are protected from direct browser updates. Nullable plan values can no longer bypass plan protection.
- Account deletion now paginates and batches storage cleanup, revokes refresh sessions before deleting the Auth account, and cascades profile, analysis and assistant-conversation deletion through database foreign keys. Grant audit records can retain a null grantor rather than block deletion.
- The client audit now describes the real averaging method, omitted failed responses, possible single-model results, model self-assessment and the effect of uploaded context. It no longer promises independent fact checking or exact reproducibility.
- TypeScript errors were fixed in shared UI props, button variants, cookie preferences and ambient Node types.

## Verification

- Vitest: 54 tests passed across 16 files, including regressions for webhooks, storage pagination, scan reservation and server-side persistence.
- TypeScript application check: passed.
- Vite production build and SEO prerender (12 routes): passed.
- Database checks: reservation, busy, attempt and usage limits; browser privilege checks; protected billing updates; nullable plan protections.
- A synthetic Auth user and analysis were created and deleted inside a rolled-back transaction to verify account cascades. No real account was deleted.
- SQL tests were run before schema changes; the applied migrations are stored in `supabase/migrations` using their server-assigned versions.

## Deployment and boundaries

- Four database migrations were applied to the connected Presora production project.
- Application and function changes remain local and must be deployed together, especially `analyze.js` and `useBrewing.ts`.
- No commit or push was made.

The Stripe endpoint must subscribe to `checkout.session.async_payment_succeeded`; the event-sync script now includes it. The script was not run against a live Stripe account.

Registration and plan-selection code was inspected. A real email verification flow, AI purchase journey, actual payment/refund or live cancellation was not performed. The Playwright suite was not run, in line with the repository instruction to execute it only when explicitly requested. Unit tests use mocked Stripe and Supabase clients and do not prove a production purchase succeeds.

AI outputs remain probabilistic. This change clarifies the method, but it does not convert model self-assessments into independently verified measurements. Provider IDs, prompts and account knowledge may change between scans.

The new reservation covers `analyze.js` and `api-analyze.js`. Scheduled monitors and competitor scans retain their existing controls and are not covered by this new attempt budget. This is not a global provider spending cap.

Existing Supabase advisor warnings remain: leaked-password protection is disabled and vector is in the public schema. The application-side reCAPTCHA preflight is not server-side protection for direct Supabase signup requests.

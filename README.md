# Amplibet — Nextbet demo

A static, synthetic sportsbook demo for first-deposit and betting journey analysis in Amplitude.

- **Site:** https://shermozle.github.io/nextbet/
- **Amplitude:** [SR] Amplibet (Nextbet), Amplidemo project **924550**
- **No backend, real accounts, real payments, or real bets.** Browser state persists locally.

## Run

```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

Vite serves at `/nextbet/`. The build is in `dist/`; pushing `main` deploys GitHub Pages through Actions. The client ingestion key is public by design; no secret API keys belong in this repository.

## Presenter controls

Open **Presenter controls** in the page footer.

- **Smooth onboarding:** verification and deposits succeed.
- **Verification friction:** first verification attempt needs an address retry.
- **Payment recovery:** first deposit attempt fails, then succeeds.
- **Result demo markets:** advances the simulated markets to their predetermined results and settles pending bets once.
- **Start fresh visitor:** signs out, clears the slip and restores demo market availability; saved accounts remain available to log in again.

For the main story: join → verify → set a limit → deposit → select odds → place a bet → result markets → inspect My bets and wallet. These are simulated operations only. `WELCOME` is an optional code; no unverified bonus value is promised or credited.

## Historical data

`scripts/backfill.mjs` deterministically generates 90 complete Sydney calendar days (4 September–2 December 2026), covering 6,000 synthetic visitors. The dataset includes signup abandonment, verification friction, payment recovery, slip abandonment and returning customers. Generated customer behaviour is illustrative, not Nextbet data.

```sh
node scripts/backfill.mjs              # Generate and validate, no network writes
AMPLITUDE_API_KEY=<project-key> node scripts/backfill.mjs --send
```

The script writes local `data/` files, validates lifecycle order and wallet reconciliation, and ingests in checkpointed batches. Never delete the ingestion checkpoint and resend casually: server deduplication has a limited window. Stable IDs and the checkpoint prevent accidental duplicate runs. The data files and ingestion manifest are excluded from Git.

## Analytics and Replay

The event contract is implemented in `src/nextbet/NextbetApp.tsx` and mirrored by the generator. Every product event is marked `synthetic`, with `dataset`, `data_origin`, `device_type`, `acquisition_source`, `surface`, and AUD currency. `event_source: simulated_server` distinguishes the demo's financial/identity outcomes from client behaviour; real implementations send authoritative outcomes from their servers.

Session Replay records current browser sessions at 100% sampling, using conservative masking with a narrow allowlist for public product copy and synthetic market labels. Historical HTTP events do not create historical replay recordings. Signup and login forms are additionally marked `amp-mask`. No name, email, date of birth, address or payment details are explicitly sent as event/user properties.

## Braze story

Map the stable Amplitude customer ID to Braze `external_id`. Cohort export only matches profiles already in Braze. Show a registered-without-first-deposit cohort, with marketing consent and self-exclusion/risk suppression enforced. The historical dataset includes suppression properties. The demo account UI supports marketing opt-out; production self-exclusion and risk decisions remain server-owned.

No Braze destination credentials are shipped and no campaigns are sent. Funnel-derived cohorts need scheduled sync; do not promise real-time sync for unsupported cohort conditions. The round-trip extension imports explicitly synthetic Currents-style message events and product outcomes to demonstrate measurement. It does not claim an active Braze integration or actual Nextbet lift.

### Round-trip synthetic wave

`scripts/braze-roundtrip.mjs` adds a separate deterministic dataset to the original backfill, reusing existing customer IDs. It selects 400 customers eligible at entry on 23 November: 300 assigned to onboarding assistance and 100 to a no-message holdout. All seven-day windows are complete. Events include Canvas entry, email send/delivery/open/click/bounce/unsubscribe, first deposit and settled bets. Friendly event names are normalized demo labels; `source_event` identifies the corresponding Currents event family.

```sh
node scripts/braze-roundtrip.mjs
AMPLITUDE_API_KEY=<project-key> node scripts/braze-roundtrip.mjs --send
```

Retain `data/braze-roundtrip-checkpoint.json`; repeated sends resume rather than reupload. The original backfill is not regenerated or overwritten. Illustrative first-deposit conversion is 90/300 (30%) versus 15/100 (15%). These deliberately constructed outcomes explain holdout measurement, not a real experiment or customer result. Clicking-to-conversion is descriptive; compare all assigned users to discuss incremental impact. Converted and unsubscribed users update the properties used by the original audience.

Production integration requires outbound cohort sync plus inbound [Braze Currents](https://www.amplitude.com/docs/data/source-catalog/braze), with matching Amplitude user ID and Braze external ID. No Braze credentials or live messages are involved in this demo.

## What is intentionally simulated

Fixtures, market outcomes, customer identities, money and verification. Match results determine single/multi/void returns consistently; settlement is idempotent. Deposit amounts respect a Sydney calendar-day limit. Historical results use synthetic per-day market IDs. The site clock is anchored to the 3 December 2026 demonstration catalogue.

## Origin

Adapted from [shermozle/amplibet](https://github.com/shermozle/amplibet), retaining its React/Vite stack, browser analytics approach and accessible modal focus trap. This version has a dedicated Nextbet-inspired interface and journey engine.

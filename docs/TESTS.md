# Test guide

Run from the extracted project root after npm ci with Node 24.

```text
npm test
npm run test:sql
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

Playwright starts a production server on port 3042 and uses a temporary SQLite database. Remove DC_DATA_DIR overrides when running these tests to keep test accounts isolated. To use an installed Chromium set BROWSER_PATH to its executable path before running the browser tests. The SQL checks run in an isolated PGlite database with PostGIS, stubbed storage schema and test roles. They do not modify a remote Supabase project.

The tests cover account creation, proposal publication, file upload, comments, polls, moderation, snapshots, ballot limits, conflicts, receipts, city separation, application capacity, service verification, revocation, opt-in messaging, approval of evidence, challenge reporting, source-linked summaries and phone routing. The demo preview can be regenerated with npm run preview. Its output is a single HTML file in the repository root. Open it in Chrome or Edge. All account records in the HTML file are fictional examples. Use the Node application for persistent data.

Manual staging checks still needed include email confirmation and recovery, each linked identity provider, actual SMS and IVR delivery, map keys and quotas, storage and permissions on the chosen Supabase project, WhatsApp requests, external AI response review, QR scans on the published domain, live accessibility and language review, backup restoration and load testing.

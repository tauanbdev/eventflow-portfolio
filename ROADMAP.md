# Engineering roadmap

## Implemented and locally verified

- [x] Fictional public demo with separate domain and persistence modules.
- [x] Individual RSVP, gift intentions, mock card authorization, manual reconciliation, and local audit history.
- [x] Responsive invitation envelope, countdown, guest guide, and organizer filters.
- [x] 12 passing domain, demo integration, and presentation tests; syntax and build checks.
- [x] Public deployment manually exercised, desktop screenshots and workflow GIF.

## Implemented, pending external verification

- [ ] Run the browser integration suite in CI, inspect the actual mobile captures, and address any regressions.
- [ ] Run the Firebase emulator tests (token access, forged amount, concurrent intents, audit deletion).
- [ ] Run incremental strict TypeScript checking in CI.
- [ ] Compile and run the Windows self-test on GitHub Actions; verify real tray notifications on Windows.
- [ ] Connect the Vercel project to the GitHub source and validate a Git-triggered build.
- [ ] Create an isolated staging Firebase project and test across devices.

## Future production gates

- [ ] Invitation expiration, rotation/revocation, organizer editing and migration.
- [ ] Independently verify immutable audits, abuse protection, backup/restore and monitoring.
- [ ] Full accessibility audit, stronger linting, and incremental TypeScript migration across modules.
- [ ] Optional bank/provider integration only after security, privacy and owner approval.

No real payment or confidential event data is included in this public edition.

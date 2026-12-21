# Engineering roadmap

## Implemented and locally verified

- [x] Fictional public demo with separate domain and persistence modules.
- [x] Individual RSVP, gift intentions, mock card authorization, manual reconciliation, and local audit history.
- [x] Responsive invitation envelope, countdown, guest guide, and organizer filters.
- [x] 12 passing domain, demo integration, and presentation tests; syntax and build checks.
- [x] Public deployment manually exercised, desktop screenshots and workflow GIF.

## Verified in GitHub Actions

[First successful CI run](https://github.com/tauanbdev/eventflow-portfolio/actions/runs/50924886232).

- [x] Browser integration suite passed; mobile and dashboard capture artifact generated.
- [x] Firebase emulator tests passed (token access, forged amount, concurrent intents, audit deletion).
- [x] Incremental strict TypeScript checking passed in CI.
- [x] Windows compile and offline self-test passed in CI.

## Pending external verification

- [ ] Inspect the mobile capture artifact visually and verify real tray notifications on a Windows device.
- [x] Connect the Vercel project to the GitHub source (limited to this repository).
- [x] Validate a Git-triggered production build: commit `280d466` deployed successfully and the public demo was smoke-tested.
- [ ] Create an isolated staging Firebase project and test across devices.

## Future production gates

- [ ] Invitation expiration, rotation/revocation, organizer editing and migration.
- [ ] Independently verify immutable audits, abuse protection, backup/restore and monitoring.
- [ ] Full accessibility audit, stronger linting, and incremental TypeScript migration across modules.
- [ ] Optional bank/provider integration only after security, privacy and owner approval.

No real payment or confidential event data is included in this public edition.

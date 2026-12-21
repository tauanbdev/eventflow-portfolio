# Changelog

## 1.1.0 — Portfolio enhancement

### Added
- Editorial, responsive guest invitation with interactive envelope, countdown, event details, and FAQ.
- Fictional card authorization flow without card fields or actual transactions.
- Attendance breakdown and status filters for the operations dashboard.
- Browser integration suite, Firebase Emulator Suite test cases, strict TypeScript checking for a new presentation module, and Windows CI job.
- Captured desktop screenshots and workflow animation from the deployed demo, plus deployment and verification documentation.

### Changed
- Tightened name-token matching, gift state transitions, stale-intent reopening, and Firestore rule checks.
- Improved keyboard focus, reduced-motion behavior, form labels, and responsive presentation.
- Connected the Vercel project to this repository and verified a Git-triggered production compilation. Pinned Node 22.x to match CI and avoid automatic major upgrades.

### Verification
12 automated Node tests, syntax/source checks, and the demo build passed locally. The deployed fictional guest and organizer workflow was manually exercised. GitHub Actions reported success across the web (including scoped strict TypeScript check), Chromium/mobile browser, Firestore Emulator, and Windows compile/offline self-test jobs. See [CI run #1](https://github.com/tauanbdev/eventflow-portfolio/actions/runs/50924886232). Live cloud staging and Windows tray behavior on a real device remain unverified.

## 1.0.0 — Portfolio baseline

Sanitized the original event workflow; separated domain logic, persistence adapters, guest and organizer interfaces, and Windows notifier source. Published the initial local-only web demonstration.

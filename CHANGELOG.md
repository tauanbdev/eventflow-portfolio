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
- Prepared reproducible Git-based Vercel build configuration; direct deployment was verified.

### Verification
12 automated Node tests, syntax/source checks, and the demo build passed locally. The deployed fictional guest and organizer workflow was manually exercised. Browser automation, Firebase Emulator, TypeScript CI, and Windows compilation require successful CI runs before they are considered verified.

## 1.0.0 — Portfolio baseline

Sanitized the original event workflow; separated domain logic, persistence adapters, guest and organizer interfaces, and Windows notifier source. Published the initial local-only web demonstration.

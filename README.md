<p align="center">
  <img src="banner.png" alt="EventFlow — Wedding operations: RSVP, gifts, alerts" width="100%">
</p>

# EventFlow — Wedding Operations Platform

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%26%20Auth-DD2C00?logo=firebase)
![Windows](https://img.shields.io/badge/Windows-C%23%20WinForms-512BD4)
![License](https://img.shields.io/badge/license-MIT-green)
![Status](https://img.shields.io/badge/status-demo%20validated%20locally-blue)

> An event management platform that connects private invitations, individual RSVP, a gift registry, administrative reconciliation and desktop notifications.

Originally inspired by a real wedding planning workflow, EventFlow is a sanitized, fictional portfolio edition. It demonstrates full-stack engineering decisions without exposing personal data, payment identifiers or the original event infrastructure.

## Source code download

[Download the complete EventFlow source archive](EventFlow_Portfolio_GitHub.zip) and extract the `eventflow-portfolio/` folder before running the commands below. The archive contains all 37 source, test, documentation and configuration files with their original directory structure. This repository currently distributes the source as an archive; unpacked paths and automated GitHub CI are pending migration.

## What it solves

- **Guests:** find their invitation through a private family link, RSVP individually and register gift intentions.
- **Organizers:** create invitation groups, share personalized links, monitor attendance and reconcile actual received amounts with an audit trail.
- **Desktop:** a Windows tray companion for polling an authorized Firebase project and surfacing relevant changes.
- **Recruiters:** run the local demonstration without Firebase credentials, a payment account or any external service.

## Visual demo

Run the demo below to interact with these screens. The capture slots are intentionally labeled pending; see capture instructions in the archive (`docs/media/README.md`).

| Guest experience (mobile) | Operations dashboard (desktop) |
| :---: | :---: |
| *Screenshot pending: guest-mobile.png* | *Screenshot pending: admin-dashboard.png* |
| Private group link and individual attendance | RSVP metrics, gifts and audit history |

**Workflow recording:** asset slot `docs/media/workflow.gif` — record a guest RSVP, gift request, reported payment and administrator reconciliation. No real payment is initiated in the demo.

## Architecture

```mermaid
flowchart LR
  G[Guest invitation] --> D[Domain validation]
  A[Admin console] --> D
  D --> R{Repository adapter}
  R -->|Default demo| L[(LocalStorage)]
  R -->|Optional cloud| F[(Cloud Firestore)]
  A -->|Cloud login| AU[Firebase Authentication]
  AU --> S[Firestore security rules]
  S --> F
  F -->|REST polling| W[Windows tray notifier]
  W --> N[Desktop notifications]
  A -->|Manual reconciliation| H[Gift audit history]
  H --> R
```

The same domain module handles invitation IDs, independent responses, the gift catalog, state transitions and integer money values. The demo and cloud adapters isolate persistence. The desktop app uses authenticated Firebase REST polling, not a realtime push channel.

## Technology choices

| Layer | Technology | Rationale |
| --- | --- | --- |
| Web | HTML5, CSS, JavaScript ES modules | Lightweight interfaces, no framework runtime required |
| Domain | Pure JS functions | Logic independently testable; fewer UI-dependent bugs |
| Cloud | Firebase Auth + Firestore | Managed identity, rules, transactions and live dashboard listeners |
| Desktop | C# / .NET Framework / WinForms | Native Windows tray, DPAPI-protected session storage |
| Payments | Pix payload + QR encoding | Optional direct transfer; intentionally no custody or bank integration |
| Quality | Node test runner, GitHub Actions | Low dependency footprint, reproducible checks and Windows build in CI |

## Quick start (local demo)

Prerequisites: Node.js 22 or newer, npm, a modern browser.

```bash
npm ci
npm run dev
```

Open <http://127.0.0.1:4173/> for guests, and <http://127.0.0.1:4173/admin.html> for organizers.

1. Select **Use sample invitation** and select a response per guest.
2. Save the responses. Choose a gift and select the giver.
3. Register the gift and report payment (simulated; no real Pix).
4. Open the admin dashboard in another tab of the same browser profile, click **Open demo dashboard**, and confirm the actual amount for the simulated payment.
5. Inspect the audit section. **Reset demo records** clears local RSVP responses, gift records and history while retaining invitation groups.

Demo data stays in the same browser origin and profile. The demo contains no authentication boundary; it is intentionally sandboxed from real data. It cannot synchronize across devices.

### Development commands

```bash
npm run lint     # JS syntax + basic source credential scan
npm test         # Node unit and domain/repository integration tests
npm run build    # generates dist/ and runtime configuration
npm run preview  # serves the last generated build
npm run check    # all three checks
```

## Optional integrations

- Firebase staging setup (see `docs/ENGINEERING-REVIEW.md` in the archive): configure a fresh project, admin allowlist and rules. Cloud integration has not been end-to-end validated for this edition.
- Windows notifier (see `docs/ENGINEERING-REVIEW.md` in the archive): compile, self-test and configure the tray client. No binary or credentials are checked in.

## Repository layout

```text
apps/
  web/                   responsive guest and admin experiences
    src/                 domain, UI and persistence adapters
    assets/              shared CSS
  notifier/              native Windows client and scripts
infra/firebase/          security rules, indexes and Firebase config
tests/                   deterministic domain and demo integration tests
tools/                   build, local server and source checks
docs/                    visual assets and engineering notes
.github/workflows/       CI for web and Windows
```

## Engineering decisions and trade-offs

- **Family link as bearer credential:** 128-bit random tokens resist casual guessing, unlike four-digit codes. Links can still be forwarded or leaked, so additional authorization, expiration and revocation are future work.
- **Private lookup:** the guest reads one token-addressed RSVP record, not a public guest directory. Name matching is a UX check, not an independent authentication factor.
- **Money in cents:** integers avoid floating-point arithmetic for gift amounts and support manual reconciliation.
- **No automatic payment verification:** a reported Pix is not proof of payment. An administrator must reconcile the bank statement; an intent may be canceled without implying a refund.
- **Transaction lock:** deduplicates pending requests for a gift and giver. Rules and concurrency must be independently tested in staging.
- **Local-first demo:** synthetic records make review easy without exposing production systems; real cross-device synchronization is exclusive to cloud mode.
- **Polling desktop client:** simpler than a hosted push service, at the cost of latency (30–300 seconds, default 60) and network reads.

## Roadmap

- [x] Public-safe web demo, separated domain and persistence layers
- [x] Automated domain/demo tests and build checks
- [x] Cloud adapter and portable Windows source prepared
- [ ] Browser E2E and Firebase Emulator security/race-condition tests
- [ ] Verify Windows compilation and tray behavior on real Windows/CI
- [ ] Add GIF, mobile and dashboard screen captures
- [ ] Invitation rotation/revocation, migration and organizer editing
- [ ] Harden audit immutability, abuse protection, backups and monitoring
- [ ] Accessibility audit, stronger linting and TypeScript migration
- [ ] Optional bank/provider integration only after security and consent review

## License

MIT for original publishable code, subject to the repository owner's approval. The bundled QR encoder retains its third-party MIT copyright notice. Personal wedding media, contact details, private keys and production configuration are excluded.

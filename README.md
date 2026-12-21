<p align="center">
  <img src="docs/media/banner.png" alt="EventFlow — Wedding operations: RSVP, gifts, alerts" width="100%">
</p>

# EventFlow — Wedding Operations Platform

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%26%20Auth-DD2C00?logo=firebase)
![Windows](https://img.shields.io/badge/Windows-C%23%20WinForms-512BD4)
![License](https://img.shields.io/badge/license-MIT-green)
![Version](https://img.shields.io/badge/version-1.1.0-blue)
[![CI](https://github.com/tauanbdev/eventflow-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/tauanbdev/eventflow-portfolio/actions/workflows/ci.yml)

**[Live guest demo](https://eventflow-tauanbdev.vercel.app/)** · **[Live operations dashboard](https://eventflow-tauanbdev.vercel.app/admin.html)** · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md)

> An event management platform that connects private invitations, individual RSVP, a gift registry, administrative reconciliation and desktop notifications.

Originally inspired by a real wedding planning workflow, EventFlow is a sanitized, fictional portfolio edition. It demonstrates full-stack engineering decisions without exposing personal data, payment identifiers or the original event infrastructure.

## What it solves

- **Guests:** find their invitation through a private family link, RSVP individually and register gift intentions, and safely simulate card authorization.
- **Organizers:** create invitation groups, share personalized links, monitor attendance and reconcile actual received amounts with an audit trail.
- **Desktop:** a Windows tray companion for polling an authorized Firebase project and surfacing relevant changes.
- **Recruiters:** run the local demonstration without Firebase credentials, a payment account or any external service.

## Visual demo

The public demonstration uses fictional guests and browser-local storage. It requires no account, secrets, payment credentials, or installation. The captures are from the deployed v1.1.0 experience.

| Guest experience | Operations dashboard |
| :---: | :---: |
| ![Guest experience with invitation envelope](docs/media/guest-experience.jpg) | ![Operations dashboard with attendance progress](docs/media/admin-dashboard.jpg) |
| Responsive invitation, countdown, RSVP, and catalog | Attendance, reconciliation, and audit history |

![Workflow demo: invitation, RSVP, gift, and dashboard](docs/media/workflow.gif)

The automated browser suite passed on GitHub Actions and produced a 390-pixel mobile capture and a full dashboard capture. Download the **browser-test-captures** artifact from the [verified CI run](https://github.com/tauanbdev/eventflow-portfolio/actions/runs/50924886232).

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

Prerequisites: Node.js 22 LTS, npm, a modern browser.

```bash
git clone https://github.com/tauanbdev/eventflow-portfolio.git
cd eventflow-portfolio
npm ci
npm run dev
```

Open <http://127.0.0.1:4173/> for guests, and <http://127.0.0.1:4173/admin.html> for organizers.

1. Select **Use sample invitation** and select a response per guest.
2. Save the responses. Choose a gift and select the giver.
3. Register the gift and either report payment or simulate card authorization (no real Pix or card details).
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

## Verification

- **Passed locally:** 12 deterministic tests, JavaScript syntax/source checks, reproducible demo build.
- **Verified on the deployed demo:** invitation envelope, countdown, individual RSVP, simulated card authorization, dashboard filtering, manual reconciliation, and audit transition.
- **Verified Git-based delivery:** the Vercel production project is connected to this repository; commit `280d466` deployed successfully to the live URL.
- **Passed in GitHub Actions:** web checks (including scoped strict TypeScript checking), Chromium browser E2E, Firestore Emulator rules tests, and Windows compilation/offline self-test. [View verified CI run](https://github.com/tauanbdev/eventflow-portfolio/actions/runs/50924886232). The Windows job does not establish real-device tray compatibility, and emulator coverage is not a complete security audit.
- **Not production-ready:** external payment verification, cloud staging, invitation revocation, complete accessibility audit and Windows real-device testing require further validation.

See [deployment and verification](docs/DEPLOYMENT.md) and the [engineering review](docs/ENGINEERING-REVIEW.md).

## Optional integrations

- [Firebase staging setup](docs/ENGINEERING-REVIEW.md#firebase-staging): configure a fresh project, admin allowlist and rules. Cloud integration has not been end-to-end validated for this edition.
- [Windows notifier](docs/ENGINEERING-REVIEW.md#windows-notifier): compile, self-test and configure the tray client. No binary or credentials are checked in.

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

[Current engineering roadmap](ROADMAP.md) separates implemented functionality from work that is configured but not independently verified.

## License

MIT for the original publishable code. The bundled QR encoder retains its third-party MIT copyright notice. Personal wedding media, contact details, private keys and production configuration are excluded.

# Deployment and verification

## Public demonstration

- Guest: https://eventflow-tauanbdev.vercel.app/
- Organizer: https://eventflow-tauanbdev.vercel.app/admin.html

The public deployment is a static, fictional demonstration. Data is confined to browser-local storage. A fresh browser profile starts with seed records; cross-device sync is deliberately unavailable. The direct upload was exercised using fictional RSVP responses, a mock card approval and manual reconciliation.

## Reproduce from source

Use Node 22+ and run:

```sh
npm ci
npm run check
npm run preview
```

The default build writes `dist/`, excluding any real payment or Firebase configuration. To prepare Git-based Vercel deployment, use the repository root as the project root, framework Other, the build command `APP_MODE=demo npm run build`, and `dist` as the output directory. The checked-in `vercel.json` encodes these settings. Connect only the EventFlow portfolio repository to this Vercel project. Do not connect or alter the original wedding project.

## Independent validation

The CI workflow contains separate jobs for Node tests and type-checking, a mobile Chromium integration test, isolated Firebase Emulator rules tests, and a Windows notifier compile/self-test. Test captures are uploaded as CI artifacts; they contain only synthetic data. All four jobs passed in [CI run #1](https://github.com/tauanbdev/eventflow-portfolio/actions/runs/50924886232). The test artifacts are available on the run summary. This evidence does not replace a comprehensive accessibility audit, production security assessment or real-device tray test.

For optional staging, see [the engineering review](ENGINEERING-REVIEW.md#firebase-staging). Never reuse the original database. Although the emulator tests passed, until a separate staging review passes, treat the cloud adapter as experimental. Do not deploy real payment settings or grant public cloud access.

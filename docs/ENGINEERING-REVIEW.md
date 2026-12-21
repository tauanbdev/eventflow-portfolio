# Engineering review / publication notes

## Review before the first public commit

| Path | Action / status |
|---|---|
| Original wedding HTML | Never commit the original: embedded personal photos/music, payment recipient and production config. Replaced with a fictional responsive invitation. |
| Original admin HTML | Never commit original IDs and links; responsibilities moved into UI, domain and adapter modules. |
| Original Windows ZIP | Never commit installer or compiled files; extracted and adapted source to external configuration, with build and install scripts. |
| apps/web/src/domain.mjs | Money in cents, fixed catalog, independent RSVP, random IDs; stricter transition checks; strict JSDoc type-checking starts with presentation.mjs. |
| apps/web/src/firebase-repository.mjs | Emulator test cases passed in CI; broader staging validation pending. |
| infra/firebase/firestore.rules | Rule transition and audit checks tightened; emulator tests passed in CI. Abuse protection requires further work. |
| apps/notifier/src/Notifier.cs | Compile on Windows, validate sign-in, expiry/refresh, DPAPI, network errors, polling and baseline behavior. Consider modern .NET migration. |
| package.json / tools | Node commands and build ready; current lint checks syntax and basic patterns; separate strict JSDoc TypeScript checking passed for presentation.mjs. Add formatting and stricter lint rules. |
| Visual docs | Desktop captures and workflow GIF recorded from the deployed fictional demo. Mobile CI artifacts generated; visual review pending. |

## Firebase staging

This is optional; the local demo is the default. Do not use the original event database.

1. Create a fresh Firebase project, add a web app, enable email/password Authentication and create Firestore.
2. Create a dedicated test administrator in Authentication.
3. As project owner, create `administradores/<UID>` with boolean `ativo: true` in Firestore. Do not place admin passwords or service account keys in files.
4. Copy `.env.example` to `.env`, set APP_MODE=firebase and fill the four Firebase web configuration fields. Leave the three Pix fields blank for testing. Browser Firebase configuration is not a server secret; security rules are essential and compiled configuration is visible to clients.
5. Install Firebase CLI using its official instructions and sign in to the **staging** project only. From repository root, deploy rules and indexes after reviewing them:

```bash
firebase deploy --only firestore:rules,firestore:indexes --project YOUR_STAGING_PROJECT_ID --config infra/firebase/firebase.json
npm run dev
```

6. Add synthetic groups, test direct links in separate browser sessions, RSVP updates, gift duplicate requests, denied authorization, audit transitions and notifier queries. Never test on actual guests. Cloud bulk reset is disabled by this edition.

Do not deploy the optional cloud adapter or real Pix configuration until you have validated rule enforcement and concurrency, access lifecycle, backups, and authorization for each mutation. The rules are adapted and hardened from the source project, not independently security-audited. No payment was processed or verified by this portfolio build.

## Windows notifier

Windows PowerShell, .NET Framework 4.8 runtime and the Windows framework C# compiler are required.

```powershell
./apps/notifier/scripts/build.ps1
Copy-Item ./apps/notifier/notificador-config.example.json ./apps/notifier/bin/notificador-config.json
notepad ./apps/notifier/bin/notificador-config.json
./apps/notifier/bin/EventFlowNotifier.exe
```

Edit the local configuration to point to staging Firebase and the organizer panel. Sign in with the authorized test admin. The optional install script copies the executable/config into LocalAppData; uninstall script removes the local installation. The Windows compile and offline self-test passed in GitHub Actions; live notifications and real-device tray behavior remain unverified. Existing UI strings remain in Portuguese. The notifier polls the cloud directly rather than the demo LocalStorage, and session storage uses Windows DPAPI.

## Production gates

- Firebase Emulator Suite rules tests including non-admin listing denial, token-scoped reads, duplicate intents, forged amounts, and invalid transitions.
- Expiration/revocation of links, throttled lookups and writes, App Check or server-mediated authorization; prevent accidental disclosure in logs and analytics.
- Immutable audit policy, export/restore and retention policy; never expose guest lists publicly.
- Reconcile bank statements manually; integrate provider webhook with signed verification and idempotency only as a later feature if warranted.
- Verify Windows CI, run accessibility and responsive E2E, dependency/secret scans, and document failure/recovery flow.
- Review license ownership before publishing; original personal assets are not included.

## Suggested GitHub settings

Repository: `eventflow-portfolio`

Description: Private event invitations, individual RSVP, gift reconciliation and Windows desktop notifications — a Firebase-ready portfolio project.

Topics: javascript, firebase, firestore, authentication, csharp, winforms, rsvp, event-management, portfolio, github-actions, pix, local-first

```bash
git init -b main
npm ci
npm run check
git status --short --untracked-files=all
git add .
git diff --cached --stat
git diff --cached
git commit -m "feat: publish sanitized EventFlow portfolio baseline"
gh auth login
gh repo create eventflow-portfolio --public --source=. --remote=origin --push
```

Review the complete staged diff before making it public. Alternatively, create an empty repository in the GitHub UI and use `git remote add origin https://github.com/YOUR_USERNAME/eventflow-portfolio.git` then `git push -u origin main`. Do not execute both publication methods. After CI has run successfully, update the static status badge to the actual workflow badge, and add the screen captures.

Subsequent commits: `test: cover firestore authorization boundaries`, `fix: handle expired invitation links`, `docs: add verified demo screenshots`. Use branch protection and required CI checks; only create releases when verified.

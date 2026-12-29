# Deploy

[← Documentation index](README.md)

Manual deploy steps (any environment):

1. Create a Firebase project and copy Web config into `apps/web/.env` (see `.env.example`). Do not commit secrets.
2. `npm run build`
3. `firebase deploy --only firestore,hosting`

The default project alias in [`.firebaserc`](../.firebaserc) is `utsukemono-game`. Override with `firebase use` when needed.

## Continuous deployment (GitHub Actions)

Production deploys on `main` are handled by
[`.github/workflows/firebase-deploy.yml`](../.github/workflows/firebase-deploy.yml).

| Step | What runs |
|------|-----------|
| Path gate | Push must touch deploy paths (see [verification.md](verification.md#firebase-cd-path-patterns-main-deploy)) |
| Verify | `npm run test:game` on the same SHA (Java 21 required in CI) |
| Build | `npm run build` when hosting is in scope |
| Deploy | `firebase deploy --only hosting`, `firestore`, or both |

`Game verification` and `Firebase deploy` are separate workflows. Overlapping commits
(for example `firestore.rules` plus `packages/core/**`) may run `test:game` twice. That
duplication is intentional so web-only commits still pass the game oracle before deploy.

### GitHub Environment `production`

The deploy job uses `environment: production`. Optional manual approval is configured in
the repository or organization settings, not in this repo’s YAML.

### Required secrets (names only)

Configure under **Settings → Secrets and variables → Actions** (and/or the `production`
environment). Do not commit values.

| Secret | Purpose |
|--------|---------|
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | WIF provider resource name for `google-github-actions/auth` |
| `GCP_SERVICE_ACCOUNT_EMAIL` | Deployer service account (Firebase Hosting + Firestore Rules) |
| `VITE_FIREBASE_API_KEY` | Web production build |
| `VITE_FIREBASE_AUTH_DOMAIN` | Web production build |
| `VITE_FIREBASE_PROJECT_ID` | Web production build |
| `VITE_FIREBASE_STORAGE_BUCKET` | Web production build |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Web production build |
| `VITE_FIREBASE_APP_ID` | Web production build |

**Recommended auth:** Workload Identity Federation (WIF) via
[`google-github-actions/auth`](https://github.com/google-github-actions/auth). No JSON key
in the repository.

**Alternative (fallback):** Store a one-off service account JSON in `GCP_SA_KEY` and swap the
auth step to `credentials_json: ${{ secrets.GCP_SA_KEY }}`. Prefer WIF when the organization
blocks long-lived keys.

### WIF setup sketch

1. In GCP, enable IAM Credentials API and create a workload identity pool + GitHub OIDC provider
   bound to `atsuki-seo/utsukemono` (or your fork).
2. Grant the deploy service account `Firebase Hosting Admin` and a role that can publish
   Firestore rules (for example `Cloud Datastore User` plus rules release permissions, or a
   custom role matching your org policy).
3. Allow the GitHub principal to impersonate that SA (`roles/iam.workloadIdentityUser`).
4. Paste provider ID and SA email into the secrets above.

### Concurrency

Deploy workflows use `concurrency: firebase-deploy-${{ github.ref }}` with
`cancel-in-progress: true`. A newer push to `main` cancels an in-flight deploy run so the
latest commit wins instead of finishing an obsolete deploy first.

### Manual run

`workflow_dispatch` on **Firebase deploy** rebuilds/deploys using the same path filter outputs
on the selected ref (useful after secret or WIF fixes).

### Local path simulation

```bash
./scripts/ci-deploy-paths.sh firestore.rules
git diff --name-only origin/main...HEAD | ./scripts/ci-deploy-paths.sh --stdin
```

Outputs `workflow=`, `hosting=`, `rules=`, and `only=` aligned with CI.

<!-- cd-oracle-docs-only -->
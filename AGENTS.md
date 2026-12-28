# Agent guide (Utsukemono)

Canonical instructions for coding agents working in this repo. Human-oriented detail lives under [docs/](docs/README.md).

## Commands

```bash
npm install
npm test
```

`npm test` runs, in order:

1. `@utsukemono/core` unit/scenario tests (Vitest, no Java)
2. `npm run test:rules` — Firestore Security Rules against the Firestore Emulator
3. `npm run test:smoke` — integration smoke (Auth + Firestore emulators)

Build and dev:

```bash
npm run build -w @utsukemono/core   # required before web if core changed
npm run dev -w @utsukemono/web
```

See [docs/development.md](docs/development.md) for emulator + web `.env` setup.

## Java and Firestore Emulator

Rules tests and integration smoke start emulators via `firebase emulators:exec`. A JRE is required on `PATH` (Firestore Emulator).

If `java` is missing, set `JAVA_HOME` and prepend its `bin` to `PATH` before `npm test`. Example (adjust the path to your install):

```bash
export JAVA_HOME="$HOME/.local/jdk/jdk-21.0.13.1+2-jre"
export PATH="$JAVA_HOME/bin:$PATH"
```

Root `package.json` scripts `test:rules` and `test:smoke` fall back to `$HOME/.local/jdk/jdk-21.0.13.1+2-jre` when `JAVA_HOME` is unset.

## Hard constraints

- **Do not add Cloud Functions** (or other server-side game authority). Scope is Hosting + Firestore + anonymous Auth; see [docs/scope.md](docs/scope.md) and [docs/design-decisions.md](docs/design-decisions.md).
- **No plaintext role fields** on player documents. Roles belong in encrypted `players/{id}/secrets/role`; host role map stays in `sessionStorage` only. Rules enforce this; see [docs/threat-model.md](docs/threat-model.md).

## Changing Firestore Rules

Any change to [`firestore.rules`](firestore.rules) must pass:

```bash
npm run test:rules
```

Add or update tests under [`tests/rules/`](tests/rules/) when behavior changes.

## Repo hygiene (public)

Do not commit: `node_modules/`, `dist/`, `.env` (track `apps/web/.env.example` only), `firestore-debug.log`, `.firebase/`, emulator export dirs, or Vite/Vitest caches. See `.gitignore`.

## Before public release (not done in-tree yet)

- Choose and add a **LICENSE** at the repo root.
- Add **SECURITY.md** with a contact/path for vulnerability reports.

## Further reading

| Topic | Doc |
|-------|-----|
| Dev workflow | [docs/development.md](docs/development.md) |
| Why / Why not | [docs/design-decisions.md](docs/design-decisions.md) |
| Threat model | [docs/threat-model.md](docs/threat-model.md) |
| Out of scope | [docs/scope.md](docs/scope.md) |
# Security Policy

## Supported versions

Security fixes target the `main` branch and the latest tagged release, if any.

| Version | Supported |
| ------- | --------- |
| `main`  | Yes       |

## Reporting a vulnerability

Do **not** file a public GitHub issue for security-sensitive findings.

Report privately via [GitHub private vulnerability reporting](https://github.com/atsuki-seo/utsukemono/security/advisories/new) for this repository.

Include, when possible:

- Description of the issue and realistic impact
- Steps to reproduce
- Affected area (web client, Firestore Security Rules, `@utsukemono/core`, etc.)

We aim to acknowledge valid reports promptly and coordinate disclosure when a fix is ready.

## In scope

Issues that matter for this project typically involve:

- Bypass of Firestore Security Rules (unauthorized reads or writes)
- Leakage of encrypted role or other player secrets to clients that rules should deny
- Auth or session handling that exposes or corrupts other players’ data

Rule changes must keep passing:

```bash
npm run test:rules
```

## Out of scope (by design)

Utsukemono is a browser-hosted party game without server-side game authority. See [docs/threat-model.md](docs/threat-model.md) for intentional limits.

The following are generally **not** treated as vulnerabilities:

- A player or host tampering with their own browser, DevTools, or `sessionStorage`
- A malicious or careless host abusing host-only progression privileges
- Social deception or rule violations inside a trusted play group
# 0019 Payky's landing links its last APK

Status: accepted
Date: 2026-12-09

## Context

Payky's Android and iOS apps are no longer built: the release workflow ships
Finito alone, so a GitHub release made after v26.12.0 carries no
`app-release-signed.apk`. Payky's landing linked the APK as
`releases/latest/download/app-release-signed.apk` (landing/0005,
landing/0016), which would answer 404 from the next release on.

## Decision

Payky's landing links the APK of v26.12.0, the last release that built it:
`https://github.com/finitoapp/finito/releases/download/v26.12.0/app-release-signed.apk`.
Finito's landing keeps linking `releases/latest`.

## Alternatives considered

Dropping the APK from Payky's landing, which was rejected: the last APK
still installs and works.

## Consequences

Payky's APK no longer gets newer versions from the landing. Zapstore and the
web app stay as they were.

## Enforced by

- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > offers every way in before the FAQ, opening the web app first`
- `apps/web-app/e2e/landing-redirect.spec.ts > the download section offers every way in, the web app first`

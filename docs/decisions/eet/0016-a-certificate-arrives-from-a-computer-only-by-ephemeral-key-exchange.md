# 0016 A certificate arrives from a computer only by ephemeral key exchange

Status: accepted
Date: 2026-12-02

## Context

The first EET 2.0 cash-register certificate can only be obtained in a
browser signed in to MOJE daně: CA EET generates the key itself and hands
out a `.p12` file with an eight-character password, valid for a year. Many
merchants do this on a computer, while Finito runs on the phone or the
terminal. The financial administration advises against sending the file or
its password by e-mail, and opening the app's whole account on the
computer, as another device, would hand that computer the account's data
and wallet for the sake of one file.

account/0012 already moves an account between two devices by a QR, a Nostr
relay and a code typed into the source, with nothing but ciphertext on the
relay.

## Decision

The certificate travels over the same session as an account, under a
purpose of its own. finito.fit/eet, a page of Finito's landing with no
account and no Evolu, reads the `.p12` and its password in the browser,
so a wrong password shows at once, and shows a `payky:eet-cert` QR as the
session's source. The phone scans it in the EET setup, shows its six-digit
code once the page has locked onto it, the merchant types the code on the
computer, and only then does `{ p12, password }` travel, NIP-44-encrypted
between two throwaway keys. The phone checks the file again before it
stores it.

The purpose is part of the session everywhere it could be confused: the
QR's `payky:` type, and the labels of the HMACs behind the `hello` proof
and the code (`payky:<type>:hello:v1`, `payky:<type>:code:v1`; the account
keeps `payky:pair`'s, so its QRs and codes are unchanged). An account QR
cannot start a certificate session and a certificate QR cannot start an
account session, even for a phone that ignores the QR's type: the other
side drops its `hello`. Every rule of account/0012 — one device per
session, three code attempts, the QR's lifetime, repeats under the same
key — holds for both purposes.

The payload is bounded so the whole message stays under NIP-44's 64 KiB
plaintext, and neither the file nor the password is logged, put in an
error or stored on the way; the page forgets both once the phone has them.

## Alternatives considered

A web view of the portal inside the app that catches the download and the
password: a bank identity switches to the bank's app and back, which a web
view breaks, a state login inside a till app looks like phishing, and
reading the password from the page breaks with every change to the portal.
The PWA on the computer as another device of the account: it would get the
whole account for one file. E-mail or a cloud drive: what the financial
administration warns against; the phone's file picker still shows a cloud
drive for a merchant who chooses it. A CSR from the phone: CA EET does not
accept one.

## Consequences

The landing gains a page and a dependency on the relays the apps use, and
the phone needs a camera for this path; downloading the certificate on the
phone stays the other way in. A relay sees only ciphertext between two
keys that live for one session.

## Enforced by

- `packages/core/src/integrations/eet/eet-certificate-transfer.test.ts > certificate transfer > sends the certificate to the phone whose code was typed`
- `packages/core/src/integrations/eet/eet-certificate-transfer.test.ts > certificate transfer > a certificate QR never starts an account session, nor the other way`
- `packages/core/src/integrations/eet/eet-certificate-transfer.test.ts > certificate transfer payload > rejects %s`
- `packages/core/src/integrations/nostr/nostr-account-transfer.test.ts > transfer code > depends on the purpose, which keeps the account's labels`
- `packages/core/src/modules/shared/payky-uri.test.ts > payky uri > an account code and a certificate code never pass for each other`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > serves the certificate handoff at finito.fit/eet`
- `apps/landing/src/deployment.test.ts > landing deployment > serves the certificate handoff at Finito's addresses only`

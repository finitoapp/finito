# 0031 The EET page's links to the waiting sales, the log and Advanced wait for the setup

Status: superseded by eet/0034
Date: 2026-12-20

## Context

eet/0028 keeps the row of the sales waiting for EET always on the EET page,
beside the log and Advanced, so the merchant sees that nothing waits. Before
the establishment number and a certificate are stored (eet/0025) nothing can
wait, the log is empty and Advanced has nothing the setup needs, as a trial
certificate is offered on the certificate screen. The three rows only
lengthened the page a merchant is setting up, while whose the tips are and
the EET policy already waited for the setup.

## Decision

Everything eet/0028 decided holds, but its row of the waiting sales, the
log's row and Advanced show only once the number and a certificate are
stored, together with the tips and the policy. Before that the page is the
status, the certificate, the number, the switch and the link to the help.

## Alternatives considered

Keeping Advanced before the setup, for the sandbox and the start day: both
follow a certificate, a trial one included, which shows the rows.

## Consequences

A merchant whose number is erased sees the rows go until it is stored again;
the sales still waiting are a press away from the status block meanwhile
(eet/0028's state 2).

## Enforced by

Untestable: no test renders Finito's EET page. `EetSettings` in
`apps/native-app/src/features/settings/eet/eet-settings-page.tsx` draws the
rows under the same `configured` as the tips and the policy, and review
keeps them so.

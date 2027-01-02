# 0025 EET setup is one page of the stored settings, without a wizard

Status: superseded by eet/0034
Date: 2026-12-17

## Context

eet/0014 derived where a setup wizard opens from the stored settings. The
wizard still walked the merchant through screens that store nothing (an
opening question, three portal steps) and showed a separate overview once
reporting was on, so the same settings had two screens and a merchant coming
back to change one of them went through the wizard again. Most of what the
wizard taught happens on the portal MOJE daně, which the merchant reads once.

## Decision

Finito's Settings → EET is one page, the setup and the overview at once,
drawn from what is stored and nothing else: the certificate row that opens
the certificate screen, the establishment number edited in its row, the
switch that turns reporting on, in the order the setup takes them, then
whose the tips are and the EET policy. The
portal guidance moves to help articles the page links to.

The switch cannot turn reporting on while `findEetConfigurationGaps` names a
gap (no establishment number, no certificate, an expired one): it still takes
the press, shows itself on for a moment, flips back and a toast names what is
missing, so the reason appears where the merchant acted; `enableEet` refuses
in that case too. A test certificate is
no gap: with it reporting goes to the sandbox (eet/0004), and the page says
so (eet/0026). Nothing about the setup's progress is stored, as before.

Going live from the sandbox is saving the merchant's own certificate on the
certificate screen: saved while the sales go to the sandbox (a test
certificate, or the playground chosen), it also selects production in a
build that reports there (`storeOwnEetCertificate`). The page it returns to
opens the establishment number for the merchant to check once, since a
trial stored the sandbox's `11` when none was set; that request lives in the
address only (`?check=unit`), not in a stored flag. A trial is never offered
over the merchant's own valid certificate, which it would replace, and it
does not switch reporting on again when it already is.

## Alternatives considered

Keeping the wizard of eet/0014 and only restyling it: two screens for one set
of settings, and a merchant who only replaces a certificate walks through
steps that do not concern it.

## Consequences

The page looks the same on every device of the account and after any break,
since it shows only stored settings. A merchant who has not set up EET sees
the empty rows and a link to the help, not a guided path; the help carries
what the wizard's portal steps said. Payky's web settings keep their own
screen.

## Enforced by

- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > names every missing piece of configuration`
- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > refuses an expired certificate`
- `packages/core/src/modules/eet/eet-actions.test.ts > storeOwnEetCertificate > goes live from the sandbox when the merchant's own certificate replaces a trial's`
- `packages/core/src/modules/eet/eet-actions.test.ts > storeOwnEetCertificate > stays in the sandbox in a build without production`
- `packages/core/src/modules/eet/eet-actions.test.ts > storeOwnEetCertificate > replaces a certificate in production without going anywhere`

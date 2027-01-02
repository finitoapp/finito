# 0034 The EET page tests the connection, and which payments are reported moves to Advanced

Status: accepted
Date: 2027-01-02

## Context

The EET page (eet/0025) had grown into six blocks of equal weight. The status
stood apart from the switch it describes, the connection test was a screen
away under Advanced with a result only a developer reads (the raw request and
response), while which payments are reported, chosen once if ever, took the
most room on the page. Before setup the page showed no status at all
(eet/0028), and the same environment was called "Production", "Test" and
"Sandbox" on different screens. The owner asked on 2027-01-02 for the page to
be as clear as it can be, with the connection test on it and the policy under
Advanced.

## Decision

Everything eet/0033 decided holds, and what it kept of eet/0028 and eet/0030.
Finito's Settings → EET stays one page, the setup and the overview at once,
drawn from what is stored (eet/0025), in this order:

- **One card**: the status block at its head, the switch, the connection
  test, and, while EET does not get every payment by itself, a row that says
  so and which ones: the EET policy is "never" or asks, or they get no
  document (eet/0021). Documents that ask are no reason for it: staff decide
  on the sale's document, and EET follows (eet/0021). It opens the policies
  that do it, Advanced or the receipts.
- **What the portal MOJE daně gives**: the certificate's row, which opens its
  screen, and the establishment number edited in its row. One link, beside
  the heading, opens the help.
- **Whose the tips are**, what the choice reports always under it, what the
  law says under its (i).
- **Every sale for EET** and **Advanced**.

The row about the policies, the tips and the two links show only once the
number and a certificate are stored (eet/0031), and the connection test only
while the certificate has not expired either. Before that the status
says that EET is not set up and what is missing. An expired certificate shows
as one also while reporting is off.

Reporting on with every payment left out reports nothing, so the status says
that, as it does with documents off (eet/0030), never that EET works.

The switch cannot turn reporting on while `findEetConfigurationGaps` names a
gap: it still takes the press, shows itself on for a moment, flips back and a
toast names what is missing; `enableEet` refuses in that case too. A test
certificate is no gap.

**The connection test** sends a verification message to where the sales go.
Its result is in the status block, with what to do about it, so the block
never says that EET works above a test that failed.

- A verification is a verdict only on what it checked: the same DIČ,
  establishment number, certificate and environment as are stored now. Any
  other shows nowhere, neither as a failure nor as a pass, so a changed
  number reads as not yet verified.
- A failed verification of the stored settings shows whether reporting is on
  or off, and stays when the merchant leaves the page and returns, until EET
  answers a later one.
- The status says that EET works only once EET accepted a verification of the
  stored settings; with reporting on and none yet, it says that all is ready.
- The messages the app sends by itself (eet/0028) also go where the sales go,
  and one goes out when the status's button goes live.
- No answer is no verdict on the settings (eet/0028), so it shows only for a
  test the merchant ran on that visit, never for the messages the app sends
  by itself. It says that payments go on and the sales are sent by
  themselves only while reporting is on; while it is off, sales made
  meanwhile are never sent, and it only says to try again.
- Sales that wait, an expired certificate, documents being off and every
  payment left out stay more urgent.
- The row says when the stored settings were last verified, or tried when
  that failed, and after a test how it ended, with a link to that message in
  the log.

**Advanced** holds, in this order: the EET policy (settings/0013); where
sales go, called live and trial everywhere in both apps, with the official
test certificate and the test sale under it in the trial, its result one line
with a link to the log; the day live reporting starts, only while it is still
ahead (eet/0018); and the log (eet/0017).

Going live from the sandbox is, as in eet/0025, saving the merchant's own
certificate on the certificate screen: saved while the sales go to the
sandbox, it also selects production in a build that reports there
(`storeOwnEetCertificate`), and the page it returns to opens the establishment
number for the merchant to check once (`?check=unit`), as a trial stored the
sandbox's `11` when none was set. With the merchant's own certificate in the
sandbox, the status's button selects production at once. A trial is never
offered over the merchant's own valid certificate.

## Alternatives considered

Moving the switch to Advanced with the policy: it is what the page is about,
and a merchant setting EET up would finish on another screen.

Taking the log's latest verification for the test's result, whatever it
checked: a number corrected while reporting is off then turned a failed test
green though EET never saw the number.

Showing the test's result only under its button: a passed status above a
failed test reads as a contradiction.

Keeping a failed test's raw messages on the page: the log has them, formatted.

Keeping the start day always under Advanced: EET 2.0 opened on 2027-01-01, and
a day in the past changes nothing.

## Consequences

The policy is a screen further, so the page names what it leaves out. The log
keeps the certificate each message was signed with
(`eetAttempt.certificateId`); a row older than that goes by the DIČ. A row
dated after the device's clock, from before it was put right, is left out
until the clock reaches it; then a failure it holds can show again, and the
next test clears it. The result of a test that got no answer is gone once the
merchant leaves the page; the log keeps it. Payky's web settings keep their
own screen and take over only the names of the two environments.

## Enforced by

- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > names every missing piece of configuration`
- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > refuses an expired certificate`
- `packages/core/src/modules/eet/eet-actions.test.ts > storeOwnEetCertificate > goes live from the sandbox when the merchant's own certificate replaces a trial's`
- `packages/core/src/modules/eet/eet-actions.test.ts > storeOwnEetCertificate > stays in the sandbox in a build without production`
- `packages/core/src/modules/eet/eet-actions.test.ts > storeOwnEetCertificate > replaces a certificate in production without going anywhere`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > shows a verification's failure and a test without an answer, also while reporting is off`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > says nothing is reported while the policies leave every payment out`
- `packages/core/src/modules/eet/eet-utils.test.ts > methodGroupsLeftOutOfEet > names each group EET does not get by itself and why`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > returns the verdict the log row holds, with the settings it checked`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > keeps the sales that wait over a connection test without an answer`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > says nothing is reported while documents are off, never that all is ready`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > shows the most urgent state alone`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > says all is ready in a calm state, and nothing before setup`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > counts the sales still waiting for EET, also while reporting is off`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > turns warning $code into the $fix fix`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > offers the certificate first, then the number, then the clock`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > takes a verification that got no answer for no verdict`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > isCurrentEetVerification > forgets one of a DIČ, number, certificate or environment no longer stored`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > does not take a refusal before production opened for a failure`
- `packages/core/src/modules/eet/eet-attempt-queries.test.ts > EET log queries > read the latest verification message that ended, past the sales sent after it`
- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > turns reporting on without asking EET`
- `packages/core/src/modules/eet/eet-queries.test.ts > eetReportsPageQuery (eet/0033) > lists sales and reversals of every state together, newest first, up to its limit`
- `packages/core/src/modules/eet/eet-queries.test.ts > eetReportsPageQuery (eet/0033) > sorts nothing: each half walks its own index and the limit stops both`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > lists every state newest first, a confirmed one by its confirmation whatever its last refusal`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > filters what still waits, the overdue and the rejected ones, leaving out what EET never takes`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > opens on the filter the address asks for, on everything otherwise`
- `apps/native-app/src/core/master-pane.test.ts > the sales for EET (eet/0033) > draws them over the whole window, and beside a sale's fixed panel once one is open`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > names the last attempt, one that never ended among them`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > says when the last request is not in the log`

The page's order and what shows before the setup are screens with no unit
test; the Maestro flows `turns-on-after-certificate` and
`connection-test-and-test-sale` in `apps/native-app/e2e/flows/eet/` walk them.

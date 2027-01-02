# 0032 Finito's landing installs the app by the visitor's device

Status: accepted
Date: 2027-01-02

## Context

landing/0016 gave the page one main way in by platform, but away from
Android it was "Start", which opens the web app in a browser's tab. Nothing
said that the app installs on an iPhone or a computer, and the download
section showed the web app, two stores and an APK as four equal buttons with
no word on which is for whom.

Apple lets no page install a web app: the visitor adds it by hand from the
browser's Share, whose place differs by browser and by iOS version (iOS 26's
Safari hides it under "⋯"). The icon added belongs to the page shown, so the
steps have to be taken on the app's origin, not on the landing's. An app
added to an iPhone's home screen or a Mac's Dock also has storage of its own:
an account set up in the tab before is not in it.

## Decision

Finito's landing leads to installing, in the order the merchant should try:
on Android Google Play, then Zapstore, then the APK; on an iPhone, an iPad
and a computer the web app, installed; running it in the browser without
installing comes last everywhere.

- **The main way in** follows the device, in the header ("Install") and in the
  hero: Android opens Google Play, an iPhone or iPad the app's install guide,
  a computer the download section. On a computer the hero also links to
  trying the app in the browser and shows a QR code for the phone.
- **The download section** asks what the merchant will sell on and switches
  between Android, iPhone and iPad, and computer, the visitor's own device
  open first. Each panel has one filled button; Zapstore and the APK stand
  under "No Google Play?" with a line on when to use them. A visitor on
  another device gets a QR code. Under the panels is the browser, last. The
  help center's installation guide shows the same switch.
- **One address** (`finito.fit/app`, `/sk/app`, `/en/app`) stands behind every
  QR code and can be printed: it redirects to Google Play on Android, to the
  guide on an iPhone and to the download section elsewhere. The redirects are
  temporary, so a printed code can change where it leads.
- **The install guide** is the web app's `/install`, in the landing's language
  (landing/0003), before onboarding. It shows the steps of the browser it runs
  in, points at the button to tap first where that button has one place, and
  warns that the account is to be set up in the installed app. In another
  app's built-in browser, which cannot install, it opens Safari and offers the
  link to copy. In Chrome and Edge on a computer it asks for the browser's own
  install dialog. Android is sent to Google Play, a browser that cannot
  install is told which can, and an installed app goes home.

Payky's landing shares the app's origin and has no guide, so it stays as it
was: the recommended store on Android and the app elsewhere, with "More
options" leading to every way in as buttons, the main one first and the only
one filled in. It links the app's manifest, so the browser installs the app
from its own menu, and an app installed so starts in the page's language.

The page is still prerendered as a computer sees it, and a phone's page
switches right after hydrating, so the two renders agree (landing/0002).
Every panel is in the prerendered page. The structured data names the
recommended store as the app's `installUrl`.

## Alternatives considered

Three cards side by side instead of the switch: rejected, on a phone the two
that do not concern the visitor push theirs out of sight.

One button with the rest behind "Show all", as Linky's landing has it:
rejected, it does not say that the app installs on an iPhone at all.

The steps on the landing alone: rejected, an icon added there opens the
landing. The section still lists them for whoever reads it on a computer.

An install banner over the app, as Linky's web app shows after a few seconds:
rejected for now, by then the merchant may have set an account up in the tab,
which is the very thing to avoid.

A page per platform: rejected, as in landing/0016.

## Consequences

The steps follow other companies' browsers and need a look when a new iOS
comes out. The switch tells an iPad from a Mac by its touch screen only. The
redirects cannot: an iPad asking for desktop pages lands on the download
section, whose switch then opens on iPad. `x-safari-https`, which opens
Safari from another app, is undocumented, which is why the link to copy
stands beside it. The edge landing's QR codes and redirects lead to edge, so
the guide can be tried before production; Android goes to Google Play from
there too, as edge has no listing of its own. A pull request's preview shows
the code of `edge.finito.fit`, which phones reach without signing in to Vercel.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > offers Google Play first, then Zapstore, the APK, installing the web app and running it in the browser last`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads a computer from every page's header to the download section`
- `apps/landing/src/features/landing/install-device.test.ts > installDeviceOf > reads %s from %s`
- `apps/landing/src/deployment.test.ts > landing deployment > leads the one address of the QR codes on %s to each device's own way to install`
- `apps/landing/src/deployment.test.ts > landing deployment > puts the landing beside the app at %s on %s in its QR codes`
- `apps/native-app/src/core/install-guide.test.ts > installWayOf > installs by %s from %s`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > offers every way in before the FAQ, opening the web app first`
- `apps/web-app/e2e/landing-redirect.spec.ts > the download section offers every way in, the web app first`
- `apps/web-app/e2e/landing-redirect.spec.ts > on Android the main way in is the store`
- `packages/web-shared/src/landing-redirect.test.ts > install language > keeps the language the app was installed in until onboarding opens`
- `apps/web-app/e2e/landing-redirect.spec.ts > an app installed from the landing page starts in the page's language`
- `apps/web-app/e2e/landing-redirect.spec.ts > an installed app that starts on the landing page goes to onboarding in its language`

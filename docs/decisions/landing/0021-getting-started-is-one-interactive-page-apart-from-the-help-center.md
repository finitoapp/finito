# 0021 Getting started is one interactive page apart from the help center

Status: accepted
Date: 2026-12-10

## Context

landing/0020 kept getting started as a series of five help guides, each a
page of text that says which step it is and leads on to the next. A merchant
who has just found Finito wants to be selling in a few minutes, not to read
five articles. The guides' steps are screens the app already shows, and the
documentation screenshots of those screens exist in three languages. Two of
the five guides, the first start and the first payment, only walk through
those screens; installing, backing up the account and the support chat are
also looked up later on their own.

## Decision

Getting started is one landing document of its own, "Začínáme" (Začíname,
Get started), at `finito.fit/zaciname`, `/sk/zaciname` and `/en/zaciname`,
prerendered per language, Finito's only. It has four sections, each with an
anchor, a time estimate and a "done" toggle, under a sticky bar that shows
them and how many are done:

- installing (`#instalace`): a switch between Android, iPhone and a
  computer, the steps for the chosen device and its one action;
- setting up the business (`#podnik`): the five onboarding screens as a step
  player, each step showing the documentation screenshot of its screen in a
  phone with the place to tap marked;
- the first payment (`#platba`): a phone the visitor taps through, the
  app's keypad, payment and paid screens over its screenshots, asking for
  the amount the documentation shows; it takes nothing and calls nothing;
- backing up the account (`#zaloha`).

The page quotes the app's labels from the app's translations, as a guide
does, and does not mention the AI assistant. The sections done are kept per
device in the browser only, so the prerendered page shows none done and
hydrates identically. The first start and the first payment guides are
folded into the page: their old addresses redirect permanently to its
sections, and guides link the page's sections instead (`zaciname#podnik`).

The help center stays as landing/0020 has it otherwise: an index and one
landing document per guide under a Czech slug the same in every language,
each prerendered per language, typed content quoting the app's labels,
linking only to guides that exist, to the page's sections and to addresses,
with its date of last update, breadcrumb and Article structured data and its
place in the sitemap. Its categories are the account and the app
(installing, backing up the account, the support chat in the app), selling,
payments (card payments a guide of their own, landing/0020), devices and
staff, reports, EET and documents, and advanced. There is no series: the
index has the search, the common tasks, a band leading to getting started,
the categories as topics and the way to a person, and every guide's tree
starts with a link to getting started above the categories. The EET pages
are not listed in the help center.

Getting started is linked from every page's menu, and the home page's
install block links it instead of the installation guide. The help center
stays in the menu and the footer. Payky's landing has neither (landing/0013).

## Alternatives considered

Keeping the series and shortening its guides: rejected, five pages are still
five pages, and a text cannot show where to tap.

Getting started as the help center's index: rejected, the index answers a
merchant who already sells; a newcomer and a returning merchant want
different first screens.

A video: rejected, it is one more asset per language to keep in step with
the app, it cannot be searched, and the screenshots already are.

A live demo account in the page: rejected, the app is not on the landing
(landing/0012), and a keypad over screenshots shows the same three screens.

## Consequences

The page's screenshots are documentation shots (`ShotName`), regenerated
with `bun run docs:screenshots:native`; the marked places to tap are
positions on them, kept by hand per language, and move when a screen's
layout does. The payment demo asks for the amount the screenshots show, so
changing the demo's amount means regenerating them.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > serves getting started at finito.fit/zaciname, the help center leading to it`
- `apps/landing/src/deployment.test.ts > landing deployment > serves getting started at Finito's addresses only, where its guides were too`
- `packages/web-shared/src/landing-redirect.test.ts > isLandingStartPath > reads %s on Finito's landing as getting started: %s, in %s`
- `packages/web-shared/src/landing-redirect.test.ts > isLandingStartPath > finds no getting started on Payky's landing`
- `apps/landing/src/features/start/start-content.test.ts > getting started content > keep the AI assistant out of getting started`
- `apps/landing/src/features/start/start-content.test.ts > getting started content > walk through the same steps and screens in every language`
- `apps/landing/src/features/start/start-demo.test.ts > payment demo > takes the demo's amount to the payment and on to paid`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads to its help center and getting started from every page's menu, the help center from the footer too, marked on a guide`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads to card payments through its own guide, the terminal documentation behind it`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > serves its help center at finito.fit/napoveda, a page per guide`
- `apps/landing/src/features/help/help-search.test.ts > help search > finds a guide by an inflected word without its accents`
- `apps/landing/src/features/help/help-search.test.ts > help search > finds a section and a question with their guide's address`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps the help center to Finito's landing`
- `apps/landing/src/deployment.test.ts > landing deployment > serves the help center at Finito's addresses only`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > give every guide the same sections in every language`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > link only to guides that exist and to addresses`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > show only screens the native app's documentation captures`
- `packages/web-shared/src/landing-redirect.test.ts > landingHelpSlugFromPath > finds no help center on Payky's landing`

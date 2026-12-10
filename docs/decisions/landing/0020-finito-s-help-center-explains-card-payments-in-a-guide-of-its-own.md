# 0020 Finito's help center explains card payments in a guide of its own

Status: superseded by landing/0021
Date: 2026-12-10

## Context

A merchant who searches how to install Finito, set it up or take a first
payment should land on a page that answers exactly that, and search engines
rank one page per question. The landing already prerenders one document per
topic and language (landing/0002) and documents the card terminal as a
Finito-only document (landing/0015). The app's screens, their labels and the
documentation screenshots already exist in three languages.

landing/0018 opened the help center and linked the card terminal
documentation (landing/0015) from its payments category. That document is
what Comgate certifies the app by: every operation on a NEXGO terminal, step
by step. A merchant asking how to take cards first needs to know what it
takes — a contract with Comgate, in which the merchant names the app's team
as the party providing the integration, a terminal or an Android phone, and
the price — which that document does not say. Cash, receipt printers and
the documents customers get had no guide either, nor had selling by
the final amount on the keypad.

## Decision

Finito's landing has a help center, "Nápověda" (Pomoc, Help), at
`finito.fit/napoveda`, `/sk/napoveda` and `/en/napoveda`: an index and one
landing document per guide under a Czech slug the same in every language
(`/napoveda/instalace`, `/en/napoveda/instalace`), each prerendered per
language. Its guides fall into categories: getting started (installing the
app, the first start, the first payment, backing up the account, the support
chat in the app), selling (selling by the final amount on the keypad; selling on bills; tables, areas and the floor plan; items,
categories and VAT), payments (checking transfers with Fio and with MONETA;
cash; card payments; bitcoin payments and withdrawals; tips; refunds and
cancelling a payment), devices and staff (several devices, the owner's PIN
and permissions; the receipt printer), reports (statistics and the end of
the day; payment numbering), EET and documents (setting EET up; the
documents customers get) and advanced (several businesses and the demo account; the AI assistant).
Getting started does not mention the AI assistant. Card payments are a
guide of their own: what taking cards needs (the contract with Comgate,
naming the app's team as the integration's provider; the device; the price),
what the app does, and a link on to the card terminal documentation
(landing/0015), which stays at its address for certification and in the
footer; the help center's index no longer lists that document itself.

Getting started is a series read in order: each of its guides says which
step it is ("Krok 2/5") and ends on the next step, and every guide's tree
lists the series as numbered steps above the other categories, the open
guide's category unfolded. The index opens with a search through the guides,
their sections and their questions, run in the browser over the guides the
page already carries, and the common tasks as links to their guides; then
the series, the other categories as topics, and the way to a person. The EET pages, the certificate handoff (eet/0016) and the EET 2.0
page, are not listed in the help center.

A guide is typed content in the landing's source, not Markdown: sections with
the same ids in every language, steps with the documentation screenshot of
the screen they describe, notes and questions. It quotes the app's labels
from the app's own translations, so a renamed button renames it in the
guide; it links only to guides that exist and to addresses. Each guide page
carries its date of last update, breadcrumb and Article structured data,
and the sitemap lists it with that date. The help center is linked from
every page's menu and footer, and the home page's install block links the
installation guide.

Payky's landing has no help center, and no guide names Payky (landing/0013).

## Alternatives considered

Markdown files rendered at build time: rejected, a parser and front matter
for four pages, and labels copied by hand drift from the app.

One page with all guides: rejected, it answers no single search.

A separate documentation site: rejected, a second deployment for a handful
of pages the landing already knows how to prerender.

Keeping the terminal documentation as the payments category's card entry:
rejected, it answers a certifier's questions, not a merchant's first one.

Rewriting the terminal documentation into a general guide: rejected,
Comgate certifies by it and its address is in the e-mail with the APK.

## Consequences

Each new guide is a new slug in `helpSlugs` and three Vercel rewrites, which
the deployment test checks. A guide's screenshot is a documentation shot
(`ShotName`), regenerated with `bun run docs:screenshots:native`.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads to card payments through its own guide, the terminal documentation behind it`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > serves its help center at finito.fit/napoveda, a page per guide`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > reads getting started as a series, each guide leading on to its next step`
- `apps/landing/src/features/help/help-search.test.ts > help search > finds a guide by an inflected word without its accents`
- `apps/landing/src/features/help/help-search.test.ts > help search > finds a section and a question with their guide's address`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads to its help center from every page's menu and footer, marked on a guide`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps the help center to Finito's landing`
- `apps/landing/src/deployment.test.ts > landing deployment > serves the help center at Finito's addresses only`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > give every guide the same sections in every language`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > link only to guides that exist and to addresses`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > keep the AI assistant out of getting started`
- `apps/landing/src/features/help/help-guides.test.ts > help guides > show only screens the native app's documentation captures`
- `packages/web-shared/src/landing-redirect.test.ts > landingHelpSlugFromPath > finds no help center on Payky's landing`

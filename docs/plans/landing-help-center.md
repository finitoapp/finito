# Nápověda: a help center on finito.fit, phase 1

## Status

Planned 2026-12-09; phase 1 built the same day (landing/0018). Two
departures from the plan below: Vercel gets an explicit rewrite per guide
and language rather than a `:slug` pattern, which only a deployment could
verify, and the guide screenshots are documentation shots (`ShotName`,
`bun run docs:screenshots:native`) rather than a help-shots module of their
own. The design canvas (knowledge base layout,
guide template, Fio and MONETA guides) is the artifact
`https://claude.ai/artifact/PwUzWg1nZi6aGVqimZdWwX`; this plan cuts it down
to what phase 1 ships. Phase 2 (2026-12-09) added four guides in three new
categories — selling on bills, Fio, MONETA and setting up EET — so the index
now groups guides by category, each also linking the landing's own documents
on its subject (`/terminal`; the user later took `/eet` and `/eet-2-0` out). Phase 3 (2026-12-09) added
items, categories and VAT; refunds and cancelling a payment; and several
devices, the PIN and permissions, the last in a new "devices and staff"
category. Card payments through Qerko stay out of the help center for now.
Phase 4 (2026-12-09) added tables, areas and the floor plan; tips; bitcoin
payments and withdrawals; several businesses and the demo account; help in
the app; and, in a new "reports" category, statistics and the end of the day
and payment numbering. Features still behind an experimental switch
(reservations, offers, opening hours, the website, the receipt printer) stay
out until they leave it. Phase 5 (2026-12-09) took the canvas's variant D
and its "index with search" layout: getting started became a numbered series
(step in the breadcrumb, a progress bar, a "next step" card in place of the
previous/next links), several businesses moved to a new "advanced"
category, and the index opened with a search (`help-search.ts`, a prefix
match over the guides, their sections and questions, no dependency), the
common tasks, the series as cards, the other categories as topics folded on
a phone, and a contact band pointing to help in the app. The AI assistant then left getting started for a guide of its own
(`ai-asistent`) among the advanced topics, at the user's request.

## Goal

finito.fit grows a knowledge base of how-to guides, one address per topic, so
each topic can rank on its own (Fio and MONETA get a page each later). The
section is called **Nápověda**. Phase 1 proves the machinery with four short
"getting started" guides whose facts all sit in the app's own copy, and adds
nothing a fifth guide does not need.

Out of phase 1, each added when its trigger arrives:

- Search: when the index no longer fits on one screen (~15 guides).
- Category pages and the left tree: when a second category fills.
- Localized slugs for Slovak and English: when their search traffic matters.
- "Was this helpful?" feedback: needs a backend; the contact link covers it.
- Moving `/terminal` and `/eet` under `/napoveda`: they stay where the app and
  Comgate link them; the index links `/terminal` as a card-payments guide.

## Addresses and labels

Finito's landing only, like the terminal documentation (landing/0015): the
guides name Google Play's `fit.finito.app`, which Payky has no listing in.

| | Czech | Slovak | English |
|---|---|---|---|
| Index | `/napoveda` | `/sk/napoveda` | `/en/napoveda` |
| Guide | `/napoveda/<slug>` | `/sk/napoveda/<slug>` | `/en/napoveda/<slug>` |
| Label | Nápověda | Pomoc | Help |

Every guide exists in all three languages under the same Czech slug, as
`/en/jak-to-funguje` does today. That keeps the landing's invariant (every
document in every language, which the deployment test and hreflang already
assume) and costs only the translation.

## Building it

### Content: one typed file per guide

`apps/landing/src/features/help/articles/<slug>.ts` exports the guide in all
three languages, `satisfies Record<Language, HelpArticle>`, so a missing
translation fails `tsc`. No Markdown or MDX: it would need a dependency and a
parser, and a typed object lets a guide quote the app's labels from the app's
own copy (`csOnboarding["onboarding.welcome.new"]`), as the terminal page's
`pickTerminalAppLabels` does, so a renamed button renames the guide.

```ts
interface HelpArticle {
  readonly title: string // H1 and <title>
  readonly description: string // perex and meta description
  readonly updated: string // yyyy-MM-dd: Article dateModified, sitemap lastmod
  readonly sections: ReadonlyArray<{
    readonly id: string // anchor and contents entry
    readonly title: string
    readonly blocks: ReadonlyArray<HelpBlock>
  }>
  readonly related: ReadonlyArray<HelpSlug>
}

type HelpBlock =
  | { readonly kind: "paragraph"; readonly text: string }
  | { readonly kind: "list"; readonly items: ReadonlyArray<string> }
  | {
      readonly kind: "steps"
      readonly items: ReadonlyArray<{
        readonly text: string
        readonly shot?: HelpShotName
      }>
    }
  | { readonly kind: "note"; readonly tone: "tip" | "warning"; readonly text: string }
  | {
      readonly kind: "faq"
      readonly items: ReadonlyArray<{ readonly question: string; readonly answer: string }>
    }
  | { readonly kind: "getApp" } // the home page's download buttons, live
```

Text takes `{appName}` placeholders, filled as the rest of the landing's copy
is, and two inline marks: `**label**` for an app label and `[text](slug or
URL)` for a link, rendered by a small parser beside the privacy page's
`LinkedText`.

`features/help/help-articles.ts` is the registry: the ordered list of slugs
(the index's order and prev/next) and the import of each guide.
ponytail: every guide is in the client bundle; load them per page through a
non-eager `import.meta.glob` once the bundle grows noticeably.

### Pages

- `help-index-page.tsx`: H1 "Nápověda", one sentence, the guides as a list
  (title and description), the link to `/terminal`, and "Nenašli jste
  odpověď?" leading to the home page's contact form (landing/0010).
- `help-article-page.tsx`: breadcrumb (Domů › Nápověda › guide), H1, perex,
  the sections, related guides, prev/next, the contact line. From `lg` a
  sticky contents column on the right (article 720 px, contents 220 px); on
  a phone the contents fold into a native `<details>`, no script.

Both render inside `LandingShell`, prerendered and hydrated like every other
document (landing/0002).

### Wiring

- `createLandingSitePaths(..., { help: true })` adds the index's three
  addresses to Finito's `LandingSitePaths`; a guide's address is the index's
  plus `/<slug>`.
- `landing-server.tsx`: the help index joins `allLandingDocuments`; the
  prerender loop also writes `landing-help-<slug>-<language>.html` per guide;
  `documentMeta` and `structuredData` read the guide's title, description
  and date; the sitemap lists the index and every guide with `lastmod`.
- Structured data: `BreadcrumbList` and `Article` (headline, inLanguage,
  dateModified, publisher). No `HowTo` or `FAQPage`: Google stopped showing
  both for sites like this in 2023, so they would only add weight.
- `landing-main.tsx`: one more branch for the help paths, the guide picked
  by the slug after the index's address.
- `apps/landing/vercel.json`: six rewrites, an index and a pattern per
  language (`/napoveda/:slug` to `/landing-help-:slug-cs.html`), so a new
  guide needs no routing change. Verify the pattern on the edge deployment
  first; if Vercel does not substitute inside a file name, fall back to
  three explicit rewrites per guide, which the deployment test already
  checks.
- The header's menu gains "Nápověda" before "Kontakt", on Finito's landing
  only. The home page's download section and footer link
  `/napoveda/instalace`; no other home page change.

### Screenshots

A guide step shows the native app's screen as the docs screenshots draw it.
`packages/doc-mockups/src/help-shots.ts` names them (as `terminal-shots.ts`
does), the native screenshot scenarios capture the missing ones into
`apps/native-app/docs/help/<language>/`, and `landing-help-shots.ts` globs
them like `landing-terminal-shots.ts`: a shot not generated yet leaves its
step without a picture and fails its test. The existing `home`, `payment`
and `paid` shots are reused. New: `welcome`, `business-setup`, `selling`,
`starter-pack`, `open-account`, `recovery-backup`. Bank, store and browser
screens are never drawn: the install guide uses the live buttons instead.

### Decision record and tests

`docs/decisions/landing/0018-finito-s-help-center-is-a-set-of-landing-documents.md`:
Finito-only, one address per guide in three languages under Czech slugs,
typed content quoting the app's copy, Article and BreadcrumbList only,
help screenshots joining the generated images the landing may import.
Enforced by:

- `deployment.test.ts`: every guide's three addresses reach its file; none
  under Payky's `/landing`.
- `landing-server.test.tsx`: a guide renders its H1, breadcrumb and Article
  data with its date; the index lists every guide; the menu has Nápověda on
  Finito's landing only; the sitemap lists every guide.
- `help-articles.test.ts`: related slugs exist, section ids are unique within
  a guide, every `shot` is a known shot name.
- `landing-help-shots.test.ts`: every shot a guide names exists in every
  language.

`AGENTS.md`'s landing paragraph gains one sentence pointing at the registry.

## The first guides

Category "Začínáme", in this order. Every fact below is in the app's copy on
`main` today; labels in bold are quoted from it.

### 1. Instalace — `/napoveda/instalace`

"Instalace {appName} na telefon, tablet a počítač". Searches: "finito
aplikace stáhnout", "finito iphone".

- V kostce: on Android the app from Google Play; on iPhone, iPad and a
  computer the web app in the browser; card payments on a terminal only in
  the Android app.
- Android: the `getApp` buttons. Google Play updates on its own, Zapstore
  too; the APK from the GitHub release does not, and Android asks to allow
  installing from the browser.
- iPhone and iPad: open the web app in Safari, Share, "Přidat na plochu".
- Computer: Chrome or Edge offers to install from the address bar, or keep
  it in a tab.
- FAQ: updating; one account on several devices (→ guide 4); already using
  Payky on this phone (**Z aplikace {sourceApp} v tomto telefonu**, no typing).
- Shots: none.

### 2. První spuštění — `/napoveda/prvni-spusteni`

"První spuštění: založení podniku". Searches: "finito nastavení",
"finito první spuštění".

- **{appName} vás vítá**: **Nový podnik**, or **Už mám účet** (→ guide 4).
- **Nastavení podniku**: **Název podniku**, which the customer sees as the
  payee; **Bankovní účet (volitelné)**, an account number or IBAN for QR
  payments. "Vše můžete kdykoliv změnit v nastavení."
- **Jak prodáváte?**: **Částka** (you type what the customer pays) or
  **Účty** (you add items to a bill), and **Spropitné**.
- **Začněte s nabídkou**: prices for the products you sell, products without
  a price are skipped, or **Začít bez položek**.
- **Začít používat {appName}**, then: first payment (→ 3), back up the
  account (→ 4).
- FAQ: no e-mail or registration; no bank account means no QR bank payment
  yet.
- Shots: `welcome`, `business-setup`, `selling`, `starter-pack`.

### 3. První platba — `/napoveda/prvni-platba`

"První platba QR kódem". Searches: "platba qr kódem v obchodě", "qr platba
pro živnostníky".

- The amount on the keypad, Charge, the QR code, the customer scans it in
  their bank's app.
- How the payment is confirmed: on its own with Fio or MONETA connected
  (links to those guides once they exist), otherwise by hand.
- Shots: `home`, `payment`, `paid`.
- Before writing: walk the flow in the app and copy each label; this is the
  one guide whose steps the onboarding copy does not already spell out.

### 4. Záloha účtu — `/napoveda/zaloha-uctu`

"Záloha účtu a přechod na nový telefon". Searches: "finito obnovovací
fráze", "finito nový telefon".

- Why: the account is its 20 words; **Pokud tuto frázi ztratíte, tento účet
  a jeho data už nikdy nepůjde obnovit – ani nám se to nepodaří.**
- Where: Nastavení › Zabezpečení › **Obnova účtu** (check the path), copy or
  **Uložit do hesel**.
- On a new device, **Otevřít existující účet**, three ways:
  - **Z aplikace {sourceApp} v tomto telefonu**: approve, nothing to type.
  - **Z jiného zařízení**: on the old one Nastavení › Zařízení › **Přidat
    zařízení**, scan the QR code (valid two minutes, one device), type the
    six-digit code; the new device starts without permissions.
  - **Obnovovací fráze**: the 20 words; a seed from another wallet (12 or
    24 words) does not work.
- Troubleshooting, headings quoted from the app: **Platnost kódu
  vypršela.**, **Kód nesouhlasí.**, **Data účtu nenalezena**, **Tohle vypadá
  jako seed z jiné peněženky.**
- Warning: never share the phrase or the code; the support never asks.
- Shots: `recovery-backup`, `open-account`.

## Before writing guide 4

The Czech app copy calls the same thing two names: **Recovery phrase** in
Settings (`settings.security.mnemonic.label`, `accountChoice.new.description`,
the account removal warning) and **Obnovovací fráze** in onboarding and
`openAccount.phrase.title`. A guide quoting both confuses its reader. Settle
the Czech (and Slovak) copy on "obnovovací fráze" in a separate small change
first.

## Order of work

1. The infrastructure and guide 1, which needs no screenshots: proves the
   addresses, prerender, sitemap and the Vercel pattern on edge.
2. The recovery phrase wording, the new shots, guides 2 and 4.
3. Guide 3, after walking the payment flow.
4. Submit the sitemap in Search Console.

## Open questions, with the default taken

- Languages: all three under Czech slugs. Alternative: Czech only first,
  which needs per-language availability in the registry, hreflang and the
  menu; more code for less translation.
- Slovak and English labels: "Pomoc" and "Help".
- Payky's landing: no help center.

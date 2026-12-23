# 0024 An unknown address answers with a receipt of the ways on

Status: accepted
Date: 2026-12-23

## Context

An unknown address got Vercel's bare `NOT_FOUND`, in English, with no way
back to the site (landing/0022). Addresses do change: guides are renamed,
links are mistyped.

## Decision

Every unknown address answers with status 404 and a page of the landing's
own: the header and footer, a way to the home page and, on Finito, to the
help center's search, and a printed receipt that names the address asked for
and lists the header menu's documents with their addresses.

- **One file, three languages.** The host serves one `404.html` for every
  miss, so the file holds the page in all the languages. A script before the
  first paint takes the language from the address, as landing/0004 has it:
  `/en/...` English, `/sk/...` Slovak, anything else Czech, which is also
  what shows without a script. The title is "404" and the app's name in
  all of them.
- **Next's `global-not-found`.** The landing has a root layout per language
  and none for an address that matches no route, which only this
  experimental flag covers. It renders at build time, so a release cannot
  change it under a visitor.
- **Not indexed.** Next marks the page `noindex`; it is no document, has no
  canonical address and is not in the sitemap.

## Alternatives considered

A page per language behind rewrites in `vercel.json`: rejected, a rewrite
answers 200, and search engines would index the misses.

Redirecting to the home page: rejected, it hides from the visitor that the
link was wrong, and search engines read it as a soft 404.

A floor plan with table 404 missing, or a search over the guides in the
page: passed over for the receipt.

## Consequences

The page carries its text three times, about 12 kB of HTML gzipped. It loads
JetBrains Mono, which no other page does. A Next upgrade has to
keep `experimental.globalNotFound` working, or the export's `404.html` falls
back to Next's English default.

## Enforced by

- `apps/landing/src/landing-server.test.tsx > the 404 page > is exported and kept by the build`
- `apps/landing/src/landing-server.test.tsx > the 404 page > holds every language, each with its own links`
- `apps/landing/src/landing-server.test.tsx > the 404 page > shows %s in %s before the first paint`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads from its 404 page to the help center and getting started`

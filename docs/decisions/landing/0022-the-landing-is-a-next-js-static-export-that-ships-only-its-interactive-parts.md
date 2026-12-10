# 0022 The landing is a Next.js static export that ships only its interactive parts

Status: accepted
Date: 2026-12-10

## Context

The landing was prerendered by Vite and a short script of our own
(landing/0002, landing/0011): React rendered every document to HTML at build
time, and the browser hydrated the whole page from one client bundle. That
bundle held every document's components, every language's copy and, since
the help center and getting started (landing/0018, landing/0021), every
guide. Measured on Finito's build, each page loaded 615 kB of gzipped
JavaScript before it answered a tap, 65 % of it content the page had already
shown as HTML, and it grew with every guide. Moving from one document to
another was a document load that ran that bundle again.

## Decision

`apps/landing` is a Next.js App Router app built as a static export
(`output: "export"`, written to `out/`). Every document is still one HTML
file per address and language, written at build time; there is no server.

- **Server components.** Pages render at build time only. The copy
  (`landingT`), the guides and the site's addresses never reach the
  browser.
- **Islands.** The interactive parts are client components: the header's
  menus and theme switch, the reveal effects, the FAQ, the ways in, the
  contact form, the help center's search, topics and contents, the getting
  started demo and the certificate tool. Each gets the strings, addresses
  and image URLs it shows as props; none imports copy, guides or the site
  module. What only an action needs loads with it: the certificate tool
  after hydration on its page alone, the contact form's sender on the first
  send, the codec that remembers the chosen language when the language menu
  opens.
- **Search.** The help center's index gets the search index of its own
  language (the guides' titles, sections and questions) as a prop, and
  searches it in the browser.
- **Navigation.** A link between landing documents is a plain `<a>`, and
  a move is a document load, as it always was: of a page whose HTML is
  small and whose scripts are mostly cached already. Nothing imports
  `next/link`. A Chromium browser prerenders the next document on intent:
  the root layout (`LandingRootLayout`) carries one speculation rule that
  prerenders a linked landing address with `moderate` eagerness, once a
  mouse has rested on the link for 200 ms or a press starts on it (on a
  phone, Chrome's own heuristics), and the click then shows the page
  Chrome has prepared. Only the landing's own addresses: on payky.me the
  app shares the origin, so Payky's rule matches `/landing` and
  `/landing/*` alone; finito.fit is all landing, its app on app.finito.fit.
  Never a link that opens another tab or downloads, a `nofollow` or
  `external` one, one that only moves within the page, or the menu's link
  to the page being read. A link stays shown until its click has started
  the move: Chrome drops the prerender of a link hidden in its own click
  handler, so the help center's contents close on a link to another guide
  only as the page goes. Other browsers make the same document load
  without it.
- **Load is side-effect free.** A prerendered page runs its scripts
  hidden, before the visitor arrives and maybe for a visitor who never
  does, so what a page does on load only reads: the theme, the getting
  started progress and the platform are read from the browser, the
  certificate tool connects to its relays only once a certificate is
  chosen, the contact form sends on submit, and the language and theme
  are stored only when chosen. The getting started page and the
  certificate tool are prerendered like any other.
- **Brands.** One build per brand, as landing/0013 has it: Payky's under
  `basePath: "/landing"`, Finito's at the root. Finito's own documents are
  `page.finito.tsx` routes, which only Finito's `pageExtensions` read, so
  Payky's build has no route for them.
- **Hosting.** The Vercel projects of landing/0012 serve `out/` as static
  files (`framework: null`, `cleanUrls`). The head comes from Next's
  Metadata API over the same copy; `sitemap.xml` and `robots.txt` are
  static route handlers with the same bytes as before. An unknown address
  gets the host's own 404, as before: the build deletes the export's
  `404.html` and `_not-found`, Next's English default page.

## Alternatives considered

Splitting the Vite bundle per document and hydrating islands by hand:
rejected, it means writing and keeping our own per-island hydration, prop
serialization and client routing, which is what a framework is.

Building the Next site beside the Vite one (`apps/landing-next`) and
switching over at once: rejected, the documents, their tests and the
decisions naming those tests would have lived twice until the switch.

Moving between documents with Next's client router (`next/link`): built,
measured and rejected. In a static export a move is a chain of requests,
the next page's payload and then the scripts it names, after which React
renders the page on the phone's CPU. From the click to the next heading
painted, with a CPU four times slower than the machine's: on 40 ms round
trips about as fast as the document load (0.18–0.39 s against
0.14–0.34 s), on 150 ms round trips and 1.6 Mbit/s slower (0.39–0.84 s
against 0.25–0.29 s), the home page the slowest, as it has the most to
render and its images share the line with its scripts.

Prefetching the next page's payload for the client router on intent, a
mouse resting on the link or keyboard focus: rejected with it. A static
export's prefetch is four requests in a row (a HEAD of the page, its route
tree, its payload, its scripts); it needed about 0.25 s on the faster
connection and 0.8 s on the slower one, a click before it finished gained
nothing and fetched the payload again, and a tap always ends before it.
Prefetching every link in the viewport, Next's default, downloaded the
hero images of every page the menu links to.

Speculating more eagerly (`eager` or `immediate`): rejected, a page would
download pages the visitor showed little or no intent to open, the ones
its menu links to among them.

A 404 page of the landing's own: rejected for now. With a root layout per
language there is no layout for an address that matches no route, and
Next composes a page for it only through `global-not-found`, which is
still experimental.

## Consequences

First-load JavaScript, gzipped, on Finito's build: about 200 kB on a page of
text, 218 kB on the home page, 235 kB on getting started, against 615 kB
everywhere before. React and Next's runtime are about 132 kB of it, Base
UI's menus most of the rest.

A move between documents is a document load. Measured from the click to
the next heading painted and to the page answering a tap, with a CPU four
times slower than the machine's, against the Vite build's document load:
with no warning, on 40 ms round trips 0.21–0.28 s and 0.23–0.37 s against
0.14–0.34 s and 0.39–0.55 s; on 150 ms round trips and 1.6 Mbit/s
0.30–0.31 s and 0.40–0.75 s against 0.25–0.38 s and 0.52–0.71 s. A mouse
resting on a link for a second gives Chrome the time to prerender the
page, and the click shows it in 0.04–0.12 s, answering already, but for
the home page on the slower connection (0.78 s). A shorter warning (a
mouse resting 0.3 s, a press 0.1 s before its click) leaves the prerender
loading at the click; Chrome shows it and it goes on loading, so the
heading paints as early as without it or earlier (0.09–0.21 s and
0.21–0.31 s), but the page answers later (0.43–1.0 s and 0.55–0.99 s), the
home page the latest. The price is the download: a link a mouse rests on
or a press starts on downloads its page, and Chrome keeps at most two
such prerenders.

landing/0002's rejection of a static site framework and landing/0011's
React/Vite prerendering no longer describe the landing; both records were
already superseded, and the guarantees landing/0012 keeps (rendering, SEO,
language, theme, no account) still hold. Details of accepted records that
changed with the build, not their decisions: the export writes
`<address>.html` rather than `landing-<document>-<language>.html`, and no
plugin or rewrite per document is needed (landing/0006, landing/0008,
landing/0014, landing/0015); Finito's build assets are under `/_next/` at
its root, only its public files under `/landing/` (landing/0013); the help
center's search runs over an index of the guides, not over the guides
themselves (landing/0020, kept by landing/0021).

An island brings into the browser exactly what it imports, so the boundary
test fails when a client component reaches the copy, a guide or the site
module, and when a server module imports anything but a component from a
client module, which would arrive undefined. Anything an island renders must
still render the same without a browser: a value read from the browser shows
after hydration. The scripts load asynchronously, so a tap before hydration
does nothing; the e2e tests that act at once wait for the load event.
`bun run preview:landing` serves `out/` as the Vercel projects do.

## Enforced by

- `apps/landing/src/client-boundary.test.ts > client components > %s imports no copy, guide or site resources`
- `apps/landing/src/client-boundary.test.ts > client components > are imported from the server as components only`
- `apps/landing/src/client-boundary.test.ts > links between documents are document loads: nothing imports next/link`
- `apps/landing/src/deployment.test.ts > landing deployment > prerenders the landing's documents on intent, never the app`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > prerenders its documents on intent, never the app`
- `apps/landing/src/deployment.test.ts > landing deployment > serves every prerendered language and document at its existing address`
- `apps/landing/src/deployment.test.ts > landing deployment > serves the card terminal documentation at Finito's addresses only`
- `apps/landing/src/deployment.test.ts > landing deployment > proxies landing pages, assets and sitemap before the app fallback`
- `apps/landing/src/deployment.test.ts > landing deployment > caches the build's assets for a year, as their names change with their content`
- `apps/web-app/e2e/landing-redirect.spec.ts > the app origin serves the independent landing documents and assets`

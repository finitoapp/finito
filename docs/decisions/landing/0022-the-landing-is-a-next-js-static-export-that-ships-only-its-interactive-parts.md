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
- **Navigation.** A link to one of the landing's documents moves there
  through Next's router, without a document load: a server component
  renders `LandingLink`, which hands `next/link` the document's route, the
  address without Payky's `basePath` (`landingRoute`, the one place that
  drops it), and an island gets that route as a prop (the menu's links, the
  search's hits; Enter on the search pushes the first hit's). Any other
  address stays a plain link: the app (on payky.me it shares the origin), a
  file, another site, an anchor on the page; and a change of language is a
  document load anyway, each language having its own root layout. The
  router prefetches as Next does by default in a production build: a
  link's whole page (its route tree, its payload and the scripts the
  payload names) once the link is in view, more urgently once a mouse
  rests on it or a press starts. Not a link to the page being read
  (`RouteLink`), whose payload Next would otherwise download again on every
  page.
- **Scrolling.** A move scrolls as a document load did: to the new page's
  top or its #anchor, and back to where the page was on Back and Forward,
  at once rather than sliding under index.css's `scroll-behavior: smooth`.
  The `<html>` element's `data-scroll-behavior="smooth"` lets Next's router
  turn the slide off for the scrolls it makes; the browser restores Back
  and Forward itself, after the router has drawn the page, so
  `HistoryScroll` turns it off from the `popstate` until that scroll. An
  anchor on the page stays the browser's own move, which slides; its
  history entry carries no router state, and Next ignores Back and Forward
  to such an entry, which from another page changed the address and left
  that page on screen, so `HistoryScroll` hands the entry to the router as
  it is made, without a scroll. Focus stays where Next leaves it, on the document's body.
- **Prefetching downloads no images.** React hints in a page's payload
  every image a server component renders without `loading="lazy"`, and
  the router acts on the hints when it prefetches, so the page holding a
  link would download the first view of the page it links to: the home
  page's two phones and getting started's, 190 kB on most pages, and
  Chrome warns that they were preloaded and not used. An image a page
  loads at once in its first view is drawn as a client component
  (`FirstViewImage`), which its own HTML still preloads and its payload no
  longer names. A page's later images are `loading="lazy"`; the header's
  logo is still hinted, which every page has already loaded.
- **Brands.** One build per brand, as landing/0013 has it: Payky's under
  `basePath: "/landing"`, Finito's at the root. Finito's own documents are
  `page.finito.tsx` routes, which only Finito's `pageExtensions` read, so
  Payky's build has no route for them.
- **Hosting.** The Vercel projects of landing/0012 serve `out/` as static
  files (`framework: null`, `cleanUrls`). For Payky's home page the router
  asks for its payload at `/landing.txt`, outside the `basePath`: the
  landing project serves the export's `index.txt` there, and the app's
  project proxies it with the rest of `/landing`. The head comes from Next's
  Metadata API over the same copy; `sitemap.xml` and `robots.txt` are
  static route handlers with the same bytes as before. An unknown address
  got the host's own 404 at first; since landing/0024 the export's
  `404.html`, a page of the landing's own, answers it.

## Alternatives considered

Splitting the Vite bundle per document and hydrating islands by hand:
rejected, it means writing and keeping our own per-island hydration, prop
serialization and client routing, which is what a framework is.

Building the Next site beside the Vite one (`apps/landing-next`) and
switching over at once: rejected, the documents, their tests and the
decisions naming those tests would have lived twice until the switch.

Plain links and a move by document load, with a speculation rule that
let a Chromium browser prerender a landing address on intent (`moderate`
eagerness: a mouse resting on the link for 200 ms or a press starting):
built, measured and replaced by the router. From the click to the next
heading painted, with a CPU four times slower than the machine's, a
document load took 0.21–0.28 s on 40 ms round trips and 0.30–0.31 s on
150 ms round trips and 1.6 Mbit/s; a prerender a mouse had rested on for a
second showed in 0.04–0.12 s, but only in Chromium, only after such a
warning, at most two at a time, and with a shorter warning the page went on
loading after the click. The router's prefetch starts once a link is in
view, in every browser, and a move keeps the page's scripts running.

The client router without prefetching, or prefetching only on intent (a
mouse resting on the link, keyboard focus): rejected. In a static export a
move is a chain of requests, the next page's payload and then the scripts
it names, before React renders the page: without prefetching every click
waited for it (0.18–0.39 s on the faster connection, 0.39–0.84 s on the
slower one); a prefetch is four requests in a row (a HEAD of the page, its
route tree, its payload, its scripts), about 0.25 s and 0.8 s, so a
prefetch on intent rarely finished before the click, and a tap always ends
before it.

Keeping images out of a prefetch by `fetchPriority="low"`, `loading="lazy"`
or a `<picture>` around the first view's images: rejected, each also
drops the page's own preload of them or slows its first view.

A 404 page of the landing's own: rejected at first. With a root layout per
language there is no layout for an address that matches no route, and
Next composes a page for it only through `global-not-found`, which is
still experimental. Reversed by landing/0024.

## Consequences

First-load JavaScript, gzipped, on Finito's build: about 200 kB on a page of
text, 218 kB on the home page, 235 kB on getting started, against 615 kB
everywhere before. React and Next's runtime are about 132 kB of it, Base
UI's menus most of the rest.

A move between documents goes through the router. Measured on Finito's
build from the click to the next heading painted, with a CPU four times
slower than the machine's, from the home page to EET 2.0, against a document
load of the same page (medians): with the link in view for 3 s, on 40 ms
round trips 0.14 s on a desktop and 0.20 s through the phone's menu against
0.21 s and 0.24 s, and on 150 ms round trips and 1.6 Mbit/s 0.14 s and 0.20 s
against 0.32 s and 0.34 s. A click as soon as the page answers can beat the
prefetch and then waits for the payload and the scripts it names: 0.33 s and
0.36 s against 0.21 s and 0.24 s on the faster connection, 0.15 s and 0.51 s
against 0.32 s and 0.34 s on the slower one (on a desktop the link had
already been prefetched; the menu's links are only in view once it opens).
Turbopack gives each route its own chunk, so a move downloads modules the
page already had under another chunk's name. Prefetching runs only in a
production build, not under `next dev`.

The price is the download a page makes after its load, measured on
Finito's build over 5 s: on a desktop 124 kB on EET 2.0, 288 kB on the help
center (its guides' links), 144 kB on a guide, 104 kB on getting started;
on a phone, where the header's links are behind the menu, 0 on the home
page and 34 kB on EET 2.0. Before images left the payloads and a page
stopped prefetching itself, EET 2.0 downloaded 326 kB on a desktop. The
router and `next/link` add about 3 kB of gzipped JavaScript to every page.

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
- `apps/landing/src/deployment.test.ts > landing deployment > moves between the landing's documents through the router, never to the app`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > moves between its documents through the router, never to the app`
- `apps/landing/src/deployment.test.ts > landing deployment > serves every prerendered language and document at its existing address`
- `apps/landing/src/deployment.test.ts > landing deployment > serves the card terminal documentation at Finito's addresses only`
- `apps/landing/src/deployment.test.ts > landing deployment > proxies landing pages, assets and sitemap before the app fallback`
- `apps/landing/src/deployment.test.ts > landing deployment > caches the build's assets for a year, as their names change with their content`
- `apps/web-app/e2e/landing-redirect.spec.ts > the app origin serves the independent landing documents and assets`

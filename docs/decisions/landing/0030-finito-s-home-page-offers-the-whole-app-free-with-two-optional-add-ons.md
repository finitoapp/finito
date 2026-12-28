# 0030 Finito's home page offers the whole app free, with two optional add-ons

Status: accepted
Date: 2026-12-26

## Context

The home page said the app is free in one place and what card payments cost
in a band of its own (landing/0017). A visitor had no single view of what they
get for nothing, what costs extra and whom to ask for something else, and read
the card prices before learning that the app costs nothing.

Calling the app free with no condition also misleads. The app costs nothing
and its code is open, but backups and sync need relays. Ours come with no
guarantee of uptime unless someone pays for running them; a merchant can run
a relay of their own instead.

## Decision

Finito's home page opens the price with an accent band: that the whole till
can be free, what is paid for on top, and what holds at any price, no
contract, data that stays the merchant's and nobody watching them. The band
took over the "you don't need" statement that stood on its own above it;
Payky's home page keeps that one. Out of the band stands what the app costs
side by side, as a price comparison does, with one primary column:

- the whole app with every feature at CZK 0, raised and in the accent, which
  leads to the download section and its every way in (landing/0016). Its
  condition stands in the same card: backups run on shared servers with no
  guarantee of uptime, or on a server of the merchant's own.

Beside it, in one quieter panel, stand two optional add-ons, which can be
combined and lead to the contact form:

- card payments: a 1% fee on each, and the terminal at CZK 300 a month, free
  above a monthly turnover of CZK 100,000 taken by card, with a picture of the
  terminal it is, the NEXGO N92 with Finito on its display and a card held to
  it, and a link to its documentation (landing/0015);
- running it professionally: servers with guaranteed uptime for backups and
  communication between devices, priority support and help with setup, from CZK 200 a
  month, the exact price by agreement.

Each of the three opens with a picture of what it is, all in one look: the app
on a computer and a phone, the terminal, and guarded servers. Each is acted
out (landing/0027): the phone comes to the bill with its QR code and is paid,
the card is held to the terminal and it takes it, the servers come on and
their guard steps up. In the band the contract is crossed out, the lock shuts
and the eye is struck through.

The section says each thing once and in a few words: a column is its picture,
name, price and a few short points, with no line on whom it is for. That the
app works next to a merchant's own card terminal is the FAQ's to say.

A change or a connection made to measure is one line below them. Each way to
the contact form starts its message with what it is about, so neither the
visitor nor we have to ask; a message the visitor wrote stays as it is.

There is no other band about card payments. The hero still names the card among
the ways to pay and the payment mockup offers it, and the FAQ answers "Can I
take card payments?" with the same prices. The contact section promises
answers, and names a price to agree on for help with setup and running.

The heading says the whole till can be free, not that it is: what a merchant
pays depends on what they add. What is called free is the app and its features, never the servers with a
guarantee. Titles for search results call Finito "svobodná pokladna", free as
in freedom, and do not promise it free of charge. Payky's home page has no
such section, as it offers no card payments.

## Alternatives considered

The card payments band kept above the comparison: rejected by the owner on
2026-12-26, nearly all of it stood in the comparison again. A scene of a card
held to a phone went with it (landing/0027).

The terminal free by the whole turnover: rejected by the owner on 2026-12-26,
it is the turnover taken by card.

The "you don't need" band kept above the prices: rejected by the owner on
2026-12-26, two statements in a row told one story.

Three or four equal columns: rejected by the owner on 2026-12-26. They read
as plans to pick one from, while the add-ons join the same app.

Servers and support as two add-ons: rejected by the owner on 2026-12-26 for
one that covers both.

"The app is free" as the heading: rejected by the owner on 2026-12-26, as it
leaves out what is paid for.

Sending the base straight to a store: rejected, the download section
already offers each platform its own way in.

## Consequences

The prices live in the copy of three languages: in this section, the FAQ and
the help center's guide on card payments. A change of price changes them all.
Charging for a feature of the app would break "every feature", so it takes a
new decision; charging for servers with a guarantee does not. Only the backup
is promised on a merchant's own server: the app lets them add an Evolu relay
of their own, but not change the Nostr relays (settings/0005).

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > acts out the scan and the export on its home page, held until in view`
- `apps/landing/src/features/landing/landing-contact-form.test.tsx > LandingContactForm > starts the message with what the link to it is about`
- `apps/landing/src/features/landing/landing-contact-form.test.tsx > LandingContactForm > keeps a message the visitor wrote`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > offers the whole app free with two add-ons on its home page`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > presents card payments and their price on its home page`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps card payments off Payky's home page`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps the app's price and add-ons off Payky's home page`

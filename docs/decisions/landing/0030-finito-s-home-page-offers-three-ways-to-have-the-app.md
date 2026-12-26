# 0030 Finito's home page offers three ways to have the app

Status: accepted
Date: 2026-12-23

## Context

The home page said the app is free in one place and what card payments cost
in another (landing/0017). A visitor had no single view of what they get for
nothing, what costs extra and whom to ask for something else.

## Decision

Right after the card payments band, Finito's home page sets three options
side by side:

- the whole app for free, marked as the best to start with, which leads to
  the download section and its every way in (landing/0016);
- the app with card payments, at the fee and the terminal's price of
  landing/0017, which leads to the contact form;
- a solution tailored to the business, its price by agreement, which leads
  to the contact form too.

The copy never calls them plans or tariffs: the app is the same and complete
in each, and only what comes on top of it is paid for. Payky's home page has
no such section, as it offers no card payments.

## Alternatives considered

Calling them tariffs: rejected by the owner on 2026-12-23.

Sending the free option straight to a store: rejected, the download section
already offers each platform its own way in.

## Consequences

The section shows the card payments band's own strings for the fee and the
terminal's price; the card turnover that makes the terminal free is a string
of its own, so a change of it changes the band, this section and the FAQ.
Charging for a feature of the app would contradict the free option, so it
takes a new decision.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > offers three ways to have the app after card payments on its home page`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps the three ways to have the app off Payky's home page`

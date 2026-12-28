# 0017 Finito's home page presents card payments and their price

Status: superseded by landing/0030
Date: 2026-12-06

## Context

Finito takes card payments through SwitchioPay, on Comgate's terminal and
on a phone, and its landing documents the terminal (landing/0015). The home
page still answered "Do you have a terminal too?" with "we're working on
it", and named card payments as something still to come. A merchant
deciding whether Finito fits needs to know that cards work, what they cost
— a 1% fee on each card payment, and the terminal at CZK 300 a month, free
above a monthly turnover of CZK 100,000 — and that none of it is required:
a merchant with their own card setup keeps it and uses Finito for every
other way of paying.

## Decision

The home page of the landing that has the card terminal documentation,
Finito's, has a card payments band after the "you don't need" band: a
photo of a card terminal with a phone beside it, the phone showing the
app's received payment from the terminal documentation (landing/0015);
next to them the fee, the terminal's price, that it works on a phone too,
and that it is optional, as four short facts, with a link to the terminal
documentation. The hero names the card
among the ways to pay, and Finito's payment mockup offers it among the
payment screen's tabs, the transfer still chosen: the documentation
screenshots take that one shot on the e2e export, whose fake SwitchioPay
lets the card method be turned on. Its FAQ answers "Can
I take card payments?" with the same facts in place of the terminal
question, and the "is it free" answer says card payments are optional
rather than planned. Payky's home page keeps its copy, as Payky documents
no card terminal.

## Alternatives considered

A seventh tile in the "more" grid: rejected, a price needs more room than
one line, and the grid of six would break.

The same band on Payky's landing: rejected, the price is that of the
terminal Finito is certified for (landing/0015).

## Consequences

The prices live in the copy of three languages; a change of price changes
all three, and the FAQ answer with them.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > presents card payments and their price on its home page`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps card payments off Payky's home page`

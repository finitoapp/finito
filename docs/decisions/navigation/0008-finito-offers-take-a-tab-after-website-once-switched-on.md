# 0008 Finito: offers take a tab after Website once switched on

Status: accepted
Date: 2026-11-30

## Context

Offers, the café's menus on its business site (offer/), are switched on per
account (settings/0009), as the website is, and a merchant comes back to
them often: to put up a lunch menu, to mark a dish sold out. Finito's tabs
are the places a merchant returns to (navigation/0004, navigation/0006).
navigation/0007 gave the website a tab, with `visibleMenuTabs` taking the
website's switch alone.

## Decision

Finito alone; Payky has no offers (offer/0004).

- **Offers is a tab** after Website and before Notifications, its root
  screen `/offers`, behind the `catalog` permission, as the items its lines
  are copied from (access/0012). The bar and the rail draw it only while
  the account's offers switch (`offerEnabled`) is on, each switched tab by
  its own switch, and never in a demo account.
- **Switched off, `/offers` redirects home**, as `/website` does.
- **An offer, `/offers/:offerId`, opens beside its root** from 961 px
  (navigation/0002), behind `catalog` too.
- **`visibleMenuTabs` takes the enabled features**, a
  `Partial<Record<FeatureToggle, boolean>>`, instead of the website's switch
  alone; `menuTabFeatures` names the switch that adds each tab, and
  `useMenuTabs` reads both switches.
- **The tabs navigator always holds the screen** (`app/(menu)/offers.tsx`);
  only the bar and the rail hide its entry, as for Website.

## Alternatives considered

- **A screen under Settings**, beside the items it copies from: the reasons
  of navigation/0007 hold, a merchant would dig for it every time, among
  one-off settings.

## Consequences

- With both switches on, the phone bar holds six entries, Home and five
  tabs, past the three to five navigation/0001 counted on; both are
  switched on by a merchant who asked for them.
- A further switched tab adds an entry to `menuTabFeatures` and a column to
  the switches (settings/0009), not a parameter of `visibleMenuTabs`.
- While the settings that hold the switches load (an account switch), the
  bar and the rail draw the tabs without Website and Offers.

## Enforced by

- `apps/native-app/src/core/menu-routes.test.ts > the offers' tab > draws Offers after Website only while it is switched on, each by its own switch`
- `apps/native-app/src/core/menu-routes.test.ts > the offers' tab > makes /offers the root of its tab under the catalog permission, an offer beside it`
- `apps/native-app/src/core/menu-routes.test.ts > the tabs' root screens stay mounted (navigation/0006) > orders the navigator's screens as the tabs, home first, where Back returns`

No test renders the bar against the switch or the redirect of `/offers`:
`useMenuTabs` and `OffersPage` read the switch through `useFeatureEnabled`,
which is off in a demo account, and review keeps them so.

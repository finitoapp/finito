# 0007 Finito: the website takes a tab once switched on

Status: accepted
Date: 2026-11-30

## Context

The business site (business-site/) was set up from a screen under Settings →
About → For developers, three screens deep, though a merchant who wants a
site keeps coming back to it: to edit the page, to see whether it is live.
It is not ready for every merchant, so it is now switched on per account
(settings/0009). Finito's tabs (navigation/0004, navigation/0006) are the
places a merchant returns to.

## Decision

Finito alone; Payky has no business site.

- **Website is a tab** between Activity and Notifications, its root screen
  `/website`, behind the `settings` permission. The bar and the rail draw it
  only while the account's website switch (`websiteEnabled`) is on, and
  never in a demo account, which has no site (business-site/0007).
- **Switched off, `/website` redirects home**, so a link or a tab kept
  mounted from before the switch shows nothing of the site.
- **The tabs navigator always holds the screen** (`app/(menu)/website.tsx`);
  only the bar and the rail hide its entry (`visibleMenuTabs`,
  `useMenuTabs`), so switching it on needs no new navigator.

## Alternatives considered

- **Keeping the screen under Settings**: a merchant who uses the site would
  dig for it every time, and a switch would add a step more.
- **A Website row in Settings once switched on**: it would put a page the
  merchant edits and watches among one-off settings.

## Consequences

- The bar holds five entries for an account with the site switched on, and
  its pill measures a tab from the row's width over the tabs shown.
- While the settings that hold the switch load (an account switch), the bar
  and the rail draw the tabs without Website rather than suspending the
  screen around them.

## Enforced by

- `apps/native-app/src/core/menu-routes.test.ts > the website's tab (navigation/0007) > draws Website between Activity and Notifications only while it is switched on`
- `apps/native-app/src/core/menu-routes.test.ts > the website's tab (navigation/0007) > makes /website the root of its tab, with its details beside it`
- `apps/native-app/src/core/menu-routes.test.ts > the tabs' root screens stay mounted (navigation/0006) > orders the navigator's screens as the tabs, home first, where Back returns`

No test renders the bar against the switch or the redirect of `/website`:
`useMenuTabs` and `WebsitePage` read the switch through `useFeatureEnabled`,
which is off in a demo account, and review keeps them so.

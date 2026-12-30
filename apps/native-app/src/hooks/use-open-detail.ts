import { type Href, router } from "expo-router"
import { currentPathname } from "../core/current-pathname.ts"
import { hrefPath, useMasterPane } from "../core/master-pane.ts"

/**
 * Opens a detail screen from a list: a push, as on a phone, except from a
 * master pane on a wide window (navigation/0002), where the list sits
 * beside the detail it opened: there the new detail takes the current
 * one's place — the stack is first dismissed to the pane's root, so Back
 * from the new detail returns to the root rather than through every detail
 * opened before it — and the detail already shown is left alone. A detail
 * that carries its list's `filter` hands it to the root too, whose address
 * the dismissal would otherwise clear.
 */
export function useOpenDetail(): (href: Href) => void {
  const root = useMasterPane()
  // Read when pressed: subscribing would render every list row again on
  // every navigation.
  return (href) => {
    if (root !== null) {
      if (currentPathname() === hrefPath(href)) return
      const filter = typeof href === "string" ? undefined : href.params?.filter
      router.dismissTo(
        filter === undefined ? root : { pathname: root, params: { filter } }
      )
    }
    router.push(href)
  }
}

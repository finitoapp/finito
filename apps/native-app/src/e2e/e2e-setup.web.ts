import { z } from "zod"
import { nativeEnv } from "../core/native-env.ts"
import {
  e2eSwitchioScenarios,
  e2eSwitchioWaitingCount,
  holdE2eSwitchio,
  releaseE2eSwitchio,
  setE2eSwitchioScenario,
} from "./e2e-switchio-presets.ts"

/**
 * Three gaps between Maestro's web driver and React Native Web, closed in an
 * e2e build only, and Playwright's handle on the fake SwitchioPay.
 *
 * Scrolling: the driver (`scroll`, `scrollUntilVisible`, swipes) calls
 * `window.scroll({ top: window.scrollY ± half a viewport })`, but React
 * Native Web never scrolls the window: each screen scrolls inside its own
 * ScrollView element. `window.scroll` moves the scrollable element under the
 * viewport's center instead, by `top` — the window's own `scrollY` stays 0,
 * so `top` is the driver's offset (it is left alone: React Native Web
 * measures layout with it).
 *
 * Typing: `inputText` finds the focused element again through
 * `maestro.createXPathFromElement`, whose path steps by `class` without an
 * index, and Tamagui gives sibling inputs the same classes — so it typed into
 * the first input of a form. Its path here indexes every step.
 *
 * Naming: the driver names an element by its `id` property before its
 * `aria-label` or testID, and an id React's `useId` made (`_r_65_`, a
 * Tamagui tab's `_r_65_-trigger-pos`) is no name, only a random handle: it
 * hid every kit tab's label. Such an id reads empty here, so the driver
 * falls back to the label, as on Android; the attribute, which `aria-*`
 * links and `getElementById` read, stays.
 *
 * SwitchioPay (`e2e-switchio-presets.ts`): Playwright switches the fake on or
 * changes its scenario with `window.__e2eSwitchio.setScenario("declined")`
 * (`null` turns it off), with no reload that would lose its state; an init
 * script's `window.__e2eSwitchioScenario = "approved"` switches it on at
 * every load, as the bridge's `fake?switchio=` cannot across a reload.
 * `hold(true)` keeps every launch waiting as if SwitchioPay had the screen,
 * `waiting()` counts the ones that wait, `release()` lets them answer and
 * `hold(false)` stops holding.
 */
const scroller = (): Element | undefined => {
  for (
    let element = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    element !== null;
    element = element.parentElement
  ) {
    if (
      element.scrollHeight > element.clientHeight &&
      /auto|scroll/.test(getComputedStyle(element).overflowY)
    )
      return element
  }
  return undefined
}

const xPath = (element: Element | null): string | null => {
  const steps: string[] = []
  for (
    let node = element;
    node !== null && node !== document.documentElement;
    node = node.parentElement
  ) {
    const name = node.localName
    const siblings = Array.from(node.parentElement?.children ?? [node])
    const index =
      siblings.filter((sibling) => sibling.localName === name).indexOf(node) + 1
    steps.unshift(`*[local-name()="${name}"][${index}]`)
  }
  return element === null ? null : `/html/${steps.join("/")}`
}

if (nativeEnv.EXPO_PUBLIC_PAYKY_E2E) {
  // `scrollTop`, not the element's `scrollTo`: React Native Web replaces that
  // with its ScrollView's own `scrollTo({ x, y })`.
  window.scroll = (options?: ScrollToOptions | number): void => {
    const element = scroller()
    if (element !== undefined && typeof options === "object")
      element.scrollTop += options.top ?? 0
  }
  // The driver injects its script before or after this one and assigns
  // `createXPathFromElement` onto `window.maestro`; this one keeps winning.
  const holder = window as { maestro?: object }
  holder.maestro ??= {}
  Object.defineProperty(holder.maestro, "createXPathFromElement", {
    configurable: true,
    get: () => xPath,
    set: () => {},
  })
  const elementId = Object.getOwnPropertyDescriptor(Element.prototype, "id")
  Object.defineProperty(Element.prototype, "id", {
    ...elementId,
    get(this: Element) {
      const id = elementId?.get?.call(this)
      return typeof id === "string" && /^_r_[0-9a-z]+_/.test(id) ? "" : id
    },
  })
  const switchioWindow = window as {
    __e2eSwitchio?: object
    __e2eSwitchioScenario?: unknown
  }
  const SwitchioScenario = z.enum(e2eSwitchioScenarios).nullable()
  switchioWindow.__e2eSwitchio = {
    setScenario: (scenario: unknown) =>
      setE2eSwitchioScenario(SwitchioScenario.parse(scenario)),
    hold: (hold: unknown) => holdE2eSwitchio(z.boolean().parse(hold)),
    release: releaseE2eSwitchio,
    waiting: e2eSwitchioWaitingCount,
  }
  const initial = SwitchioScenario.optional().safeParse(
    switchioWindow.__e2eSwitchioScenario
  )
  if (initial.success && initial.data !== undefined)
    setE2eSwitchioScenario(initial.data)
}

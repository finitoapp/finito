"use client"

import { useIntersectionObserver } from "@payky/web-shared/use-intersection-observer"
import { useRouter } from "next/navigation"
import {
  type ComponentProps,
  Fragment,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"
import { cn } from "@/lib/utils.ts"

/*
 * The landing's small behaviours, each a client island around markup the
 * server rendered: nothing here reads the copy.
 */

/**
 * An image a page loads at once, in its first view, drawn as a client
 * component (landing/0022). The page's own HTML still preloads it, but the
 * payload Next's router prefetches for a link to the page names it no more:
 * React hints there every image a server component renders without
 * `loading="lazy"`, and the page holding the link would download the first
 * view of every page it links to.
 */
export function FirstViewImage({ alt, ...props }: ComponentProps<"img">) {
  return <img alt={alt} {...props} />
}

/** Turns true the first time the element scrolls into view, and stays so. */
export function useInViewOnce<T extends Element>() {
  const [visible, setVisible] = useState(false)
  const ref = useIntersectionObserver<T>(() => setVisible(true), {
    enabled: !visible,
    rootMargin: "-10% 0px",
  })
  return { ref, visible }
}

/** Fades its content in the first time it scrolls into view. */
export function Reveal({
  children,
  className,
}: {
  readonly children: ReactNode
  readonly className?: string
}) {
  const { ref, visible } = useInViewOnce<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={cn("landing-reveal", visible && "is-visible", className)}
    >
      {children}
    </div>
  )
}

/** A scene's run: a new key draws the scene anew, at its first frame. */
interface SceneRun {
  readonly key: number
  readonly playing: boolean
}

/** How much of a scene is in view when it starts. */
const scenePlaysFrom = 0.4

/** The run after the scene moved to `entry` in the window. */
export function nextSceneRun(
  run: SceneRun,
  entry: Pick<IntersectionObserverEntry, "intersectionRatio" | "isIntersecting">
): SceneRun {
  if (entry.intersectionRatio >= scenePlaysFrom) {
    return run.playing ? run : { ...run, playing: true }
  }
  return run.playing && !entry.isIntersecting
    ? { key: run.key + 1, playing: false }
    : run
}

/**
 * Plays the animations inside (landing-scenes.css) while they can be watched:
 * from when a good part of the scene is in view until all of it has left, and
 * from the start again on the next visit. A `Reveal` starts at the first
 * pixel, too early for a scene that ends.
 */
export function Scene({
  children,
  className,
}: {
  readonly children: ReactNode
  readonly className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [run, setRun] = useState<SceneRun>({ key: 0, playing: false })
  useEffect(() => {
    if (ref.current === null) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry !== undefined) setRun((run) => nextSceneRun(run, entry))
      },
      { threshold: [0, scenePlaysFrom] }
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className={cn("landing-scene", run.playing && "is-playing", className)}
    >
      <Fragment key={run.key}>{children}</Fragment>
    </div>
  )
}

/**
 * Scrolls to the element an address's #anchor names, such as the menu's
 * #contact. The browser's own jump misses it inside a Reveal still sliding in,
 * where it aims at the element's 40px offset. Measured by layout, which
 * ignores that offset, and redone whenever the page changes size while it
 * settles, and on load, because until then the browser keeps redoing its own
 * jump. Stops once the visitor scrolls themselves.
 */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1))
    const target = id === "" ? null : document.getElementById(id)
    if (target === null) return
    const scrollToTarget = () => {
      let top = 0
      for (
        let element: Element | null = target;
        element instanceof HTMLElement;
        element = element.offsetParent
      ) {
        top += element.offsetTop
      }
      window.scrollTo({
        top: top - Number.parseFloat(getComputedStyle(target).scrollMarginTop),
      })
    }
    const resizes = new ResizeObserver(scrollToTarget)
    resizes.observe(document.body)
    window.addEventListener("load", scrollToTarget)
    const userEvents = ["wheel", "touchstart", "keydown"] as const
    const stop = () => {
      resizes.disconnect()
      window.removeEventListener("load", scrollToTarget)
      for (const event of userEvents) window.removeEventListener(event, stop)
      window.clearTimeout(timeout)
    }
    for (const event of userEvents) window.addEventListener(event, stop)
    const timeout = window.setTimeout(stop, 3000)
    return stop
  }, [])
  return null
}

/**
 * Back and Forward put the page where it was at once, as a document load did
 * (landing/0022). The browser restores the position once the router has drawn
 * the page, and under index.css's `scroll-behavior: smooth` it slid there from
 * the top; Next's `data-scroll-behavior` covers only the scrolls it makes
 * itself.
 *
 * A plain `#anchor` link keeps the browser's own move, glide included, but its
 * history entry carries no router state, and Next ignores a Back or Forward to
 * such an entry: from another page, it changed the address and left that page
 * on screen. The router takes the entry over as it is made, without scrolling.
 */
export function HistoryScroll() {
  const router = useRouter()
  useEffect(() => {
    const html = document.documentElement
    const smooth = () => {
      html.style.removeProperty("scroll-behavior")
      removeEventListener("scroll", smooth)
      removeEventListener("click", smooth, true)
    }
    const traverse = (event: PopStateEvent) => {
      if (event.state === null) {
        router.replace(location.href, { scroll: false })
        return
      }
      html.style.scrollBehavior = "auto"
      // The restoring scroll, or the next click when nothing had to move.
      addEventListener("scroll", smooth)
      addEventListener("click", smooth, true)
    }
    addEventListener("popstate", traverse)
    return () => removeEventListener("popstate", traverse)
  }, [router])
  return null
}

/** Leans the phones after a mouse through `--landing-px/py` (landing.css). */
function tiltToward(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return
  const rect = event.currentTarget.getBoundingClientRect()
  const style = event.currentTarget.style
  style.setProperty(
    "--landing-px",
    String(((event.clientX - rect.left) / rect.width) * 2 - 1)
  )
  style.setProperty(
    "--landing-py",
    String(((event.clientY - rect.top) / rect.height) * 2 - 1)
  )
}

function resetTilt(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty("--landing-px")
  event.currentTarget.style.removeProperty("--landing-py")
}

/** A stage whose phones lean after the mouse (the hero's). */
export function TiltStage({
  className,
  children,
}: {
  readonly className?: string
  readonly children: ReactNode
}) {
  return (
    <div
      className={className}
      onPointerMove={tiltToward}
      onPointerLeave={resetTilt}
    >
      {children}
    </div>
  )
}

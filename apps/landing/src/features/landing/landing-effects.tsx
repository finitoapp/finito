"use client"

import { useIntersectionObserver } from "@payky/web-shared/use-intersection-observer"
import { type PointerEvent, type ReactNode, useEffect, useState } from "react"
import { cn } from "@/lib/utils.ts"

/*
 * The landing's small behaviours, each a client island around markup the
 * server rendered: nothing here reads the copy.
 */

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

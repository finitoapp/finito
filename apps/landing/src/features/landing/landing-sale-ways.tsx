"use client"

import "@/features/landing/landing-scenes.css"

import { useHash } from "@dedalik/use-react"
import {
  CalculatorIcon,
  type LucideIcon,
  PauseIcon,
  PlayIcon,
  ShoppingBasketIcon,
  UtensilsCrossedIcon,
} from "lucide-react"
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"

import type { LandingCopy } from "@/core/landing-copy.ts"
import { Reveal, Scene } from "@/features/landing/landing-effects.tsx"
import type { MockupScreen } from "@/features/landing/landing-mockups.ts"
import { cn } from "@/lib/utils.ts"

/** The section's copy: the flows and the screens' alt texts. */
export type SaleWaysCopy = LandingCopy<"landing.flows." | "landing.mockup.">
type TranslationKey = keyof SaleWaysCopy

/** The phone's screen until the tap on it, whose result is the next one. */
export interface SaleWaysFrame {
  readonly src: string
  /** Where the finger taps, in percent of the picture. */
  readonly tap?: { readonly left: number; readonly top: number }
  /** Its QR code is scanned, or a ring ripples off its check. */
  readonly shows?: "qr" | "check"
}

/** The phone the section shows, in the page's language and the brand's look. */
export interface SaleWaysPhone {
  /** What each step plays, by `stepId`. */
  readonly frames: Readonly<Record<string, ReadonlyArray<SaleWaysFrame>>>
  readonly width: number
  readonly height: number
  /** Where the paid screen's check sits, in percent of the mockup. */
  readonly paidCheck: { readonly top: number; readonly width: number }
  /** The payment screen's QR card, which a scan line sweeps. */
  readonly qrCard: CSSProperties
}

interface SaleWays {
  readonly t: (key: TranslationKey) => string
  readonly phone: SaleWaysPhone
}

const SaleWaysContext = createContext<SaleWays | null>(null)

function useSaleWays(): SaleWays {
  const saleWays = useContext(SaleWaysContext)
  if (saleWays === null) throw new Error("useSaleWays needs LandingSaleWays")
  return saleWays
}

interface Step {
  readonly screen: MockupScreen
  readonly title: TranslationKey
  readonly body: TranslationKey
}

type FlowId = "amount" | "bill" | "tables"

interface Flow {
  readonly id: FlowId
  readonly icon: LucideIcon
  /** A photo of the kind of place that sells this way. */
  readonly image: string
  /** What of the photo a narrow crop keeps: its `object-position`. */
  readonly focus: string
  readonly tab: TranslationKey
  /** Its label in a narrow page's switcher. */
  readonly short: TranslationKey
  readonly audience: TranslationKey
  readonly steps: ReadonlyArray<Step>
}

/** The three ways of selling, from a typed amount up to a floor of tables. */
const flows: ReadonlyArray<Flow> = [
  {
    id: "amount",
    icon: CalculatorIcon,
    image: "/landing/craftsman.webp",
    focus: "52% 50%",
    tab: "landing.flows.amount.tab",
    short: "landing.flows.amount.short",
    audience: "landing.flows.amount.audience",
    steps: [
      {
        screen: "home",
        title: "landing.flows.amount.step1.title",
        body: "landing.flows.amount.step1.body",
      },
      {
        screen: "payment",
        title: "landing.flows.amount.step2.title",
        body: "landing.flows.amount.step2.body",
      },
      {
        screen: "paid",
        title: "landing.flows.amount.step3.title",
        body: "landing.flows.amount.step3.body",
      },
    ],
  },
  {
    id: "bill",
    icon: ShoppingBasketIcon,
    image: "/landing/seller.webp",
    focus: "42% 50%",
    tab: "landing.flows.bill.tab",
    short: "landing.flows.bill.short",
    audience: "landing.flows.bill.audience",
    steps: [
      {
        screen: "bill",
        title: "landing.flows.bill.step1.title",
        body: "landing.flows.bill.step1.body",
      },
      {
        screen: "bill",
        title: "landing.flows.bill.step2.title",
        body: "landing.flows.bill.step2.body",
      },
      {
        screen: "payment",
        title: "landing.flows.bill.step3.title",
        body: "landing.flows.bill.step3.body",
      },
    ],
  },
  {
    id: "tables",
    icon: UtensilsCrossedIcon,
    image: "/landing/table-service.webp",
    focus: "45% 50%",
    tab: "landing.flows.tables.tab",
    short: "landing.flows.tables.short",
    audience: "landing.flows.tables.audience",
    steps: [
      {
        screen: "tables",
        title: "landing.flows.tables.step1.title",
        body: "landing.flows.tables.step1.body",
      },
      {
        screen: "tableBill",
        title: "landing.flows.tables.step2.title",
        body: "landing.flows.tables.step2.body",
      },
      {
        screen: "split",
        title: "landing.flows.tables.step3.title",
        body: "landing.flows.tables.step3.body",
      },
      {
        screen: "paid",
        title: "landing.flows.tables.step4.title",
        body: "landing.flows.tables.step4.body",
      },
    ],
  },
]

/** The section's anchor for a flow, so a link to `#flow-…` opens it. */
const flowAnchor = (flow: FlowId) => `flow-${flow}`

const mockupAltKeys = {
  bill: "landing.mockup.bill.alt",
  home: "landing.mockup.home.alt",
  paid: "landing.mockup.paid.alt",
  payment: "landing.mockup.payment.alt",
  split: "landing.mockup.split.alt",
  tableBill: "landing.mockup.tableBill.alt",
  tables: "landing.mockup.tables.alt",
} satisfies Record<MockupScreen, TranslationKey>

/** A step's name in `SaleWaysPhone.frames`: `amount-1` for the first. */
const stepId = (flow: FlowId, step: number) => `${flow}-${step + 1}`

/** A step is on show at least this long, to read its text. */
const shortestStep = 6

/** How long a frame of a step is on show, in seconds. */
function frameSeconds({ tap, shows }: SaleWaysFrame, last: boolean) {
  if (shows === "qr") return 3.4
  return last && tap === undefined ? 2.4 : 1
}

/**
 * When each frame of a step comes on, and how long they all take, in seconds.
 * A short step waits on its last frame: on its result, or on the total before
 * the tap that opens the next step.
 */
export function timeFrames(frames: ReadonlyArray<SaleWaysFrame>): {
  readonly starts: ReadonlyArray<number>
  readonly duration: number
} {
  const starts: number[] = []
  // A moment to see the screen before the first tap.
  let end = 0.6
  for (const [index, frame] of frames.entries()) {
    starts.push(index === 0 ? 0 : end)
    end += frameSeconds(frame, index === frames.length - 1)
  }
  return { starts, duration: Math.max(shortestStep, end) }
}

/** A step acted out: its frames one on another, each on at its time. */
function PhoneScreen({
  screen,
  frames,
}: {
  readonly screen: MockupScreen
  readonly frames: ReadonlyArray<SaleWaysFrame>
}) {
  const { phone, t } = useSaleWays()
  const { starts, duration } = timeFrames(frames)
  return frames.map(({ src, tap, shows }, index) => {
    const last = index === frames.length - 1
    const ends = starts[index + 1] ?? duration
    return (
      <div
        // biome-ignore lint/suspicious/noArrayIndexKey: a film's frames keep their order
        key={index}
        className="landing-frame absolute inset-0"
        style={{ "--at": `${starts[index]}s` } as CSSProperties}
      >
        {/* The last one is the step's result; the others only lead to it. */}
        <img
          src={src}
          alt={last ? t(mockupAltKeys[screen]) : ""}
          width={phone.width}
          height={phone.height}
          className="size-full"
          loading="lazy"
        />
        {shows === "qr" ? (
          <div
            aria-hidden="true"
            className="landing-scan absolute"
            style={phone.qrCard}
          />
        ) : null}
        {/* Ripples off the check of the paid screen, the same in every language. */}
        {shows === "check" ? (
          <div
            aria-hidden="true"
            className="landing-check-ping absolute left-1/2 aspect-square"
            style={{
              top: `${phone.paidCheck.top}%`,
              width: `${phone.paidCheck.width}%`,
            }}
          />
        ) : null}
        {tap === undefined ? null : (
          <span
            aria-hidden="true"
            className="landing-fingertip landing-tap"
            style={{
              left: `${tap.left}%`,
              top: `${tap.top}%`,
              // Down on the screen just before it changes.
              animationDelay: `${ends - 0.5}s`,
            }}
          />
        )}
      </div>
    )
  })
}

/** What the section shows: a flow and one of its steps, by their order. */
interface Shown {
  readonly flow: number
  readonly step: number
  /** The visitor picked the flow, so the demonstration stays with it. */
  readonly chosen: boolean
}

/**
 * What follows once a step has been on show: the flow's next one, and after
 * its last the next flow, or the same one again for a visitor who picked it.
 */
export function nextShown(
  { flow, step, chosen }: Shown,
  stepCounts: ReadonlyArray<number>
): Shown {
  if (step + 1 < (stepCounts[flow] ?? 0))
    return { flow, step: step + 1, chosen }
  return {
    flow: chosen ? flow : (flow + 1) % stepCounts.length,
    step: 0,
    chosen,
  }
}

const stepCounts = flows.map((flow) => flow.steps.length)

/** Whether a pointer rests on the scene, or the keyboard is in it. */
const isAttended = (scene: Element) =>
  (window.matchMedia("(hover: hover)").matches && scene.matches(":hover")) ||
  scene.querySelector(":focus-visible") !== null

/** The line that fills while a step is on show and then moves on. */
function StepProgress({
  shown,
  onDone,
  className,
}: {
  readonly shown: Shown
  readonly onDone: (attended: boolean) => void
  readonly className?: string
}) {
  const { phone } = useSaleWays()
  const flow = flows[shown.flow]
  const frames =
    flow === undefined ? [] : (phone.frames[stepId(flow.id, shown.step)] ?? [])
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block overflow-hidden rounded-full bg-foreground/15",
        className
      )}
    >
      <span
        className="landing-ways-progress block size-full rounded-full bg-primary"
        style={{ animationDuration: `${timeFrames(frames).duration}s` }}
        onAnimationEnd={(event) => {
          const scene = event.currentTarget.closest(".landing-ways")
          onDone(scene !== null && isAttended(scene))
        }}
      />
    </span>
  )
}

/** Opens to its content's height, which stays in the page when closed. */
function Unfold({
  open,
  children,
}: {
  readonly open: boolean
  readonly children: ReactNode
}) {
  return (
    <div
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

interface PickerProps {
  readonly shown: Shown
  readonly onPick: (flow: number, step: number) => void
  readonly onDone: (attended: boolean) => void
}

/** Wide pages: every flow in a list, the one on show opened to its steps. */
function FlowList({ shown, onPick, onDone }: PickerProps) {
  const { t } = useSaleWays()
  return (
    <ul className="hidden flex-col divide-y lg:flex">
      {flows.map((flow, flowIndex) => {
        const open = flowIndex === shown.flow
        const Icon = flow.icon
        return (
          <li key={flow.id}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => onPick(flowIndex, 0)}
              className="group flex w-full cursor-pointer items-center gap-4 rounded-2xl py-4 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                className={cn(
                  "flex size-13 shrink-0 items-center justify-center rounded-2xl transition-colors duration-300",
                  open
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted group-hover:bg-foreground/10"
                )}
              >
                <Icon aria-hidden="true" className="size-5.5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-xl font-bold tracking-tight">
                  {t(flow.tab)}
                </span>
                <span className="text-sm text-muted-foreground">
                  {t(flow.audience)}
                </span>
              </span>
            </button>
            <Unfold open={open}>
              <ol className="pb-4 pl-17">
                {flow.steps.map((step, stepIndex) => {
                  const active = open && stepIndex === shown.step
                  return (
                    <li key={step.title}>
                      <button
                        type="button"
                        aria-current={active ? "step" : undefined}
                        onClick={() => onPick(flowIndex, stepIndex)}
                        className="w-full cursor-pointer rounded-lg py-2.5 text-left font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=step]:text-foreground"
                      >
                        {t(step.title)}
                      </button>
                      <Unfold open={active}>
                        <p className="pb-3 text-[0.95rem] leading-relaxed text-pretty text-muted-foreground">
                          {t(step.body)}
                        </p>
                        {active ? (
                          <StepProgress
                            shown={shown}
                            onDone={onDone}
                            className="mb-2 h-0.75"
                          />
                        ) : null}
                      </Unfold>
                    </li>
                  )
                })}
              </ol>
            </Unfold>
          </li>
        )
      })}
    </ul>
  )
}

/** Narrow pages: the flows side by side, above the phone. */
function FlowSwitcher({ shown, onPick }: Omit<PickerProps, "onDone">) {
  const { t } = useSaleWays()
  return (
    <fieldset
      aria-label={t("landing.flows.label")}
      className="relative grid grid-cols-3 rounded-full bg-muted p-1 lg:hidden"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-primary transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(${shown.flow * 100}%)` }}
      />
      {flows.map((flow, index) => {
        const Icon = flow.icon
        return (
          <button
            key={flow.id}
            type="button"
            aria-pressed={index === shown.flow}
            onClick={() => onPick(index, 0)}
            className="relative flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-pressed:text-primary-foreground"
          >
            <Icon aria-hidden="true" className="size-4.5" />
            {t(flow.short)}
          </button>
        )
      })}
    </fieldset>
  )
}

/** Narrow pages: the step under the phone, its flow's steps as a row of lines. */
function StepCaption({ shown, onPick, onDone }: PickerProps) {
  const { t } = useSaleWays()
  return (
    <div className="lg:hidden">
      <div className="flex gap-1.5">
        {flows[shown.flow]?.steps.map((step, index) => (
          <button
            key={step.title}
            type="button"
            aria-label={t(step.title)}
            aria-current={index === shown.step ? "step" : undefined}
            onClick={() => onPick(shown.flow, index)}
            className="flex h-11 flex-1 cursor-pointer items-center rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {index === shown.step ? (
              <StepProgress
                shown={shown}
                onDone={onDone}
                className="h-1 w-full"
              />
            ) : (
              <span
                className={cn(
                  "h-1 w-full rounded-full",
                  index < shown.step ? "bg-primary" : "bg-foreground/15"
                )}
              />
            )}
          </button>
        ))}
      </div>
      {/* One on another, so the page below never moves with a step's length. */}
      <div className="grid">
        {flows.map((flow, flowIndex) =>
          flow.steps.map((step, stepIndex) => (
            <div
              key={step.title}
              className={cn(
                "col-start-1 row-start-1 transition-opacity duration-300 motion-reduce:transition-none",
                (flowIndex !== shown.flow || stepIndex !== shown.step) &&
                  "invisible opacity-0"
              )}
            >
              <h3 className="text-xl font-bold tracking-tight text-balance">
                {t(step.title)}
              </h3>
              <p className="mt-1.5 leading-relaxed text-pretty text-muted-foreground">
                {t(step.body)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

/** The flow's place with its phone in front. */
function Stage({
  shown,
  paused,
  onPick,
  onPause,
}: Omit<PickerProps, "onDone"> & {
  readonly paused: boolean
  readonly onPause: () => void
}) {
  const { t, phone } = useSaleWays()
  const touchedAt = useRef(0)
  // A flow's screens load once it is up, or about to be: its last step has
  // the next flow's ready.
  const [opened, setOpened] = useState<ReadonlyArray<number>>([0])
  const opening = [shown.flow, nextShown(shown, stepCounts).flow].filter(
    (flow) => !opened.includes(flow)
  )
  if (opening.length > 0) setOpened([...opened, ...opening])
  const PauseOrPlay = paused ? PlayIcon : PauseIcon
  return (
    <div
      className="relative flex h-104 touch-pan-y items-center justify-center overflow-hidden rounded-4xl bg-muted sm:h-128 lg:h-150 lg:justify-end lg:pr-9"
      onTouchStart={(event) => {
        touchedAt.current = event.touches[0]?.clientX ?? 0
      }}
      onTouchEnd={(event) => {
        const moved =
          (event.changedTouches[0]?.clientX ?? 0) - touchedAt.current
        const step = shown.step + (moved < 0 ? 1 : -1)
        if (Math.abs(moved) > 40 && step in (flows[shown.flow]?.steps ?? [])) {
          onPick(shown.flow, step)
        }
      }}
    >
      {flows.map((flow, index) => (
        <img
          key={flow.id}
          src={flow.image}
          alt=""
          loading="lazy"
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none lg:inset-8 lg:h-[calc(100%-4rem)] lg:w-[54%] lg:rounded-3xl",
            index !== shown.flow && "opacity-0"
          )}
          style={{ objectPosition: flow.focus }}
        />
      ))}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/40 lg:hidden"
      />
      <div className="relative aspect-[1164/2044] w-54 sm:w-68 lg:w-64 xl:w-80">
        {flows.map((flow, flowIndex) =>
          opened.includes(flowIndex)
            ? flow.steps.map((step, stepIndex) => {
                const active =
                  flowIndex === shown.flow && stepIndex === shown.step
                return (
                  <div
                    key={step.title}
                    aria-hidden={!active}
                    className={cn("landing-screen", active && "is-active")}
                  >
                    <PhoneScreen
                      screen={step.screen}
                      frames={phone.frames[stepId(flow.id, stepIndex)] ?? []}
                    />
                  </div>
                )
              })
            : null
        )}
      </div>
      <button
        type="button"
        aria-label={t(paused ? "landing.flows.play" : "landing.flows.pause")}
        onClick={onPause}
        className="absolute right-3 bottom-3 flex size-11 cursor-pointer items-center justify-center rounded-full bg-background/90 shadow-md transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hidden lg:right-auto lg:bottom-12 lg:left-12"
      >
        <PauseOrPlay aria-hidden="true" className="size-4.5" />
      </button>
    </div>
  )
}

/**
 * The three ways of selling in one scene that needs no scrolling
 * (landing/0028): the flows to pick from, the steps of the one on show, and
 * a phone that acts them out one after another until the visitor takes over.
 */
export function LandingSaleWays({
  copy,
  phone,
}: {
  readonly copy: SaleWaysCopy
  readonly phone: SaleWaysPhone
}) {
  const t = (key: TranslationKey) => copy[key]
  const [shown, setShown] = useState<Shown>({ flow: 0, step: 0, chosen: false })
  const [paused, setPaused] = useState(false)
  // The first flow until hydrated; a `#flow-…` link then opens its own.
  const [hash] = useHash()
  useEffect(() => {
    const linked = flows.findIndex((flow) => hash === `#${flowAnchor(flow.id)}`)
    if (linked !== -1) setShown({ flow: linked, step: 0, chosen: true })
  }, [hash])
  const onPick = (flow: number, step: number) =>
    setShown({ flow, step, chosen: true })
  // A visitor at the scene sees the way on show again, not another one.
  const onDone = (attended: boolean) =>
    setShown((shown) => ({
      ...nextShown({ ...shown, chosen: shown.chosen || attended }, stepCounts),
      chosen: shown.chosen,
    }))

  return (
    <SaleWaysContext.Provider value={{ t, phone }}>
      <section className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        {flows.map((flow) => (
          <span
            key={flow.id}
            id={flowAnchor(flow.id)}
            className="absolute top-0 scroll-mt-4"
          />
        ))}
        <Reveal>
          <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
            {t("landing.flows.title")}
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
            {t("landing.flows.subtitle")}
          </p>
        </Reveal>
        <Scene
          className={cn(
            "landing-ways mt-10 grid gap-3 lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-12",
            paused && "is-paused"
          )}
        >
          <FlowSwitcher shown={shown} onPick={onPick} />
          <FlowList shown={shown} onPick={onPick} onDone={onDone} />
          <Stage
            shown={shown}
            paused={paused}
            onPick={onPick}
            onPause={() => setPaused((paused) => !paused)}
          />
          <StepCaption shown={shown} onPick={onPick} onDone={onDone} />
        </Scene>
      </section>
    </SaleWaysContext.Provider>
  )
}

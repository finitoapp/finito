"use client"

import { jsonCodec } from "@payky/core/zod-utils"
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  ChevronLeftIcon,
} from "lucide-react"
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react"
import { z } from "zod"
import { percent } from "@/features/landing/landing-parts.tsx"
import {
  type NativeWayIn,
  nativeLinkProps,
} from "@/features/landing/landing-ways-in.tsx"
import type { StartDevice } from "@/features/start/start-content.ts"
import {
  initialPaymentDemo,
  type PaymentDemo,
  type PaymentDemoAction,
  paidBackBox,
  paymentBackBox,
  paymentConfirmBox,
  paymentDemoReducer,
  paymentDemoStage,
  type ScreenBox,
  type StartSection,
  startSections,
} from "@/features/start/start-demo.ts"
import {
  boxStyle,
  buttonClassName,
  Hotspot,
  Phone,
  type PhoneShot,
  pageClassName,
} from "@/features/start/start-parts.tsx"
import { cn } from "@/lib/utils.ts"

/*
 * Getting started's islands (landing/0021): the server renders the page in
 * its language and hands each island the strings and screens it shows. They
 * share one state, the sections done and each section's player, so the
 * server's markup stays between them.
 */

// A device's own record of the sections ticked off: harmless to lose, never
// synced, so plain storage (AGENTS.md).
const progressStorageKey = "payky.startProgress"
const ProgressJson = jsonCodec(z.array(z.enum(startSections)))

interface StartState {
  readonly done: ReadonlyArray<StartSection>
  readonly mark: (section: StartSection, done: boolean) => void
  readonly device: StartDevice
  readonly setDevice: (device: StartDevice) => void
  /** The setup step shown, and the phone it shows on. */
  readonly step: number
  readonly showStep: (index: number) => void
  readonly setupPhone: RefObject<HTMLDivElement | null>
  readonly demo: PaymentDemo
  readonly dispatch: (action: PaymentDemoAction) => void
  /** The demo's amount, which Pay takes on to the payment. */
  readonly amount: string
  readonly stage: 0 | 1 | 2 | 3
}

const StartContext = createContext<StartState | null>(null)

const useStart = (): StartState => {
  const state = useContext(StartContext)
  if (state === null) throw new Error("Outside getting started.")
  return state
}

/** The page's state, around the server's markup and its islands. */
export function StartProvider({
  amount,
  children,
}: {
  readonly amount: string
  readonly children: ReactNode
}) {
  const [done, setDone] = useState<ReadonlyArray<StartSection>>([])
  // Read once hydrated, so the prerendered page and the first render agree
  // (landing/0002).
  useEffect(() => {
    try {
      const stored = localStorage.getItem(progressStorageKey)
      if (stored === null) return
      const parsed = z.safeDecode(ProgressJson, stored)
      if (parsed.success) setDone(parsed.data)
    } catch {
      // Storage blocked: the page starts with nothing ticked off.
    }
  }, [])
  const mark = (section: StartSection, value: boolean) => {
    const next = startSections.filter((other) =>
      other === section ? value : done.includes(other)
    )
    setDone(next)
    try {
      localStorage.setItem(progressStorageKey, z.encode(ProgressJson, next))
    } catch {
      // Storage blocked: the ticks last until the page is left.
    }
  }
  const [device, setDevice] = useState<StartDevice>("android")
  const [step, setStep] = useState(0)
  const setupPhone = useRef<HTMLDivElement>(null)
  // On a phone the screenshot sits below the steps, out of sight.
  const showStep = (index: number) => {
    setStep(index)
    setupPhone.current?.scrollIntoView({ block: "nearest" })
  }
  const [demo, dispatch] = useReducer(paymentDemoReducer, initialPaymentDemo)
  return (
    <StartContext.Provider
      value={{
        done,
        mark,
        device,
        setDevice,
        step,
        showStep,
        setupPhone,
        demo,
        dispatch,
        amount,
        stage: paymentDemoStage(demo, amount),
      }}
    >
      {children}
    </StartContext.Provider>
  )
}

/** The sections in order, each ticked off once done, and how far the visitor is. */
export function StartSectionsNav({
  label,
  names,
  counts,
}: {
  readonly label: string
  /** Each section's name, in order. */
  readonly names: ReadonlyArray<string>
  /** How far the visitor is, by the number of sections done. */
  readonly counts: ReadonlyArray<string>
}) {
  const { done } = useStart()
  const count = done.length
  return (
    <nav
      aria-label={label}
      className="sticky top-16 z-40 border-b border-border/70 bg-background/95 backdrop-blur-md"
    >
      <div
        className={cn(
          pageClassName,
          "flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5"
        )}
      >
        <ol className="flex flex-wrap items-center gap-1.5">
          {startSections.map((section, index) => {
            const isDone = done.includes(section)
            return (
              <li key={section} className="flex items-center gap-1.5">
                {index === 0 ? null : (
                  <span aria-hidden="true" className="h-0.5 w-3 bg-border" />
                )}
                <a
                  href={`#${section}`}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full p-1.5 text-sm font-bold transition-colors hover:bg-muted sm:pr-3.5",
                    isDone && "bg-card ring-1 ring-border ring-inset"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-xs font-extrabold",
                      isDone
                        ? "bg-foreground text-primary"
                        : "ring-[1.5px] ring-border ring-inset"
                    )}
                  >
                    {isDone ? (
                      <CheckIcon aria-hidden="true" className="size-3.5" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="sr-only sm:not-sr-only">{names[index]}</span>
                </a>
              </li>
            )
          })}
        </ol>
        <span className="ml-auto flex items-center gap-2.5 text-sm font-bold">
          <span
            aria-hidden="true"
            className="h-2 w-24 overflow-hidden rounded-full bg-muted sm:w-28"
          >
            <span
              className="block h-full rounded-full bg-primary transition-[width] duration-300"
              style={{
                width: percent((count / startSections.length) * 100),
              }}
            />
          </span>
          <span aria-live="polite">{counts[count]}</span>
        </span>
      </div>
    </nav>
  )
}

/** A section's number, a tick once it is done. */
export function StartSectionMark({
  section,
  number,
  className,
}: {
  readonly section: StartSection
  readonly number: number
  readonly className?: string
}) {
  const done = useStart().done.includes(section)
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-extrabold",
        done
          ? "bg-foreground text-primary"
          : "bg-primary text-primary-foreground",
        className
      )}
    >
      {done ? <CheckIcon aria-hidden="true" className="size-[55%]" /> : number}
    </span>
  )
}

/** "Done" for a section, and the way on to the next one. */
export function StartDoneRow({
  section,
  markDone,
  marked,
  next,
}: {
  readonly section: StartSection
  readonly markDone: string
  readonly marked: string
  readonly next?: { readonly href: string; readonly label: string }
}) {
  const progress = useStart()
  const done = progress.done.includes(section)
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border/70 pt-5">
      <button
        type="button"
        aria-pressed={done}
        onClick={() => progress.mark(section, !done)}
        className={cn(
          "inline-flex h-12 items-center gap-2.5 rounded-full pr-5 pl-3 font-bold ring-[1.5px] ring-inset transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground",
          done
            ? "bg-foreground text-background ring-foreground"
            : "bg-card ring-border hover:bg-muted"
        )}
      >
        <span
          className={cn(
            "flex size-[22px] items-center justify-center rounded-[7px] ring-[1.5px] ring-inset",
            done
              ? "bg-primary text-primary-foreground ring-primary"
              : "ring-muted-foreground/60"
          )}
        >
          {done ? <CheckIcon aria-hidden="true" className="size-3.5" /> : null}
        </span>
        {done ? marked : markDone}
      </button>
      {next === undefined ? null : (
        <a
          href={next.href}
          className="inline-flex items-center gap-1.5 font-bold text-(--landing-ink) hover:underline"
        >
          {next.label}
          <ArrowDownIcon aria-hidden="true" className="size-4" />
        </a>
      )}
    </div>
  )
}

const devices = [
  "android",
  "ios",
  "pc",
] as const satisfies ReadonlyArray<StartDevice>

/** The switch between the devices to install on. */
export function StartDevicePicker({
  label,
  names,
}: {
  readonly label: string
  readonly names: Readonly<Record<StartDevice, string>>
}) {
  const { device, setDevice } = useStart()
  return (
    <fieldset
      aria-label={label}
      className="flex flex-wrap gap-1.5 self-start rounded-[26px] bg-muted p-[5px]"
    >
      {devices.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === device}
          onClick={() => setDevice(option)}
          className={cn(
            "h-11 rounded-full px-[18px] text-[15px] font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground",
            option === device
              ? "bg-card text-foreground shadow-[0_1px_3px_rgb(38_43_54/0.18)]"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {names[option]}
        </button>
      ))}
    </fieldset>
  )
}

/** What the server rendered for the device chosen. */
export function StartForDevice({
  nodes,
}: {
  readonly nodes: Readonly<Record<StartDevice, ReactNode>>
}) {
  return nodes[useStart().device]
}

/** The chosen device's one action: the store on Android, the web app elsewhere. */
export function StartInstallAction({
  native,
  web,
  labels,
}: {
  /** The first place the native app comes from (landing/0016). */
  readonly native?: NativeWayIn
  readonly web: string
  readonly labels: Readonly<Record<StartDevice, string>>
}) {
  const { device } = useStart()
  const action =
    device === "android" && native !== undefined
      ? nativeLinkProps(native)
      : { href: web }
  return (
    <a
      {...action}
      className={cn(
        buttonClassName,
        "bg-foreground text-background hover:bg-foreground/90"
      )}
    >
      {labels[device]}
      <ArrowUpRightIcon aria-hidden="true" className="size-[18px]" />
    </a>
  )
}

/** The setup step's screen, where to tap on it, and the badge once set up. */
export function StartSetupPhone({
  shots,
  targets,
  finished,
  hint,
}: {
  readonly shots: ReadonlyArray<PhoneShot>
  /** Each step's places to tap. */
  readonly targets: ReadonlyArray<ReadonlyArray<ScreenBox>>
  readonly finished: string
  readonly hint: string
}) {
  const { step, setupPhone } = useStart()
  return (
    <div ref={setupPhone} className="flex w-full flex-col items-center gap-4">
      <Phone shots={shots} shown={step}>
        {targets[step]?.map((target) => (
          <Hotspot key={`${target.left} ${target.top}`} box={target} />
        ))}
        {step === shots.length - 1 ? (
          <span className="absolute top-[14%] left-1/2 flex -translate-x-1/2 items-center gap-[2cqw] rounded-full bg-primary px-[5cqw] py-[3cqw] text-[5cqw] font-extrabold whitespace-nowrap text-primary-foreground shadow-[0_12px_30px_rgb(0_0_0/0.45)]">
            <CheckIcon aria-hidden="true" className="size-[5.5cqw]" />
            {finished}
          </span>
        ) : null}
      </Phone>
      <span className="text-sm font-medium text-muted-foreground">{hint}</span>
    </div>
  )
}

/** Setting up the business, screen by screen, and the way through them. */
export function StartSetupSteps({
  steps,
  back,
  next,
  finish,
}: {
  readonly steps: ReadonlyArray<{
    readonly key: string
    readonly text: ReactNode
    readonly detail: ReactNode
    readonly badge?: string
  }>
  readonly back: string
  readonly next: string
  readonly finish: string
}) {
  const { step: current, showStep, mark } = useStart()
  const last = steps.length - 1
  return (
    <>
      <ol className="flex flex-col gap-0.5">
        {steps.map((item, index) => {
          const active = index === current
          const past = index < current
          return (
            <li key={item.key}>
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => showStep(index)}
                className={cn(
                  "flex w-full items-start gap-3.5 rounded-[18px] px-4 py-3 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                  active ? "bg-accent" : "hover:bg-card"
                )}
              >
                <span
                  className={cn(
                    "flex size-[34px] shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold",
                    active
                      ? "bg-primary text-primary-foreground"
                      : past
                        ? "bg-foreground text-primary"
                        : "bg-card ring-[1.5px] ring-border ring-inset"
                  )}
                >
                  {past ? (
                    <CheckIcon aria-hidden="true" className="size-4" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="flex min-w-0 flex-col gap-2 pt-1">
                  <span
                    className={cn(
                      "text-lg leading-snug",
                      active ? "font-extrabold" : "font-semibold",
                      !active && !past && "text-muted-foreground"
                    )}
                  >
                    {item.text}
                    {item.badge === undefined ? null : (
                      <span className="ml-2 inline-block rounded-full bg-card px-2.5 align-[2px] text-[13px] font-bold text-muted-foreground ring-1 ring-border ring-inset">
                        {item.badge}
                      </span>
                    )}
                  </span>
                  {active ? (
                    <span className="text-base leading-relaxed font-medium text-pretty text-muted-foreground">
                      {item.detail}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2.5 px-4">
        <button
          type="button"
          disabled={current === 0}
          onClick={() => showStep(current - 1)}
          className={cn(
            buttonClassName,
            "bg-card ring-[1.5px] ring-border ring-inset hover:bg-muted"
          )}
        >
          {back}
        </button>
        {current === last ? (
          <button
            type="button"
            onClick={() => {
              mark("podnik", true)
              document.getElementById("platba")?.scrollIntoView()
            }}
            className={cn(
              buttonClassName,
              "bg-foreground text-background hover:bg-foreground/90"
            )}
          >
            {finish}
            <ArrowDownIcon aria-hidden="true" className="size-[18px]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => showStep(current + 1)}
            className={cn(
              buttonClassName,
              "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {next}
            <ArrowRightIcon aria-hidden="true" className="size-[18px]" />
          </button>
        )}
      </div>
    </>
  )
}

const keypadKeys = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "decimal",
  "0",
  "delete",
] as const

/** The first payment, tried on a phone that plays the app, and what the bubble over it says. */
export function StartPaymentPhone({
  shots,
  coach,
  nudge,
  currency,
  currencyFirst,
  decimalSeparator,
  labels,
}: {
  /** The keypad's, the payment's and the paid screen. */
  readonly shots: readonly [PhoneShot, PhoneShot, PhoneShot]
  readonly coach: readonly [string, string, string, string]
  readonly nudge: string
  readonly currency: string
  readonly currencyFirst: boolean
  readonly decimalSeparator: string
  /** The demo's controls, the app's own labels where the app shows them. */
  readonly labels: {
    readonly deleteKey: string
    readonly decimalKey: string
    readonly pay: string
    readonly back: string
    readonly paid: string
    readonly paidBack: string
  }
}) {
  const { demo, dispatch, amount: demoAmount, stage, mark } = useStart()
  const shown = { keypad: 0, payment: 1, paid: 2 }[demo.screen]
  const amount = demo.amount === "" ? "0" : demo.amount
  const currencyMark = (
    <span className="text-[4.8cqw] font-semibold">{currency}</span>
  )
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <p
        role="status"
        className="relative flex min-h-16 w-full max-w-[19rem] items-center rounded-[18px] bg-foreground px-[18px] py-3 text-[15px] leading-snug font-bold text-background"
      >
        {demo.nudged ? nudge : coach[stage]}
        <span
          aria-hidden="true"
          className="absolute -bottom-[7px] left-1/2 size-3.5 -ml-[7px] rotate-45 bg-foreground"
        />
      </p>
      <Phone shots={shots} shown={shown}>
        {demo.screen === "keypad" ? (
          <>
            <span className="absolute inset-x-0 top-[11%] bottom-[2.6%] bg-[#f3f2ee] dark:bg-[#0a0b0d]" />
            <p className="absolute inset-x-0 top-[21%] flex h-[13%] items-center justify-center gap-[2cqw]">
              {currencyFirst ? currencyMark : null}
              <span className="text-[14cqw] font-bold tracking-[-0.02em]">
                {amount}
              </span>
              {currencyFirst ? null : currencyMark}
            </p>
            <div className="absolute top-[43.9%] left-[7%] grid h-[34.9%] w-[86%] grid-cols-3 grid-rows-4">
              {keypadKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-label={
                    key === "delete"
                      ? labels.deleteKey
                      : key === "decimal"
                        ? labels.decimalKey
                        : undefined
                  }
                  onClick={() =>
                    dispatch(
                      key === "delete"
                        ? { type: "delete" }
                        : {
                            type: "key",
                            key: key === "decimal" ? decimalSeparator : key,
                          }
                    )
                  }
                  className="group flex items-center justify-center text-[7.4cqw] font-medium focus-visible:outline-none"
                >
                  <span className="flex h-[78%] w-full items-center justify-center rounded-full transition-colors group-hover:bg-[#ebeae8] group-focus-visible:ring-2 group-focus-visible:ring-foreground group-active:bg-[#dedddb] dark:group-hover:bg-[#1c1d20] dark:group-active:bg-[#2a2c31]">
                    {key === "delete" ? (
                      <ChevronLeftIcon
                        aria-hidden="true"
                        className="size-[6.5cqw]"
                      />
                    ) : key === "decimal" ? (
                      decimalSeparator
                    ) : (
                      key
                    )}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: "pay", amount: demoAmount })}
              className="absolute top-[91%] left-[6.9%] h-[5.6%] w-[86.2%] rounded-full bg-[#f9c52b] text-[4.4cqw] font-semibold text-[#111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              {labels.pay}
            </button>
            {stage === 1 ? (
              <Hotspot
                box={{ left: 5.9, top: 90.2, width: 88.2, height: 7.2 }}
                className="rounded-full"
              />
            ) : null}
          </>
        ) : demo.screen === "payment" ? (
          <>
            <button
              type="button"
              aria-label={labels.back}
              onClick={() => dispatch({ type: "back" })}
              className="absolute rounded-xl focus-visible:outline-2 focus-visible:outline-foreground"
              style={boxStyle(paymentBackBox)}
            />
            <button
              type="button"
              aria-label={labels.paid}
              onClick={() => {
                dispatch({ type: "confirm" })
                mark("platba", true)
              }}
              className="absolute rounded-[14px] focus-visible:outline-2 focus-visible:outline-foreground"
              style={boxStyle(paymentConfirmBox)}
            >
              <span aria-hidden="true" className="landing-hotspot inset-0" />
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-label={labels.paidBack}
            onClick={() => dispatch({ type: "reset" })}
            className="absolute rounded-xl focus-visible:outline-2 focus-visible:outline-foreground"
            style={boxStyle(paidBackBox)}
          />
        )}
      </Phone>
    </div>
  )
}

/** The demo's three tasks, the one at hand marked. */
export function StartPaymentTasks({
  tasks,
}: {
  readonly tasks: ReadonlyArray<{
    readonly key: string
    readonly text: ReactNode
  }>
}) {
  const { stage } = useStart()
  return (
    <ol className="flex flex-col gap-0.5">
      {tasks.map((task, index) => {
        const active = index === stage
        const past = index < stage
        return (
          <li
            key={task.key}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-3.5 rounded-[18px] px-4 py-3",
              active && "bg-accent"
            )}
          >
            <span
              className={cn(
                "flex size-[34px] shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold",
                active
                  ? "bg-primary text-primary-foreground"
                  : past
                    ? "bg-foreground text-primary"
                    : "bg-card ring-[1.5px] ring-border ring-inset"
              )}
            >
              {past ? (
                <CheckIcon aria-hidden="true" className="size-4" />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                "text-lg leading-snug",
                active ? "font-extrabold" : "font-semibold",
                !active && !past && "text-muted-foreground"
              )}
            >
              {task.text}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Once the demo is paid: what it shows, and trying it again. */
export function StartPaymentPaid({
  title,
  body,
  again,
}: {
  readonly title: string
  readonly body: string
  readonly again: string
}) {
  const { stage, dispatch } = useStart()
  return stage === 3 ? (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] bg-foreground px-5 py-4 text-background">
      <span className="flex flex-[1_1_16rem] flex-col gap-1">
        <b className="text-lg">{title}</b>
        <span className="text-[15px] opacity-80">{body}</span>
      </span>
      <button
        type="button"
        onClick={() => dispatch({ type: "reset" })}
        className={cn(
          buttonClassName,
          "h-11 ring-[1.5px] ring-background/40 ring-inset hover:bg-background/10"
        )}
      >
        {again}
      </button>
    </div>
  ) : null
}

/** The closing words, by how many sections are done. */
export function StartFinishHeading({
  titleDone,
  titleOpen,
  textDone,
  textOpen,
}: {
  readonly titleDone: string
  readonly titleOpen: string
  readonly textDone: string
  /** By the number of sections done, all but the last. */
  readonly textOpen: ReadonlyArray<string>
}) {
  const count = useStart().done.length
  const allDone = count === startSections.length
  return (
    <div className="flex max-w-2xl flex-col gap-2.5">
      <h2
        id="hotovo-title"
        className="text-4xl leading-[1.1] font-extrabold tracking-[-0.025em] text-balance sm:text-[2.5rem]"
      >
        {allDone ? titleDone : titleOpen}
      </h2>
      <p className="text-lg leading-relaxed text-pretty opacity-80">
        {allDone ? textDone : textOpen[count]}
      </p>
    </div>
  )
}

import { jsonCodec } from "@payky/core/zod-utils"
import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import {
  frameHeight,
  frameScreenCornerRadius,
  frameScreenHeight,
  frameScreenLeft,
  frameScreenTop,
  frameScreenWidth,
  frameWidth,
} from "@payky/doc-mockups/phone-frame-geometry"
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BanknoteIcon,
  BookmarkIcon,
  CheckIcon,
  ChevronLeftIcon,
  ClockIcon,
  CopyIcon,
  LandmarkIcon,
  LockIcon,
  MonitorDownIcon,
  SquarePlusIcon,
  TriangleAlertIcon,
} from "lucide-react"
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react"
import { z } from "zod"
import {
  landingAppEntryUrl,
  landingPaths,
  landingSite,
  landingStartPaths,
} from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import { appTexts } from "@/features/help/help-guide.ts"
import {
  helpGuidePaths,
  helpIndexPaths,
  helpShotUrl,
} from "@/features/help/help-guides.ts"
import { HelpText } from "@/features/help/help-pages.tsx"
import { LandingShell } from "@/features/landing/landing-page.tsx"
import { percent } from "@/features/landing/landing-parts.tsx"
import { useLandingTranslation } from "@/features/landing/landing-translation.ts"
import {
  nativeLinkProps,
  nativeOptions,
} from "@/features/landing/landing-ways-in.tsx"
import {
  paidBackBox,
  paymentBackBox,
  paymentConfirmBox,
  type ScreenBox,
  type StartContent,
  type StartDevice,
  type StartSection,
  startContent,
  startSections,
} from "@/features/start/start-content.ts"
import {
  initialPaymentDemo,
  paymentDemoReducer,
  paymentDemoStage,
} from "@/features/start/start-demo.ts"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

function useContent(): StartContent {
  return startContent[useLandingTranslation().language]
}

function useFill(): (text: string) => string {
  const { language } = useLandingTranslation()
  return (text) => fillLandingCopy(landingSite, language, text)
}

/** An app label inside the page's sentences, as the yellow the app shows it in. */
const labelClassName =
  "rounded-md bg-primary px-1.5 font-bold whitespace-nowrap text-primary-foreground"

function Text({ text }: { readonly text: string }) {
  return <HelpText text={text} labelClassName={labelClassName} />
}

// A device's own record of the sections ticked off: harmless to lose, never
// synced, so plain storage (AGENTS.md).
const progressStorageKey = "payky.startProgress"
const ProgressJson = jsonCodec(z.array(z.enum(startSections)))

interface Progress {
  readonly done: ReadonlyArray<StartSection>
  readonly mark: (section: StartSection, done: boolean) => void
}

function useProgress(): Progress {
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
  return { done, mark }
}

const boxStyle = (box: ScreenBox): CSSProperties => ({
  left: percent(box.left),
  top: percent(box.top),
  width: percent(box.width),
  height: percent(box.height),
})

/** The phone frame's screen inside a documentation mockup, its corners rounded as the frame's. */
const screenStyle: CSSProperties = {
  left: percent((frameScreenLeft / frameWidth) * 100),
  top: percent((frameScreenTop / frameHeight) * 100),
  width: percent((frameScreenWidth / frameWidth) * 100),
  height: percent((frameScreenHeight / frameHeight) * 100),
  borderRadius: `${percent((frameScreenCornerRadius / frameScreenWidth) * 100)} / ${percent((frameScreenCornerRadius / frameScreenHeight) * 100)}`,
}

/**
 * The app's screens as its documentation captures them, phone-framed, one
 * shown at a time, and what is drawn over the screen: places to tap and the
 * demo's controls, laid out in percent of the screen and sized in `cqw`.
 */
function Phone({
  shots,
  shown,
  className,
  children,
}: {
  readonly shots: ReadonlyArray<{
    readonly name: ShotName
    readonly alt: string
  }>
  readonly shown: number
  readonly className?: string
  readonly children?: ReactNode
}) {
  const { language } = useLandingTranslation()
  const fill = useFill()
  return (
    <div
      className={cn(
        "relative mx-auto aspect-[1164/2044] w-full max-w-[22rem]",
        className
      )}
    >
      {shots.map((shot, index) => (
        <img
          key={shot.name}
          src={helpShotUrl(language, shot.name)}
          alt={index === shown ? fill(shot.alt) : ""}
          aria-hidden={index === shown ? undefined : true}
          width={frameWidth}
          height={frameHeight}
          decoding="async"
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-300 motion-reduce:transition-none",
            index === shown ? "opacity-100" : "opacity-0"
          )}
        />
      ))}
      <div className="@container absolute overflow-hidden" style={screenStyle}>
        {children}
      </div>
    </div>
  )
}

function Hotspot({
  box,
  className,
}: {
  readonly box: ScreenBox
  readonly className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("landing-hotspot", className)}
      style={boxStyle(box)}
    />
  )
}

const pageClassName = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"

const buttonClassName =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:pointer-events-none disabled:opacity-40"

function Hero() {
  const content = useContent()
  const fill = useFill()
  return (
    <section className="bg-accent/50">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-4 pt-14 pb-12 text-center sm:px-6 sm:pt-16 sm:pb-14">
        <span className="text-[13px] font-extrabold tracking-[0.06em] text-(--landing-ink) uppercase">
          {content.eyebrow}
        </span>
        <h1 className="text-5xl leading-[1.03] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl">
          {content.title}
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-[19px]">
          {content.lead}
        </p>
        <div className="mt-1 flex flex-wrap justify-center gap-2.5">
          <a
            href="#instalace"
            className={cn(
              buttonClassName,
              "bg-foreground text-background hover:bg-foreground/90"
            )}
          >
            {content.begin}
            <ArrowDownIcon aria-hidden="true" className="size-[18px]" />
          </a>
          <a
            href="#podnik"
            className={cn(
              buttonClassName,
              "bg-card ring-[1.5px] ring-border ring-inset hover:bg-muted"
            )}
          >
            {fill(content.haveApp)}
          </a>
        </div>
      </div>
    </section>
  )
}

function SectionMark({
  number,
  done,
  className,
}: {
  readonly number: number
  readonly done: boolean
  readonly className?: string
}) {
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

/** The sections in order, each ticked off once done, and how far the visitor is. */
function SectionsNav({ progress }: { readonly progress: Progress }) {
  const content = useContent()
  const names = [
    content.install.name,
    content.setup.name,
    content.payment.name,
    content.backup.name,
  ]
  const count = progress.done.length
  return (
    <nav
      aria-label={content.sectionsLabel}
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
            const done = progress.done.includes(section)
            return (
              <li key={section} className="flex items-center gap-1.5">
                {index === 0 ? null : (
                  <span aria-hidden="true" className="h-0.5 w-3 bg-border" />
                )}
                <a
                  href={`#${section}`}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full p-1.5 text-sm font-bold transition-colors hover:bg-muted sm:pr-3.5",
                    done && "bg-card ring-1 ring-border ring-inset"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-xs font-extrabold",
                      done
                        ? "bg-foreground text-primary"
                        : "ring-[1.5px] ring-border ring-inset"
                    )}
                  >
                    {done ? (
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
          <span aria-live="polite">
            {count === startSections.length
              ? content.allDone
              : content.progress(count, startSections.length)}
          </span>
        </span>
      </div>
    </nav>
  )
}

function Section({
  id,
  number,
  done,
  time,
  chips,
  title,
  muted = false,
  children,
  visual,
}: {
  readonly id: StartSection
  readonly number: number
  readonly done: boolean
  readonly time: string
  readonly chips?: ReactNode
  readonly title: string
  readonly muted?: boolean
  readonly children: ReactNode
  readonly visual: ReactNode
}) {
  const fill = useFill()
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        "scroll-mt-32",
        muted && "border-y border-border/70 bg-muted/40"
      )}
    >
      <div
        className={cn(
          pageClassName,
          "grid items-start gap-x-16 gap-y-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_24rem]"
        )}
      >
        <div className="flex max-w-xl min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
            <SectionMark
              number={number}
              done={done}
              className="size-12 text-xl"
            />
            <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full bg-muted px-3 text-[13px] font-bold text-muted-foreground">
              <ClockIcon aria-hidden="true" className="size-[15px]" />
              {time}
            </span>
            {chips}
          </div>
          <h2
            id={`${id}-title`}
            className="text-4xl leading-[1.1] font-extrabold tracking-[-0.025em] text-balance sm:text-[2.5rem]"
          >
            {fill(title)}
          </h2>
          {children}
        </div>
        <div className="flex w-full justify-center">{visual}</div>
      </div>
    </section>
  )
}

/** "Done" for a section, and the way on to the next one. */
function DoneRow({
  section,
  progress,
  next,
}: {
  readonly section: StartSection
  readonly progress: Progress
  readonly next?: { readonly href: string; readonly label: string }
}) {
  const content = useContent()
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
        {done ? content.marked : content.markDone}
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

function NumberedSteps({ steps }: { readonly steps: ReadonlyArray<string> }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => (
        <li
          key={step}
          className="flex items-baseline gap-3 text-lg leading-normal"
        >
          <span className="flex size-[26px] shrink-0 translate-y-1 items-center justify-center rounded-full bg-card text-[13px] font-extrabold text-muted-foreground ring-[1.5px] ring-border ring-inset">
            {index + 1}
          </span>
          <span>
            <Text text={step} />
          </span>
        </li>
      ))}
    </ol>
  )
}

const devices = [
  "android",
  "ios",
  "pc",
] as const satisfies ReadonlyArray<StartDevice>

function InstallVisual({ device }: { readonly device: StartDevice }) {
  const { language } = useLandingTranslation()
  const content = useContent()
  const fill = useFill()
  if (device === "pc") {
    return (
      <div className="w-full max-w-[26rem] overflow-hidden rounded-2xl bg-card shadow-[0_30px_60px_-24px_rgb(23_25_28/0.45)] ring-1 ring-border">
        <div className="flex h-11 items-center gap-3 border-b border-border bg-muted px-3">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
          </span>
          <span className="relative flex h-7 flex-1 items-center gap-1.5 rounded-full bg-card pr-1.5 pl-3 text-[13px] font-semibold">
            <LockIcon
              aria-hidden="true"
              className="size-3 text-muted-foreground"
            />
            {fill("{appHost}")}
            <span className="relative ml-auto flex size-6 items-center justify-center">
              <MonitorDownIcon aria-hidden="true" className="size-4" />
              <Hotspot
                box={{ left: -20, top: -20, width: 140, height: 140 }}
                className="rounded-[10px]"
              />
            </span>
          </span>
        </div>
        <div className="flex h-60 flex-col items-center justify-center gap-2.5 bg-[#0a0b0d] text-white">
          <img src="/landing/pwa-icon.svg" alt="" className="size-14" />
          <b className="text-lg">{fill("{appName}")}</b>
          <span className="text-[13px] text-white/65">
            {appTexts(language)("onboarding.welcome.tagline")}
          </span>
        </div>
      </div>
    )
  }
  return (
    <Phone
      shots={[{ name: "welcome", alt: content.install.androidAlt }]}
      shown={0}
      className="max-w-[18rem]"
    >
      {device === "ios" ? (
        <>
          <span className="absolute inset-0 bg-black/45" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-[2cqw] rounded-t-[6cqw] bg-[#f2f2f4] px-[4cqw] pt-[3cqw] pb-[7cqw] text-[4.4cqw] font-semibold text-[#1c1c1e]">
            <span className="mx-auto mb-[1.5cqw] h-[1.4cqw] w-[12cqw] rounded-full bg-[#c7c7cc]" />
            {content.install.shareSheet.map((label, index) => {
              const Icon =
                [CopyIcon, BookmarkIcon, SquarePlusIcon][index] ?? CopyIcon
              return (
                <span
                  key={label}
                  className={cn(
                    "relative flex h-[13cqw] items-center justify-between rounded-[3.5cqw] bg-white px-[4cqw]",
                    index === 2 && "font-extrabold"
                  )}
                >
                  {label}
                  <Icon
                    aria-hidden="true"
                    className="size-[5.5cqw] text-[#8e8e93]"
                  />
                  {index === 2 ? (
                    <Hotspot
                      box={{ left: -2, top: -8, width: 104, height: 116 }}
                    />
                  ) : null}
                </span>
              )
            })}
            <span className="mt-[1.5cqw] flex h-[10cqw] items-center justify-center gap-[1.5cqw] rounded-[3cqw] bg-[#e5e5ea] text-[3.8cqw] text-[#3a3a3c]">
              <LockIcon aria-hidden="true" className="size-[3.8cqw]" />
              {fill("{appHost}")}
            </span>
          </div>
        </>
      ) : null}
    </Phone>
  )
}

function Install({ progress }: { readonly progress: Progress }) {
  const { language } = useLandingTranslation()
  const content = useContent()
  const fill = useFill()
  const [device, setDevice] = useState<StartDevice>("android")
  const chosen = content.install.devices[device]
  const [store] = nativeOptions
  const action =
    device === "android" && store !== undefined
      ? nativeLinkProps(store)
      : { href: landingAppEntryUrl(language) }
  return (
    <Section
      id="instalace"
      number={1}
      done={progress.done.includes("instalace")}
      time={content.install.time}
      title={content.install.title}
      visual={
        <div className="flex w-full items-center lg:min-h-[32rem] justify-center">
          <InstallVisual device={device} />
        </div>
      }
    >
      <p className="text-lg leading-relaxed text-muted-foreground">
        {content.install.question}
      </p>
      <fieldset
        aria-label={content.install.devicesLabel}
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
            {content.install.devices[option].name}
          </button>
        ))}
      </fieldset>
      <NumberedSteps steps={chosen.steps} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <a
          {...action}
          className={cn(
            buttonClassName,
            "bg-foreground text-background hover:bg-foreground/90"
          )}
        >
          {fill(chosen.action)}
          <ArrowUpRightIcon aria-hidden="true" className="size-[18px]" />
        </a>
        <span className="text-sm font-semibold text-muted-foreground">
          {content.install.sameAccount}{" "}
          <a
            href={helpGuidePaths("instalace")[language]}
            className="text-(--landing-ink) hover:underline"
          >
            {content.install.otherWays}
          </a>
        </span>
      </div>
      <DoneRow
        section="instalace"
        progress={progress}
        next={{ href: "#podnik", label: content.nextSection.instalace }}
      />
    </Section>
  )
}

/** Setting up the business, screen by screen, each with where to tap. */
function Setup({ progress }: { readonly progress: Progress }) {
  const content = useContent()
  const { steps } = content.setup
  const [current, setCurrent] = useState(0)
  const phone = useRef<HTMLDivElement>(null)
  // On a phone the screenshot sits below the steps, out of sight.
  const show = (index: number) => {
    setCurrent(index)
    phone.current?.scrollIntoView({ block: "nearest" })
  }
  const last = steps.length - 1
  const step = steps[current]
  return (
    <Section
      id="podnik"
      number={2}
      done={progress.done.includes("podnik")}
      time={content.setup.time}
      title={content.setup.title}
      muted
      visual={
        <div ref={phone} className="flex w-full flex-col items-center gap-4">
          <Phone
            shots={steps.map((item) => ({ name: item.shot, alt: item.alt }))}
            shown={current}
          >
            {step?.targets.map((target) => (
              <Hotspot key={`${target.left} ${target.top}`} box={target} />
            ))}
            {current === last ? (
              <span className="absolute top-[14%] left-1/2 flex -translate-x-1/2 items-center gap-[2cqw] rounded-full bg-primary px-[5cqw] py-[3cqw] text-[5cqw] font-extrabold whitespace-nowrap text-primary-foreground shadow-[0_12px_30px_rgb(0_0_0/0.45)]">
                <CheckIcon aria-hidden="true" className="size-[5.5cqw]" />
                {content.setup.finished}
              </span>
            ) : null}
          </Phone>
          <span className="text-sm font-medium text-muted-foreground">
            {content.setup.hint}
          </span>
        </div>
      }
    >
      <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
        {content.setup.lead}
      </p>
      <ol className="flex flex-col gap-0.5">
        {steps.map((item, index) => {
          const active = index === current
          const past = index < current
          return (
            <li key={item.shot}>
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => show(index)}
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
                    <Text text={item.text} />
                    {item.badge === undefined ? null : (
                      <span className="ml-2 inline-block rounded-full bg-card px-2.5 align-[2px] text-[13px] font-bold text-muted-foreground ring-1 ring-border ring-inset">
                        {item.badge}
                      </span>
                    )}
                  </span>
                  {active ? (
                    <span className="text-base leading-relaxed font-medium text-pretty text-muted-foreground">
                      <Text text={item.detail} />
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
          onClick={() => show(current - 1)}
          className={cn(
            buttonClassName,
            "bg-card ring-[1.5px] ring-border ring-inset hover:bg-muted"
          )}
        >
          {content.setup.back}
        </button>
        {current === last ? (
          <button
            type="button"
            onClick={() => {
              progress.mark("podnik", true)
              document.getElementById("platba")?.scrollIntoView()
            }}
            className={cn(
              buttonClassName,
              "bg-foreground text-background hover:bg-foreground/90"
            )}
          >
            {content.setup.finish}
            <ArrowDownIcon aria-hidden="true" className="size-[18px]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => show(current + 1)}
            className={cn(
              buttonClassName,
              "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {content.setup.next}
            <ArrowRightIcon aria-hidden="true" className="size-[18px]" />
          </button>
        )}
      </div>
    </Section>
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

/** The first payment, tried on a phone that plays the app. */
function Payment({ progress }: { readonly progress: Progress }) {
  const { language } = useLandingTranslation()
  const content = useContent()
  const { payment } = content
  const [demo, dispatch] = useReducer(paymentDemoReducer, initialPaymentDemo)
  const stage = paymentDemoStage(demo, payment.amount)
  const shown = { keypad: 0, payment: 1, paid: 2 }[demo.screen]
  const amount = demo.amount === "" ? "0" : demo.amount
  const currency = (
    <span className="text-[4.8cqw] font-semibold">{payment.currency}</span>
  )
  return (
    <Section
      id="platba"
      number={3}
      done={progress.done.includes("platba")}
      time={payment.time}
      title={payment.title}
      chips={
        <span className="inline-flex h-[30px] items-center rounded-full bg-accent px-3 text-[13px] font-extrabold text-(--landing-ink)">
          {payment.tryIt}
        </span>
      }
      visual={
        <div className="flex w-full flex-col items-center gap-5">
          <p
            role="status"
            className="relative flex min-h-16 w-full max-w-[19rem] items-center rounded-[18px] bg-foreground px-[18px] py-3 text-[15px] leading-snug font-bold text-background"
          >
            {demo.nudged ? payment.nudge : payment.coach[stage]}
            <span
              aria-hidden="true"
              className="absolute -bottom-[7px] left-1/2 size-3.5 -ml-[7px] rotate-45 bg-foreground"
            />
          </p>
          <Phone
            shots={[
              { name: "home", alt: "" },
              { name: "payment", alt: payment.paymentAlt },
              { name: "paid", alt: payment.paidAlt },
            ]}
            shown={shown}
          >
            {demo.screen === "keypad" ? (
              <>
                <span className="absolute inset-x-0 top-[11%] bottom-[2.6%] bg-[#0a0b0d]" />
                <p className="absolute inset-x-0 top-[21%] flex h-[13%] items-center justify-center gap-[2cqw] text-white">
                  {payment.currencyFirst ? currency : null}
                  <span className="text-[14cqw] font-bold tracking-[-0.02em]">
                    {amount}
                  </span>
                  {payment.currencyFirst ? null : currency}
                </p>
                <div className="absolute top-[39.9%] left-[7%] grid h-[40.5%] w-[86%] grid-cols-3 grid-rows-4">
                  {keypadKeys.map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-label={
                        key === "delete"
                          ? payment.deleteKey
                          : key === "decimal"
                            ? payment.decimalKey
                            : undefined
                      }
                      onClick={() =>
                        dispatch(
                          key === "delete"
                            ? { type: "delete" }
                            : {
                                type: "key",
                                key:
                                  key === "decimal"
                                    ? payment.decimalSeparator
                                    : key,
                              }
                        )
                      }
                      className="group flex items-center justify-center text-[7.4cqw] font-medium text-white focus-visible:outline-none"
                    >
                      <span className="flex h-[58%] w-[94%] items-center justify-center rounded-full transition-colors group-hover:bg-[#1c1d20] group-focus-visible:ring-2 group-focus-visible:ring-white group-active:bg-[#2a2c31]">
                        {key === "delete" ? (
                          <ChevronLeftIcon
                            aria-hidden="true"
                            className="size-[6.5cqw]"
                          />
                        ) : key === "decimal" ? (
                          payment.decimalSeparator
                        ) : (
                          key
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: "pay", amount: payment.amount })
                  }
                  className="absolute top-[90.1%] left-[7.9%] h-[6.4%] w-[84.2%] rounded-full bg-[#f9c52b] text-[4.4cqw] font-semibold text-[#111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {appTexts(language)("home.pay")}
                </button>
                {stage === 1 ? (
                  <Hotspot
                    box={{ left: 6.4, top: 89.3, width: 87.2, height: 8 }}
                    className="rounded-full"
                  />
                ) : null}
              </>
            ) : demo.screen === "payment" ? (
              <>
                <button
                  type="button"
                  aria-label={payment.back}
                  onClick={() => dispatch({ type: "back" })}
                  className="absolute rounded-xl focus-visible:outline-2 focus-visible:outline-white"
                  style={boxStyle(paymentBackBox)}
                />
                <button
                  type="button"
                  aria-label={appTexts(language)("paymentWait.ibanPaid.action")}
                  onClick={() => {
                    dispatch({ type: "confirm" })
                    progress.mark("platba", true)
                  }}
                  className="absolute rounded-[14px] focus-visible:outline-2 focus-visible:outline-white"
                  style={boxStyle(paymentConfirmBox)}
                >
                  <span
                    aria-hidden="true"
                    className="landing-hotspot inset-0"
                  />
                </button>
              </>
            ) : (
              <button
                type="button"
                aria-label={appTexts(language)("paymentWait.back")}
                onClick={() => dispatch({ type: "reset" })}
                className="absolute rounded-xl focus-visible:outline-2 focus-visible:outline-white"
                style={boxStyle(paidBackBox)}
              />
            )}
          </Phone>
        </div>
      }
    >
      <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
        {fillLandingCopy(landingSite, language, payment.lead)}
      </p>
      <ol className="flex flex-col gap-0.5">
        {payment.tasks.map((task, index) => {
          const active = index === stage
          const past = index < stage
          return (
            <li
              key={task}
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
                <Text text={task} />
              </span>
            </li>
          )
        })}
      </ol>
      {stage === 3 ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] bg-foreground px-5 py-4 text-background">
          <span className="flex flex-[1_1_16rem] flex-col gap-1">
            <b className="text-lg">{payment.paidTitle}</b>
            <span className="text-[15px] opacity-80">{payment.paidBody}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: "reset" })}
            className={cn(
              buttonClassName,
              "h-11 ring-[1.5px] ring-background/40 ring-inset hover:bg-background/10"
            )}
          >
            {payment.again}
          </button>
        </div>
      ) : null}
      <ul className="flex flex-col gap-2.5 text-base leading-relaxed text-foreground/80">
        {payment.facts.map((fact, index) => {
          const Icon = index === 0 ? LandmarkIcon : BanknoteIcon
          return (
            <li key={fact} className="flex items-start gap-3">
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-foreground"
              />
              <span>
                <Text text={fact} />
              </span>
            </li>
          )
        })}
      </ul>
      <DoneRow
        section="platba"
        progress={progress}
        next={{ href: "#zaloha", label: content.nextSection.platba }}
      />
    </Section>
  )
}

function Backup({ progress }: { readonly progress: Progress }) {
  const { language } = useLandingTranslation()
  const content = useContent()
  const { backup } = content
  return (
    <Section
      id="zaloha"
      number={4}
      done={progress.done.includes("zaloha")}
      time={backup.time}
      title={backup.title}
      muted
      chips={
        <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full bg-foreground px-3 text-[13px] font-bold text-background">
          <TriangleAlertIcon
            aria-hidden="true"
            className="size-[15px] text-primary"
          />
          {backup.warning}
        </span>
      }
      visual={
        <div
          aria-hidden="true"
          className="flex w-full max-w-[19rem] -rotate-[2.5deg] flex-col gap-4 rounded-[18px] bg-card px-6 pt-6 pb-8 shadow-[0_10px_40px_-12px_rgb(38_43_54/0.25)] ring-1 ring-border"
        >
          <span className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
            {backup.phrase}
          </span>
          <div className="grid grid-cols-2 gap-x-[18px] gap-y-2.5">
            {Array.from({ length: 20 }, (_, index) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: twenty fixed lines.
                key={index}
                className="flex h-[18px] items-end gap-2 text-xs font-bold text-muted-foreground"
              >
                <span className="w-[18px] text-right">{index + 1}</span>
                <span className="mb-[3px] h-0.5 flex-1 rounded-full bg-border" />
              </span>
            ))}
          </div>
        </div>
      }
    >
      <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
        {backup.lead}
      </p>
      <NumberedSteps steps={backup.steps} />
      <a
        href={`${helpGuidePaths("zaloha-uctu")[language]}#novy-telefon`}
        className="inline-flex items-center gap-1.5 self-start font-bold text-(--landing-ink) hover:underline"
      >
        {backup.newPhone}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </a>
      <DoneRow section="zaloha" progress={progress} />
    </Section>
  )
}

function Finish({ progress }: { readonly progress: Progress }) {
  const { language } = useLandingTranslation()
  const { finish } = useContent()
  const fill = useFill()
  const count = progress.done.length
  const allDone = count === startSections.length
  return (
    <section
      aria-labelledby="hotovo-title"
      className="bg-foreground text-background"
    >
      <div className={cn(pageClassName, "flex flex-col gap-7 py-16 sm:py-20")}>
        <div className="flex max-w-2xl flex-col gap-2.5">
          <h2
            id="hotovo-title"
            className="text-4xl leading-[1.1] font-extrabold tracking-[-0.025em] text-balance sm:text-[2.5rem]"
          >
            {allDone ? finish.titleDone : finish.titleOpen}
          </h2>
          <p className="text-lg leading-relaxed text-pretty opacity-80">
            {allDone
              ? fill(finish.textDone)
              : finish.textOpen(count, startSections.length)}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {finish.next.map((next) => (
            <a
              key={next.slug}
              href={helpGuidePaths(next.slug)[language]}
              className="flex flex-col gap-1 rounded-[18px] bg-background/10 px-5 py-[18px] transition-colors hover:bg-background/15"
            >
              <b className="text-[17px]">{next.title}</b>
              <span className="text-sm opacity-75">{next.body}</span>
            </a>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-background/15 pt-6 font-bold text-primary">
          <a href={helpIndexPaths()[language]} className="hover:underline">
            {finish.help}
          </a>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <a
            href={`${landingPaths[language]}#contact`}
            className="hover:underline"
          >
            {finish.contact}
          </a>
        </div>
      </div>
    </section>
  )
}

function Start() {
  const progress = useProgress()
  return (
    <>
      <Hero />
      <SectionsNav progress={progress} />
      <Install progress={progress} />
      <Setup progress={progress} />
      <Payment progress={progress} />
      <Backup progress={progress} />
      <Finish progress={progress} />
    </>
  )
}

/** Getting started on one page, from installing to the backup (landing/0021). */
export function LandingStartPage({
  language,
}: {
  readonly language: Language
}) {
  if (landingStartPaths === undefined) {
    throw new Error("This landing has no getting started.")
  }
  return (
    <LandingShell language={language} paths={landingStartPaths}>
      <Start />
    </LandingShell>
  )
}

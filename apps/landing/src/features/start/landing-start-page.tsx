import {
  ArrowDownIcon,
  ArrowRightIcon,
  BanknoteIcon,
  BookmarkIcon,
  ClockIcon,
  CopyIcon,
  LandmarkIcon,
  LockIcon,
  MonitorDownIcon,
  SquarePlusIcon,
  TriangleAlertIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { landingT } from "@/core/landing-copy.ts"
import {
  landingAppEntryUrl,
  landingInstallUrl,
  landingPaths,
  nativeWayIns,
} from "@/core/landing-site.ts"
import { appTexts } from "@/features/help/help-guide.ts"
import {
  helpGuidePaths,
  helpIndexPaths,
  helpShotUrls,
} from "@/features/help/help-guides.ts"
import { fillHelp, HelpText } from "@/features/help/help-text.tsx"
import type { InstallDevice } from "@/features/landing/install-device.ts"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import { LandingShell } from "@/features/landing/landing-shell.tsx"
import {
  type StartContent,
  startContent,
} from "@/features/start/start-content.ts"
import {
  type StartSection,
  startSections,
} from "@/features/start/start-demo.ts"
import {
  StartDevicePicker,
  StartDoneRow,
  StartFinishHeading,
  StartForDevice,
  StartInstallAction,
  StartPaymentPaid,
  StartPaymentPhone,
  StartPaymentTasks,
  StartProvider,
  StartSectionMark,
  StartSectionsNav,
  StartSetupPhone,
  StartSetupSteps,
} from "@/features/start/start-islands.tsx"
import {
  buttonClassName,
  Hotspot,
  Phone,
  pageClassName,
} from "@/features/start/start-parts.tsx"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

/** An app label inside the page's sentences, as the yellow the app shows it in. */
const labelClassName =
  "rounded-md bg-primary px-1.5 font-bold whitespace-nowrap text-primary-foreground"

function Text({
  language,
  text,
}: {
  readonly language: Language
  readonly text: string
}) {
  return (
    <HelpText language={language} text={text} labelClassName={labelClassName} />
  )
}

interface PageProps {
  readonly language: Language
  readonly content: StartContent
}

function Hero({ language, content }: PageProps) {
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
            {fillHelp(language)(content.haveApp)}
          </a>
        </div>
      </div>
    </section>
  )
}

function Section({
  id,
  number,
  time,
  chips,
  title,
  muted = false,
  children,
  visual,
}: {
  readonly id: StartSection
  readonly number: number
  readonly time: string
  readonly chips?: ReactNode
  /** Filled in. */
  readonly title: string
  readonly muted?: boolean
  readonly children: ReactNode
  readonly visual: ReactNode
}) {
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
            <StartSectionMark
              section={id}
              number={number}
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
            {title}
          </h2>
          {children}
        </div>
        <div className="flex w-full justify-center">{visual}</div>
      </div>
    </section>
  )
}

function NumberedSteps({
  language,
  steps,
}: {
  readonly language: Language
  readonly steps: ReadonlyArray<string>
}) {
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
            <Text language={language} text={step} />
          </span>
        </li>
      ))}
    </ol>
  )
}

function InstallVisual({
  language,
  content,
  device,
}: PageProps & { readonly device: InstallDevice }) {
  const fill = fillHelp(language)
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
        <div className="flex h-60 flex-col items-center justify-center gap-2.5 bg-[#f3f2ee] dark:bg-[#0a0b0d]">
          <img src="/landing/pwa-icon.svg" alt="" className="size-14" />
          <b className="text-lg">{fill("{appName}")}</b>
          <span className="text-[13px] text-muted-foreground">
            {appTexts(language)("onboarding.welcome.tagline")}
          </span>
        </div>
      </div>
    )
  }
  return (
    <Phone
      shots={[
        {
          name: "welcome",
          src: helpShotUrls(language, "welcome"),
          alt: fill(content.install.androidAlt),
        },
      ]}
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

/** Each device's piece of the install section, the island showing the chosen one's. */
const byDevice = <T,>(
  value: (device: InstallDevice) => T
): Readonly<Record<InstallDevice, T>> => ({
  android: value("android"),
  ios: value("ios"),
  pc: value("pc"),
})

function Install({ language, content }: PageProps) {
  const t = landingT(language)
  const fill = fillHelp(language)
  const { install } = content
  const [store] = nativeWayIns
  return (
    <Section
      id="instalace"
      number={1}
      time={install.time}
      title={fill(install.title)}
      visual={
        <div className="flex w-full items-center lg:min-h-[32rem] justify-center">
          <StartForDevice
            nodes={byDevice((device) => (
              <InstallVisual
                language={language}
                content={content}
                device={device}
              />
            ))}
          />
        </div>
      }
    >
      <p className="text-lg leading-relaxed text-muted-foreground">
        {install.question}
      </p>
      <StartDevicePicker
        label={install.devicesLabel}
        names={byDevice((device) => install.devices[device].name)}
      />
      <StartForDevice
        nodes={byDevice((device) => (
          <NumberedSteps
            language={language}
            steps={install.devices[device].steps}
          />
        ))}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <StartInstallAction
          native={
            store === undefined
              ? undefined
              : { ...store, label: t(store.label) }
          }
          web={landingInstallUrl(language) ?? landingAppEntryUrl(language)}
          labels={byDevice((device) => fill(install.devices[device].action))}
        />
        <span className="text-sm font-semibold text-muted-foreground">
          {install.sameAccount}{" "}
          <LandingLink
            href={helpGuidePaths("instalace")[language]}
            className="text-(--landing-ink) hover:underline"
          >
            {install.otherWays}
          </LandingLink>
        </span>
      </div>
      <StartDoneRow
        section="instalace"
        markDone={content.markDone}
        marked={content.marked}
        next={{ href: "#podnik", label: content.nextSection.instalace }}
      />
    </Section>
  )
}

/** Setting up the business, screen by screen, each with where to tap. */
function Setup({ language, content }: PageProps) {
  const fill = fillHelp(language)
  const { setup } = content
  return (
    <Section
      id="podnik"
      number={2}
      time={setup.time}
      title={fill(setup.title)}
      muted
      visual={
        <StartSetupPhone
          shots={setup.steps.map((step) => ({
            name: step.shot,
            src: helpShotUrls(language, step.shot),
            alt: fill(step.alt),
          }))}
          targets={setup.steps.map((step) => step.targets)}
          finished={setup.finished}
          hint={setup.hint}
        />
      }
    >
      <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
        {setup.lead}
      </p>
      <StartSetupSteps
        steps={setup.steps.map((step) => ({
          key: step.shot,
          text: <Text language={language} text={step.text} />,
          detail: <Text language={language} text={step.detail} />,
          badge: step.badge,
        }))}
        back={setup.back}
        next={setup.next}
        finish={setup.finish}
      />
    </Section>
  )
}

/** The first payment, tried on a phone that plays the app. */
function Payment({ language, content }: PageProps) {
  const fill = fillHelp(language)
  const app = appTexts(language)
  const { payment } = content
  return (
    <Section
      id="platba"
      number={3}
      time={payment.time}
      title={fill(payment.title)}
      chips={
        <span className="inline-flex h-[30px] items-center rounded-full bg-accent px-3 text-[13px] font-extrabold text-(--landing-ink)">
          {payment.tryIt}
        </span>
      }
      visual={
        <StartPaymentPhone
          shots={[
            { name: "home", src: helpShotUrls(language, "home"), alt: "" },
            {
              name: "payment",
              src: helpShotUrls(language, "payment"),
              alt: fill(payment.paymentAlt),
            },
            {
              name: "paid",
              src: helpShotUrls(language, "paid"),
              alt: fill(payment.paidAlt),
            },
          ]}
          coach={payment.coach}
          nudge={payment.nudge}
          currency={payment.currency}
          currencyFirst={payment.currencyFirst}
          decimalSeparator={payment.decimalSeparator}
          labels={{
            deleteKey: payment.deleteKey,
            decimalKey: payment.decimalKey,
            pay: app("home.pay"),
            back: payment.back,
            paid: app("paymentWait.ibanPaid.action"),
            paidBack: app("paymentWait.back"),
          }}
        />
      }
    >
      <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
        {fill(payment.lead)}
      </p>
      <StartPaymentTasks
        tasks={payment.tasks.map((task) => ({
          key: task,
          text: <Text language={language} text={task} />,
        }))}
      />
      <StartPaymentPaid
        title={payment.paidTitle}
        body={payment.paidBody}
        again={payment.again}
      />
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
                <Text language={language} text={fact} />
              </span>
            </li>
          )
        })}
      </ul>
      <StartDoneRow
        section="platba"
        markDone={content.markDone}
        marked={content.marked}
        next={{ href: "#zaloha", label: content.nextSection.platba }}
      />
    </Section>
  )
}

function Backup({ language, content }: PageProps) {
  const fill = fillHelp(language)
  const { backup } = content
  return (
    <Section
      id="zaloha"
      number={4}
      time={backup.time}
      title={fill(backup.title)}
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
      <NumberedSteps language={language} steps={backup.steps} />
      <LandingLink
        href={`${helpGuidePaths("zaloha-uctu")[language]}#novy-telefon`}
        className="inline-flex items-center gap-1.5 self-start font-bold text-(--landing-ink) hover:underline"
      >
        {backup.newPhone}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </LandingLink>
      <StartDoneRow
        section="zaloha"
        markDone={content.markDone}
        marked={content.marked}
      />
    </Section>
  )
}

function Finish({ language, content }: PageProps) {
  const { finish } = content
  return (
    <section
      aria-labelledby="hotovo-title"
      className="bg-foreground text-background"
    >
      <div className={cn(pageClassName, "flex flex-col gap-7 py-16 sm:py-20")}>
        <StartFinishHeading
          titleDone={finish.titleDone}
          titleOpen={finish.titleOpen}
          textDone={fillHelp(language)(finish.textDone)}
          textOpen={startSections.map((_, count) =>
            finish.textOpen(count, startSections.length)
          )}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {finish.next.map((next) => (
            <LandingLink
              key={next.slug}
              href={helpGuidePaths(next.slug)[language]}
              className="flex flex-col gap-1 rounded-[18px] bg-background/10 px-5 py-[18px] transition-colors hover:bg-background/15"
            >
              <b className="text-[17px]">{next.title}</b>
              <span className="text-sm opacity-75">{next.body}</span>
            </LandingLink>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-background/15 pt-6 font-bold text-primary">
          <LandingLink
            href={helpIndexPaths()[language]}
            className="hover:underline"
          >
            {finish.help}
          </LandingLink>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <LandingLink
            href={`${landingPaths[language]}#contact`}
            className="hover:underline"
          >
            {finish.contact}
          </LandingLink>
        </div>
      </div>
    </section>
  )
}

/**
 * Getting started on one page, from installing to the backup, Finito's only
 * (landing/0021): the server renders it in `language`, its islands keep the
 * sections done and play the setup and the payment.
 */
export function LandingStartPage({
  language,
}: {
  readonly language: Language
}) {
  const content = startContent[language]
  const total = startSections.length
  return (
    <LandingShell document="start" language={language}>
      <StartProvider amount={content.payment.amount}>
        <Hero language={language} content={content} />
        <StartSectionsNav
          label={content.sectionsLabel}
          names={[
            content.install.name,
            content.setup.name,
            content.payment.name,
            content.backup.name,
          ]}
          counts={[...startSections, "all"].map((_, count) =>
            count === total ? content.allDone : content.progress(count, total)
          )}
        />
        <Install language={language} content={content} />
        <Setup language={language} content={content} />
        <Payment language={language} content={content} />
        <Backup language={language} content={content} />
        <Finish language={language} content={content} />
      </StartProvider>
    </LandingShell>
  )
}

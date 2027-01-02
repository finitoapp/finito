import {
  CheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  type LucideIcon,
  MonitorDownIcon,
  ShareIcon,
  SquarePlusIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { buttonVariants } from "@/components/ui/button.tsx"
import { type LandingT, landingT } from "@/core/landing-copy.ts"
import {
  landingAppEntryUrl,
  landingInstallAddress,
  nativeWayIns,
} from "@/core/landing-site.ts"
import {
  type InstallDevice,
  nativeLinkProps,
} from "@/features/landing/install-device.ts"
import { nativeWayInIcons } from "@/features/landing/landing-native-icons.ts"
import {
  ForDevice,
  InstallSwitch,
} from "@/features/landing/landing-ways-in.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { qrPath } from "@/lib/qr-path.ts"
import { cn } from "@/lib/utils.ts"

/*
 * Installing the app (landing/0032): the hero's one button for the visitor's
 * device, and the download section's switch between the devices. Only for a
 * landing whose app has an install guide on an origin of its own.
 */

const actionClassName = cn(
  buttonVariants({ size: "lg" }),
  "h-12 rounded-full px-7 text-base font-semibold has-data-[icon=inline-start]:pl-6"
)

const textLinkClassName =
  "font-semibold underline decoration-primary decoration-2 underline-offset-4 hover:decoration-foreground"

const [store, ...otherStores] = nativeWayIns

/** The code a phone opens its own way to install with. */
function InstallQr({
  language,
  className,
}: {
  readonly language: Language
  readonly className?: string
}) {
  const { size, path } = qrPath(landingInstallAddress(language))
  return (
    <svg
      role="img"
      aria-label={landingT(language)("landing.install.qr.alt")}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn("shrink-0 rounded-xl bg-white text-black", className)}
    >
      <path d={path} fill="currentColor" />
    </svg>
  )
}

/** The hero's action: the store on Android, the guide on an iPhone, the download section on a computer. */
export function HeroInstall({
  language,
  installUrl,
}: {
  readonly language: Language
  readonly installUrl: string
}) {
  const t = landingT(language)
  const phone = (action: ReactNode, hint: TranslationKey) => (
    <div className="flex flex-col gap-2.5 max-sm:w-full max-sm:items-stretch max-sm:text-center">
      {action}
      <p className="text-[15px] text-muted-foreground">{t(hint)}</p>
      <p className="text-[15px]">
        <a href="#download" className={textLinkClassName}>
          {t("landing.install.otherWay")}
        </a>
      </p>
    </div>
  )
  const className = cn(actionClassName, "landing-nudge")
  return (
    <ForDevice
      nodes={{
        android: phone(
          <StoreLink t={t} className={className} />,
          "landing.install.android.play.hint"
        ),
        ios: phone(
          <a href={installUrl} className={className}>
            <DownloadIcon aria-hidden="true" data-icon="inline-start" />
            {t("landing.install.ios.action")}
          </a>,
          "landing.install.ios.action.hint"
        ),
        pc: (
          <div className="flex flex-col gap-7">
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
              <a href="#download" className={className}>
                <DownloadIcon aria-hidden="true" data-icon="inline-start" />
                {t("landing.install.pc.cta")}
              </a>
              <a
                href={landingAppEntryUrl(language)}
                className={textLinkClassName}
              >
                {t("landing.install.try")}
              </a>
            </div>
            <div className="hidden items-center gap-4 lg:flex">
              <InstallQr
                language={language}
                className="size-28 ring-1 ring-border"
              />
              <p className="max-w-72 text-[15px] leading-normal text-muted-foreground">
                <strong className="font-semibold text-foreground">
                  {t("landing.install.qr.title")}
                </strong>
                <br />
                {t("landing.install.qr.body")}
              </p>
            </div>
          </div>
        ),
      }}
    />
  )
}

function StoreLink({
  t,
  className,
}: {
  readonly t: LandingT
  readonly className?: string
}) {
  if (store === undefined) return null
  const Icon = nativeWayInIcons[store.id]
  return (
    <a {...nativeLinkProps(store)} className={className}>
      <Icon aria-hidden="true" data-icon="inline-start" />
      {t("landing.install.android.play")}
    </a>
  )
}

/** One device's panel, what to do on the left and what it leads to beside it. */
function Panel({
  title,
  body,
  aside,
  children,
}: {
  readonly title: string
  readonly body?: string
  readonly aside: ReactNode
  readonly children: ReactNode
}) {
  return (
    <div className="grid items-center gap-x-12 gap-y-7 rounded-3xl bg-muted p-5 text-left sm:p-8 lg:min-h-[28rem] lg:grid-cols-2 lg:p-10">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h3 className="text-2xl leading-tight font-bold tracking-tight text-balance sm:text-[26px]">
            {title}
          </h3>
          {body === undefined ? null : (
            <p className="leading-normal text-pretty text-muted-foreground">
              {body}
            </p>
          )}
        </div>
        {children}
      </div>
      {aside}
    </div>
  )
}

/** The code on a card of its own, for a visitor who reads the page elsewhere. */
function QrCard({
  language,
  title,
  body,
}: {
  readonly language: Language
  readonly title: string
  readonly body: string
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-7 text-center">
      <InstallQr language={language} className="size-52" />
      <p className="max-w-64 text-[15px] leading-normal text-muted-foreground">
        <strong className="text-[17px] font-semibold text-foreground">
          {title}
        </strong>
        <br />
        {body}
      </p>
    </div>
  )
}

const storeCopy = {
  googlePlay: undefined,
  zapstore: {
    title: "landing.closing.get.zapstore.label",
    body: "landing.install.android.zapstore.body",
  },
  apk: {
    title: "landing.install.android.apk.title",
    body: "landing.install.android.apk.body",
  },
} as const satisfies Record<
  keyof typeof nativeWayInIcons,
  { readonly title: TranslationKey; readonly body: TranslationKey } | undefined
>

const iosSteps: ReadonlyArray<{
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly body: TranslationKey
}> = [
  {
    icon: ShareIcon,
    title: "landing.install.ios.share.title",
    body: "landing.install.ios.share.body",
  },
  {
    icon: SquarePlusIcon,
    title: "landing.install.ios.add.title",
    body: "landing.install.ios.add.body",
  },
  {
    icon: CheckIcon,
    title: "landing.install.ios.confirm.title",
    body: "landing.install.ios.confirm.body",
  },
]

/** The same piece on every device but `own`, which gets another. */
const exceptOn = (
  own: InstallDevice,
  onOwn: ReactNode,
  elsewhere: ReactNode
): Readonly<Record<InstallDevice, ReactNode>> => ({
  android: elsewhere,
  ios: elsewhere,
  pc: elsewhere,
  [own]: onOwn,
})

/**
 * Every way to install, by device (landing/0032): the home page's download
 * section and the help center's installation guide (landing/0018) show it.
 */
export function InstallOptions({
  language,
  installUrl,
}: {
  readonly language: Language
  readonly installUrl: string
}) {
  const t = landingT(language)
  const cards = (
    <p className="text-sm text-muted-foreground">
      {t("landing.install.cards")}
    </p>
  )
  return (
    // Above the section's glow, which would tint the panels.
    <div className="relative flex w-full flex-col gap-7">
      <InstallSwitch
        label={t("landing.install.question")}
        names={{
          android: t("landing.install.device.android"),
          ios: t("landing.install.device.ios"),
          pc: t("landing.install.device.pc"),
        }}
        panels={{
          android: (
            <Panel
              title={t("landing.install.android.title")}
              aside={
                <ForDevice
                  nodes={exceptOn(
                    "android",
                    null,
                    <QrCard
                      language={language}
                      title={t("landing.install.android.qr.title")}
                      body={t("landing.install.android.qr.body")}
                    />
                  )}
                />
              }
            >
              <div className="flex flex-col gap-3 sm:items-start">
                <StoreLink t={t} className={actionClassName} />
                <p className="text-[15px] text-muted-foreground max-sm:text-center">
                  {t("landing.install.android.play.body")}
                </p>
              </div>
              <div>
                <p className="mb-2.5 text-[15px] font-semibold">
                  {t("landing.install.android.noPlay")}
                </p>
                {otherStores.map((option) => {
                  const copy = storeCopy[option.id]
                  const Icon = nativeWayInIcons[option.id]
                  return copy === undefined ? null : (
                    <a
                      key={option.id}
                      {...nativeLinkProps(option)}
                      className="group flex min-h-16 items-center gap-3.5 border-t border-border py-2.5"
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-[22px] shrink-0 text-muted-foreground"
                      />
                      <span className="flex-1 leading-snug">
                        <span className="font-semibold group-hover:underline">
                          {t(copy.title)}
                        </span>
                        <br />
                        <span className="text-sm text-muted-foreground">
                          {t(copy.body)}
                        </span>
                      </span>
                      <ChevronRightIcon
                        aria-hidden="true"
                        className="size-[18px] shrink-0 text-muted-foreground"
                      />
                    </a>
                  )
                })}
              </div>
            </Panel>
          ),
          ios: (
            <Panel
              title={t("landing.install.device.ios")}
              body={t("landing.install.ios.body")}
              aside={
                <ForDevice
                  nodes={exceptOn(
                    "ios",
                    null,
                    <QrCard
                      language={language}
                      title={t("landing.install.ios.qr.title")}
                      body={t("landing.install.ios.qr.body")}
                    />
                  )}
                />
              }
            >
              <ForDevice
                nodes={exceptOn(
                  "ios",
                  <div className="flex flex-col gap-2.5 sm:items-start">
                    <a href={installUrl} className={actionClassName}>
                      <DownloadIcon
                        aria-hidden="true"
                        data-icon="inline-start"
                      />
                      {t("landing.install.ios.action")}
                    </a>
                    <p className="text-[15px] text-muted-foreground max-sm:text-center">
                      {t("landing.install.ios.action.body")}
                    </p>
                  </div>,
                  <ol>
                    {iosSteps.map(({ icon: Icon, title, body }, index) => (
                      <li
                        key={title}
                        className="flex items-center gap-3.5 border-border py-3.5 not-first:border-t"
                      >
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card">
                          <Icon aria-hidden="true" className="size-[22px]" />
                        </span>
                        <span className="leading-snug">
                          <span className="font-semibold">
                            {index + 1}. {t(title)}
                          </span>
                          <br />
                          <span className="text-sm text-muted-foreground">
                            {t(body)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              />
              {cards}
            </Panel>
          ),
          pc: (
            <Panel
              title={t("landing.install.pc.title")}
              body={t("landing.install.pc.body")}
              aside={
                <img
                  src={`/landing/app-computer-${language}.webp`}
                  alt={t("landing.install.pc.image.alt")}
                  width={840}
                  height={597}
                  loading="lazy"
                  className="h-auto w-full"
                />
              }
            >
              <ForDevice
                nodes={{
                  android: <p>{t("landing.install.pc.phone.body")}</p>,
                  ios: <p>{t("landing.install.pc.phone.body")}</p>,
                  pc: (
                    <div className="flex flex-col gap-3 sm:items-start">
                      <a href={installUrl} className={actionClassName}>
                        <MonitorDownIcon
                          aria-hidden="true"
                          data-icon="inline-start"
                        />
                        {t("landing.install.pc.action")}
                      </a>
                      <p className="text-[15px] leading-normal text-muted-foreground">
                        {t("landing.install.pc.action.body")}
                      </p>
                    </div>
                  ),
                }}
              />
              {cards}
            </Panel>
          ),
        }}
      />
      <p className="text-center text-muted-foreground">
        {t("landing.install.web.question")}{" "}
        {/* The app is another document, in this page's language (landing/0003). */}
        <a
          href={landingAppEntryUrl(language)}
          className={cn(textLinkClassName, "text-foreground")}
        >
          {t("landing.install.web.link")}
        </a>
      </p>
    </div>
  )
}

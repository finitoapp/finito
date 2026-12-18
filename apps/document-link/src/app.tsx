import {
  ArrowUpRight,
  Camera,
  CameraOff,
  QrCode,
  Receipt,
  Scan,
  ScanLine,
  Smartphone,
} from "lucide-react"
import { lazy, Suspense, useState, useSyncExternalStore } from "react"
import appIcon from "./assets/app-icon.png"
import { t, useLanguage } from "./i18n.ts"
import { LoadingState } from "./loading-state.tsx"
import { BackHomeButton, CodeBox, Page, StateMessage } from "./page.tsx"

// Kept out of the start page's load: the camera with its decoder, and the
// receipt with Evolu and SQLite.
const Scanner = lazy(async () => ({
  default: (await import("./scanner.tsx")).Scanner,
}))
const ReceiptPage = lazy(async () => ({
  default: (await import("./receipt-page.tsx")).ReceiptPage,
}))

const subscribeToHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

const readHash = () => window.location.hash

type StartView =
  | { readonly type: "home" }
  | { readonly type: "scanner" }
  | { readonly type: "denied" }
  | { readonly type: "foreign"; readonly text: string }

export function App() {
  // The whole page re-renders in a newly chosen language.
  useLanguage()
  const hash = useSyncExternalStore(subscribeToHash, readHash)
  const [view, setView] = useState<StartView>({ type: "home" })
  const show = (type: "home" | "scanner" | "denied") => () => setView({ type })

  if (hash !== "" && hash !== "#")
    return (
      <Page>
        <Suspense fallback={<LoadingState />}>
          <ReceiptPage key={hash} hash={hash} />
        </Suspense>
      </Page>
    )

  return (
    <Page>
      {view.type === "home" && <Home onScan={show("scanner")} />}
      {view.type === "scanner" && (
        <Suspense fallback={null}>
          <Scanner
            onClose={show("home")}
            onDenied={show("denied")}
            onForeign={(text) => setView({ type: "foreign", text })}
            onLink={(fragment) => {
              setView({ type: "home" })
              window.location.hash = fragment
            }}
          />
        </Suspense>
      )}
      {view.type === "denied" && (
        <CameraDenied onRetry={show("scanner")} onHome={show("home")} />
      )}
      {view.type === "foreign" && (
        <StateMessage
          icon={Scan}
          title={t("foreign.title")}
          lead={t("foreign.lead")}
        >
          <CodeBox label={t("foreign.scanned")} code={view.text} />
          <button
            type="button"
            className="button primary wide"
            onClick={show("scanner")}
          >
            {t("foreign.scanAgain")}
          </button>
          <BackHomeButton onPress={show("home")} />
        </StateMessage>
      )}
    </Page>
  )
}

const steps = [
  { icon: Receipt, key: "home.step1" },
  { icon: QrCode, key: "home.step2" },
  { icon: Smartphone, key: "home.step3" },
] as const

function Home({ onScan }: { readonly onScan: () => void }) {
  return (
    <>
      <div className="heading">
        <h1 className="title-lg">{t("home.title")}</h1>
        <p className="text muted">{t("home.lead")}</p>
      </div>
      <button type="button" className="button primary" onClick={onScan}>
        <ScanLine size={20} aria-hidden />
        {t("home.scan")}
      </button>
      <section className="card">
        <h2>{t("home.stepsTitle")}</h2>
        {steps.map(({ icon: Icon, key }, index) => (
          <div className="row" key={key}>
            <span className="round-icon">
              <Icon size={18} aria-hidden />
            </span>
            <p className="text step-text">
              <strong>{index + 1}.</strong> {t(key)}
            </p>
          </div>
        ))}
      </section>
      <p className="note">{t("home.storageNote")}</p>
      <a className="footer-link" href="https://finito.fit">
        <img src={appIcon} alt="" width={16} height={16} />
        {t("home.forBusinesses")}
        <ArrowUpRight size={14} aria-hidden />
      </a>
    </>
  )
}

function CameraDenied({
  onRetry,
  onHome,
}: {
  readonly onRetry: () => void
  readonly onHome: () => void
}) {
  return (
    <>
      <StateMessage
        icon={CameraOff}
        title={t("denied.title")}
        lead={t("denied.lead")}
        near
      />
      <section className="card">
        <h2>{t("denied.howTitle")}</h2>
        <ol className="steps-list text">
          <li>{t("denied.how1")}</li>
          <li>{t("denied.how2")}</li>
          <li>{t("denied.how3")}</li>
        </ol>
        <button
          type="button"
          className="button primary small"
          onClick={onRetry}
        >
          {t("denied.retry")}
        </button>
      </section>
      <section className="card row">
        <span className="round-icon">
          <Camera size={18} aria-hidden />
        </span>
        <div>
          <strong className="text">{t("denied.cameraAppTitle")}</strong>
          <p className="small muted">{t("denied.cameraAppText")}</p>
        </div>
      </section>
      <BackHomeButton onPress={onHome} />
    </>
  )
}

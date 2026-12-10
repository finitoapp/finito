import { installPolyfills } from "@evolu/common/polyfills"
import { createDateDep } from "@payky/core/deps"
import {
  type EetCertificateError,
  readEetCertificateFile,
} from "@payky/core/integrations/eet/eet-certificate"
import {
  type EetCertificateTransferPayload,
  EetCertificateTransferPayloadSchema,
  startEetCertificateTransferSource,
} from "@payky/core/integrations/eet/eet-certificate-transfer"
import type {
  TransferSource,
  TransferSourceState,
} from "@payky/core/integrations/nostr/nostr-account-transfer"
import { createNostrDep } from "@payky/core/integrations/nostr/nostr-client"
import { bytesToEetBase64 } from "@payky/core/modules/eet/eet-utils"
import {
  CheckIcon,
  CircleCheckIcon,
  FileKeyIcon,
  LoaderCircleIcon,
  LockIcon,
  RotateCcwIcon,
  SendIcon,
  TriangleAlertIcon,
} from "lucide-react"
import {
  type DragEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import { encode } from "uqr"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { appEnv } from "@/core/app-env.ts"
import type { LandingCopy } from "@/core/landing-copy.ts"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

// The Nostr client and its `await using` need them in older browsers.
installPolyfills()

/** The page's copy for the tool, which the server hands it. */
export type CertificateCopy = LandingCopy<"landing.certificate.">

type CertificateKey = keyof CertificateCopy

const certificateErrorKeys = {
  EetCertificateUnreadableError: "landing.certificate.error.unreadable",
  EetCertificateWrongPasswordError: "landing.certificate.error.wrongPassword",
  EetCertificateWithoutKeyError: "landing.certificate.error.withoutKey",
  EetCertificateWithoutEicError: "landing.certificate.error.withoutEic",
  EetCertificateExpiredError: "landing.certificate.error.expired",
  EetCertificateNotYetValidError: "landing.certificate.error.notYetValid",
} satisfies Record<EetCertificateError["type"], CertificateKey>

type FailureReason = Extract<TransferSourceState, { phase: "failed" }>["reason"]

const failureKeys = {
  cancelled: "landing.certificate.failed.cancelled",
  conflict: "landing.certificate.failed.conflict",
  codeMismatch: "landing.certificate.failed.codeMismatch",
  timeout: "landing.certificate.failed.timeout",
  network: "landing.certificate.failed.network",
} satisfies Record<FailureReason, CertificateKey>

/** A file the payload's cap could carry; a CA EET `.p12` is 4–7 KiB. */
const maxFileBytes = 45_000

interface CheckedCertificate {
  readonly eic: string
  readonly validTo: Date
}

type StepState = "pending" | "active" | "done"

/** One of the tool's three numbered steps. */
function Step({
  number,
  title,
  state,
  children,
}: {
  readonly number: 1 | 2 | 3
  readonly title: string
  readonly state: StepState
  readonly children?: ReactNode
}) {
  return (
    <li className="flex gap-4">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full font-semibold",
          state === "active" && "bg-primary text-primary-foreground",
          state === "done" && "bg-accent text-(--landing-ink)",
          state === "pending" && "bg-muted text-muted-foreground"
        )}
      >
        {state === "done" ? (
          <CheckIcon aria-hidden="true" className="size-4" />
        ) : (
          number
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h2
          className={cn(
            "pt-0.5 text-lg font-semibold",
            state === "pending" && "text-muted-foreground"
          )}
        >
          {title}
        </h2>
        {children}
      </div>
    </li>
  )
}

/** The QR of a session's `payky:eet-cert` code, with its quiet zone. */
function QrCode({
  value,
  label,
}: {
  readonly value: string
  readonly label: string
}) {
  const { size, path } = useMemo(() => {
    const { data, size } = encode(value, { ecc: "M", border: 4 })
    let path = ""
    data.forEach((row, y) => {
      row.forEach((dark, x) => {
        if (dark) path += `M${x} ${y}h1v1h-1z`
      })
    })
    return { size, path }
  }, [value])
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="size-52 shrink-0 rounded-2xl bg-white"
    >
      <path d={path} fill="#000" />
    </svg>
  )
}

/**
 * The computer's half of eet/0016: reads the certificate here, in the
 * browser, so a wrong password shows at once; then shows the QR the phone
 * scans and sends the file once the phone's code is typed. The file and
 * its password live only in this component's state and the session, are
 * never logged, and go once the certificate is sent. Leaving the page or
 * choosing another file cancels the session.
 */
export function LandingCertificateTool({
  copy,
  language,
}: {
  readonly copy: CertificateCopy
  readonly language: Language
}) {
  const t = (key: CertificateKey) => copy[key]
  const id = useId()
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState("")
  const [error, setError] = useState<CertificateKey | null>(null)
  const [checking, setChecking] = useState(false)
  const [certificate, setCertificate] = useState<CheckedCertificate | null>(
    null
  )
  const [session, setSession] = useState<TransferSourceState | null>(null)
  const [code, setCode] = useState("")
  const payloadRef = useRef<EetCertificateTransferPayload | null>(null)
  const sourceRef = useRef<TransferSource | null>(null)

  const stopSession = () => {
    sourceRef.current?.cancel()
    sourceRef.current = null
  }

  useEffect(() => () => sourceRef.current?.cancel(), [])

  const startSession = () => {
    const payload = payloadRef.current
    if (payload === null) return
    stopSession()
    setCode("")
    sourceRef.current = startEetCertificateTransferSource(
      {
        ...createNostrDep(appEnv.VITE_PAYKY_NOSTR_RELAYS),
        ...createDateDep(),
      },
      {
        payload,
        onState: (state) => {
          setSession(state)
          if (state.phase === "done") {
            // Sent: nothing of the certificate stays on this page.
            payloadRef.current = null
            setFile(null)
            setPassword("")
          }
        },
      }
    )
  }

  const chooseFile = (next: File | null) => {
    stopSession()
    payloadRef.current = null
    setSession(null)
    setCertificate(null)
    setError(null)
    setFile(next)
  }

  const check = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (file === null) {
      setError("landing.certificate.error.fileRequired")
      return
    }
    setChecking(true)
    setError(null)
    try {
      if (file.size > maxFileBytes) {
        setError("landing.certificate.error.unreadable")
        return
      }
      const bytes = new Uint8Array(await file.arrayBuffer())
      const read = await readEetCertificateFile({
        file: bytes,
        password,
        now: new Date(),
      })
      if (!read.ok) {
        setError(certificateErrorKeys[read.error.type])
        return
      }
      const payload = EetCertificateTransferPayloadSchema.safeParse({
        p12: bytesToEetBase64(bytes),
        password,
      })
      if (!payload.success) {
        setError("landing.certificate.error.unreadable")
        return
      }
      payloadRef.current = payload.data
      setCertificate({ eic: read.value.eic, validTo: read.value.validTo })
      startSession()
    } catch {
      // A file the browser could not read.
      setError("landing.certificate.error.unreadable")
    } finally {
      setChecking(false)
    }
  }

  const dropFile = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const dropped = event.dataTransfer.files[0]
    if (dropped !== undefined) chooseFile(dropped)
  }

  const submitCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sourceRef.current?.submitCode(code)
  }

  const phase = session?.phase ?? null
  const connected =
    phase === "locked" || phase === "sending" || phase === "done"
  const qrUri =
    session?.phase === "waiting" || session?.phase === "locked"
      ? session.uri
      : null

  if (session?.phase === "done") {
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CircleCheckIcon
          aria-hidden="true"
          className="size-9 text-(--landing-ink)"
        />
        <p className="text-2xl font-bold">
          {t("landing.certificate.done.title")}
        </p>
        <p className="text-muted-foreground">
          {t(
            session.acked
              ? "landing.certificate.done.body"
              : "landing.certificate.done.unconfirmed"
          )}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <ol className="flex flex-col gap-8">
        <Step
          number={1}
          title={t("landing.certificate.file.title")}
          state={certificate === null ? "active" : "done"}
        >
          {certificate === null ? (
            <form onSubmit={check} noValidate className="flex flex-col gap-4">
              {/* biome-ignore lint/a11y/noStaticElementInteractions: dropping is a mouse shortcut; the button inside chooses the file. */}
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={dropFile}
                className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-dashed border-border bg-background/60 p-4"
              >
                <FileKeyIcon
                  aria-hidden="true"
                  className="size-6 shrink-0 text-(--landing-ink)"
                />
                <div className="flex min-w-40 flex-1 flex-col">
                  <span className="font-semibold break-all">
                    {file?.name ?? t("landing.certificate.file.label")}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {t("landing.certificate.file.drop")}
                  </span>
                </div>
                <label
                  htmlFor={`${id}-file`}
                  className="inline-flex h-10 cursor-pointer items-center rounded-full bg-secondary px-4 text-sm font-semibold text-secondary-foreground hover:bg-secondary/80 focus-within:ring-3 focus-within:ring-ring/50"
                >
                  {t("landing.certificate.file.choose")}
                  <input
                    id={`${id}-file`}
                    type="file"
                    accept=".p12,.pfx,application/x-pkcs12"
                    className="sr-only"
                    onChange={(event) =>
                      chooseFile(event.target.files?.[0] ?? null)
                    }
                  />
                </label>
              </div>
              <div className="flex max-w-sm flex-col gap-2">
                <label htmlFor={`${id}-password`} className="font-semibold">
                  {t("landing.certificate.password.label")}
                </label>
                <Input
                  id={`${id}-password`}
                  type="password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError(null)
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={error !== null}
                  className="h-11 border-transparent bg-background px-3.5 text-base shadow-none"
                />
              </div>
              {error === null ? null : (
                <p
                  className="flex items-start gap-2 text-sm text-destructive"
                  role="alert"
                >
                  <TriangleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  {t(error)}
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                disabled={checking}
                className="h-11 self-start rounded-full px-6 text-base font-semibold"
              >
                {checking ? (
                  <LoaderCircleIcon
                    aria-hidden="true"
                    data-icon="inline-start"
                    className="animate-spin"
                  />
                ) : null}
                {t(
                  checking
                    ? "landing.certificate.checking"
                    : "landing.certificate.check"
                )}
              </Button>
            </form>
          ) : (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold">
                {t("landing.certificate.valid")}
              </span>
              <span className="text-muted-foreground">
                {t("landing.certificate.eic")}{" "}
                <span className="font-mono text-foreground">
                  {certificate.eic}
                </span>
                {" · "}
                {t("landing.certificate.validTo")}{" "}
                <span className="text-foreground">
                  {new Intl.DateTimeFormat(language).format(
                    certificate.validTo
                  )}
                </span>
              </span>
              <button
                type="button"
                className="text-sm font-semibold text-(--landing-ink) hover:underline"
                onClick={() => chooseFile(null)}
              >
                {t("landing.certificate.file.choose")}
              </button>
            </p>
          )}
        </Step>

        <Step
          number={2}
          title={t("landing.certificate.qr.title")}
          state={
            certificate === null ? "pending" : connected ? "done" : "active"
          }
        >
          {certificate === null ? (
            <p className="text-muted-foreground">
              {t("landing.certificate.qr.waiting")}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-6">
              {qrUri === null ? null : (
                <QrCode value={qrUri} label={t("landing.certificate.qr.alt")} />
              )}
              <div className="flex max-w-sm flex-1 basis-60 flex-col gap-3">
                {connected ? (
                  <p className="flex items-center gap-2 font-semibold">
                    <CircleCheckIcon
                      aria-hidden="true"
                      className="size-5 text-(--landing-ink)"
                    />
                    {t("landing.certificate.qr.connected")}
                  </p>
                ) : (
                  <p className="leading-relaxed text-pretty">
                    {t("landing.certificate.qr.body")}
                  </p>
                )}
                {phase === "expired" ? (
                  <>
                    <p className="text-muted-foreground">
                      {t("landing.certificate.qr.expired")}
                    </p>
                    <Button
                      variant="secondary"
                      className="h-10 self-start rounded-full px-5 font-semibold"
                      onClick={startSession}
                    >
                      <RotateCcwIcon
                        aria-hidden="true"
                        data-icon="inline-start"
                      />
                      {t("landing.certificate.qr.renew")}
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t("landing.certificate.qr.note")}
                  </p>
                )}
              </div>
            </div>
          )}
        </Step>

        <Step
          number={3}
          title={t("landing.certificate.code.title")}
          state={connected ? "active" : "pending"}
        >
          {session?.phase === "locked" || session?.phase === "sending" ? (
            <form
              onSubmit={submitCode}
              noValidate
              className="flex flex-col gap-3"
            >
              <label htmlFor={`${id}-code`} className="font-semibold">
                {t("landing.certificate.code.label")}
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  id={`${id}-code`}
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/gu, "").slice(0, 6))
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  aria-invalid={session.phase === "locked" && session.mismatch}
                  disabled={session.phase === "sending"}
                  className="h-12 w-40 border-transparent bg-background text-center font-mono text-2xl tracking-[0.3em] shadow-none"
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={code.length !== 6 || session.phase === "sending"}
                  className="h-12 rounded-full px-6 text-base font-semibold has-data-[icon=inline-start]:pl-5"
                >
                  {session.phase === "sending" ? (
                    <LoaderCircleIcon
                      aria-hidden="true"
                      data-icon="inline-start"
                      className="animate-spin"
                    />
                  ) : (
                    <SendIcon aria-hidden="true" data-icon="inline-start" />
                  )}
                  {t(
                    session.phase === "sending"
                      ? "landing.certificate.sending"
                      : "landing.certificate.send"
                  )}
                </Button>
              </div>
              {session.phase === "locked" && session.mismatch ? (
                <p className="text-sm text-destructive" role="alert">
                  {t("landing.certificate.code.mismatch")}
                </p>
              ) : null}
            </form>
          ) : (
            <p className="text-muted-foreground">
              {t("landing.certificate.code.waiting")}
            </p>
          )}
        </Step>
      </ol>

      {session?.phase === "failed" ? (
        <div
          className="flex flex-col items-start gap-3 rounded-2xl bg-destructive/10 p-5"
          role="alert"
        >
          <p className="flex items-center gap-2 font-semibold">
            <TriangleAlertIcon aria-hidden="true" className="size-5" />
            {t("landing.certificate.failed.title")}
          </p>
          <p className="text-muted-foreground">
            {t(failureKeys[session.reason])}
          </p>
          <Button
            variant="secondary"
            className="h-10 rounded-full px-5 font-semibold"
            onClick={startSession}
          >
            <RotateCcwIcon aria-hidden="true" data-icon="inline-start" />
            {t("landing.certificate.restart")}
          </Button>
        </div>
      ) : null}

      <p className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
        <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {t("landing.certificate.security")}
      </p>
    </div>
  )
}

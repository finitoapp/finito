import type { BarcodeDetector as PonyfillBarcodeDetector } from "barcode-detector/ponyfill"
import { Flashlight, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { fragmentFromScannedText } from "./document-link-hash.ts"
import { t } from "./i18n.ts"

/** `torch` is Chromium's, missing from lib.dom's constraint types. */
interface TorchCapabilities extends MediaTrackCapabilities {
  readonly torch?: boolean
}
interface TorchConstraintSet extends MediaTrackConstraintSet {
  readonly torch?: boolean
}

type Detector = InstanceType<typeof PonyfillBarcodeDetector>

/**
 * The browser's own `BarcodeDetector` where it reads QR codes (Chrome on
 * Android and macOS), else the ZXing ponyfill the web app's scanner uses,
 * loaded only then (Safari, Firefox, desktop Chrome on Windows and Linux).
 */
const createDetector = async (): Promise<Detector> => {
  const native = (
    globalThis as { BarcodeDetector?: typeof PonyfillBarcodeDetector }
  ).BarcodeDetector
  if (
    native !== undefined &&
    (await native.getSupportedFormats()).includes("qr_code")
  )
    return new native({ formats: ["qr_code"] })
  const { BarcodeDetector } = await import("barcode-detector/ponyfill")
  return new BarcodeDetector({ formats: ["qr_code"] })
}

const scanIntervalMs = 150

/**
 * The camera, reading QR codes until one is a digital receipt link
 * (`onLink`) or something else (`onForeign`). Any camera failure, refused
 * permission or none at all, is `onDenied`. The camera stops when the
 * scanner closes.
 */
export function Scanner({
  onClose,
  onDenied,
  onForeign,
  onLink,
}: {
  readonly onClose: () => void
  readonly onDenied: () => void
  readonly onForeign: (text: string) => void
  readonly onLink: (fragment: string) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [track, setTrack] = useState<MediaStreamTrack | null>(null)
  const [torchOn, setTorchOn] = useState(false)
  // The latest callbacks, so the camera does not restart when they change.
  const callbacks = useRef({ onDenied, onForeign, onLink })
  callbacks.current = { onDenied, onForeign, onLink }

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        })
      } catch {
        // No `mediaDevices` (an insecure page), no camera, or no permission.
        if (!stopped) callbacks.current.onDenied()
        return
      }
      const video = videoRef.current
      if (stopped || video === null) {
        for (const each of stream.getTracks()) each.stop()
        return
      }
      video.srcObject = stream
      await video.play().catch(() => {})
      setTrack(stream.getVideoTracks()[0] ?? null)
      // The ponyfill's decoder failed to load: the camera app still reads it.
      const detector = await createDetector().catch(() => null)
      if (detector === null) {
        if (!stopped) callbacks.current.onDenied()
        return
      }

      const scan = async () => {
        if (stopped) return
        const codes =
          video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
            ? await detector.detect(video).catch(() => [])
            : []
        const [code] = codes
        if (stopped) return
        if (code === undefined) {
          timer = setTimeout(scan, scanIntervalMs)
          return
        }
        const fragment = fragmentFromScannedText(
          code.rawValue,
          window.location.origin
        )
        if (fragment === null) callbacks.current.onForeign(code.rawValue)
        else callbacks.current.onLink(fragment)
      }
      void scan()
    }

    void start()
    return () => {
      stopped = true
      clearTimeout(timer)
      for (const each of stream?.getTracks() ?? []) each.stop()
    }
  }, [])

  const torchSupported =
    (track?.getCapabilities?.() as TorchCapabilities | undefined)?.torch ===
    true

  const toggleTorch = () => {
    if (track === null) return
    const torch = !torchOn
    const constraints: TorchConstraintSet = { torch }
    track
      .applyConstraints({ advanced: [constraints] })
      .then(() => setTorchOn(torch))
      .catch(() => {})
  }

  return (
    <>
      <div className="heading compact">
        <h1 className="title-md">{t("scanner.title")}</h1>
        <p className="text muted">{t("scanner.lead")}</p>
      </div>
      <div className="viewfinder">
        <video ref={videoRef} muted playsInline />
        <div className="viewfinder-frame" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        {torchSupported && (
          <button
            type="button"
            className="viewfinder-button torch"
            aria-label={t("scanner.torch")}
            aria-pressed={torchOn}
            onClick={toggleTorch}
          >
            <Flashlight size={20} aria-hidden />
          </button>
        )}
        <button
          type="button"
          className="viewfinder-button close"
          aria-label={t("scanner.close")}
          onClick={onClose}
        >
          <X size={20} aria-hidden />
        </button>
        <span className="viewfinder-hint">{t("scanner.hint")}</span>
      </div>
    </>
  )
}

import { Flashlight, FlashlightOff } from "lucide-react"
import { useTranslation } from "@/hooks/use-translation.ts"

export function ScannerTorchButton({
  torchOn,
  onToggle,
}: {
  readonly torchOn: boolean
  readonly onToggle: () => void
}) {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      aria-label={t(torchOn ? "scanner.torch.off" : "scanner.torch.on")}
      aria-pressed={torchOn}
      onClick={onToggle}
      className="absolute right-3 bottom-3 rounded-full bg-black/60 p-2.5 text-white"
    >
      {torchOn ? (
        <FlashlightOff className="size-5" />
      ) : (
        <Flashlight className="size-5" />
      )}
    </button>
  )
}

import Copy from "lucide-react-native/icons/copy"
import { useCopyToClipboard } from "../hooks/use-copy-to-clipboard.ts"
import { Button } from "./ui/button.tsx"

/**
 * The copy button beside a value, as web draws it in its copy rows (the
 * payment detail identifiers): a ghost icon button with
 * lucide `Copy` at web's `icon-xs`. Messages arrive translated.
 */
export function CopyLink({
  value,
  "aria-label": ariaLabel,
  copied,
  failed,
}: {
  readonly value: string
  readonly "aria-label": string
  readonly copied: string
  readonly failed: string
}) {
  const copy = useCopyToClipboard()
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      iconStart={Copy}
      aria-label={ariaLabel}
      onPress={() => void copy(value, { copied, failed })}
    />
  )
}

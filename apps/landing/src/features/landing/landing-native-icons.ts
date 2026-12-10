import { DownloadIcon, type LucideIcon, StoreIcon, ZapIcon } from "lucide-react"
import type { NativeWayInId } from "@/core/landing-site.ts"

/**
 * Each place the native app comes from, by its icon. A plain module: a server
 * component reading it from a client module would get a client reference,
 * which it cannot index.
 */
export const nativeWayInIcons = {
  googlePlay: StoreIcon,
  zapstore: ZapIcon,
  apk: DownloadIcon,
} satisfies Record<NativeWayInId, LucideIcon>

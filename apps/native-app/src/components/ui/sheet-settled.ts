import { createContext } from "react"

/**
 * Inside a `ui/dialog` sheet, whether it has finished sliding in; `null`
 * outside one. On Android a field focused as its sheet moved into place lost
 * focus at once, so `ui/input`'s `autoFocus` waits for `true` there. A module
 * of its own so that `ui/input` need not load `ui/dialog`.
 */
export const SheetSettledContext = createContext<boolean | null>(null)

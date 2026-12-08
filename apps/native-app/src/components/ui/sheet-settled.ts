import { createContext } from "react"

/**
 * Inside a `ui/dialog` sheet, whether it has finished sliding in; `null`
 * outside one. On Android a field focused as its sheet moved into place lost
 * focus at once, so `ui/input`'s `autoFocus` waits for `true` there. A module
 * of its own so that `ui/input` does not load `ui/dialog`: the kit's sheets
 * loaded in another order have opened invisible on a device (`entry.ts`).
 */
export const SheetSettledContext = createContext<boolean | null>(null)

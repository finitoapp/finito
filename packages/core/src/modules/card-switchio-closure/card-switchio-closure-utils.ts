import { createIdFromString } from "@evolu/common"
import { isComgateUnknownOutcome } from "../../integrations/comgate/comgate-terminal-client.ts"
import type { SwitchioClosure } from "../../switchio.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { CloseComgateCardTerminalError } from "./card-switchio-closure-actions.ts"
import type { CardSwitchioClosureId } from "./card-switchio-closure-types.ts"

/**
 * The id of a closure restored from a build that minted no closure id before
 * launching the terminal, derived from the device that closed it and what
 * the terminal answered, as that build recorded it — so its promise's row and
 * the restored one are still one row. Every new closure has an id of its own
 * instead (payment/0008): two closures with the same batch number and no
 * terminal time would derive the same id.
 */
export const createCardSwitchioClosureId = ({
  deviceId,
  closure,
}: {
  readonly deviceId: DeviceId
  readonly closure: Pick<SwitchioClosure, "batchNumber" | "terminalDateTime">
}): CardSwitchioClosureId =>
  createIdFromString<"CardSwitchioClosure">(
    JSON.stringify({
      deviceId,
      batchNumber: closure.batchNumber,
      terminalDateTime: closure.terminalDateTime,
    })
  )

/**
 * The id of a Comgate closure (comgate/0007), derived from the terminal's
 * login and the batch number Comgate gave it, so the same answer written
 * twice is one row.
 */
export const createComgateClosureId = ({
  terminalId,
  batchNumber,
}: {
  readonly terminalId: string
  readonly batchNumber: number
}): CardSwitchioClosureId =>
  createIdFromString<"CardSwitchioClosure">(
    JSON.stringify({ comgate: terminalId, batchNumber })
  )

/**
 * Whether a failed Comgate closing may still have closed the batch, which
 * staff must then check in Comgate's portal (comgate/0007): the payment's
 * rule for an unknown outcome (`isComgateUnknownOutcome`, comgate/0003) —
 * no answer, an unreadable one, a server error without the closing's own
 * 1500 failure. Comgate's 1500 (`ComgateClosingFailedError`) says the
 * closing did not happen, and the checks before Comgate is asked reach it
 * not at all.
 */
export const isComgateClosureOutcomeUnknown = (
  error: CloseComgateCardTerminalError
): boolean => {
  switch (error.type) {
    case "CardSwitchioClosureAccountNotFound":
    case "CardSwitchioNotComgate":
    case "ComgateLoginMissing":
    case "ComgateClosingFailedError":
      return false
    default:
      return isComgateUnknownOutcome(error)
  }
}

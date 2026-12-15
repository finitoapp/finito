import { takeNewNumberingCode } from "@payky/core/modules/numbering-code/numbering-code-actions"
import {
  type NumberingCodeListRow,
  numberingPeersQuery,
} from "@payky/core/modules/numbering-code/numbering-code-queries"
import { sharedCodes } from "@payky/core/modules/numbering-code/numbering-code-utils"
import {
  codeLetter,
  type NumberingCodeIndex,
} from "@payky/core/modules/shared/numbering"
import { useAtomValue } from "jotai"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { View } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { useNumberingCode } from "./use-numbering-code.ts"

/**
 * The warning that this device numbers under a code another device numbers
 * under too (device/0001), with the way out: a new code for this device.
 * Numbering goes on meanwhile, so it only warns. Nothing while the code is
 * this device's alone, so a screen can place it without leaving a gap.
 */
export function HomeNumberingCollisionAlert() {
  const deviceId = useAtomValue(accountAtom).device.id
  const codes = useEvoluQuery(numberingPeersQuery(deviceId)).data
  const code = useNumberingCode(codes)
  if (code === null || !sharedCodes(codes).has(code)) return null
  return (
    <View px={16} mb={12}>
      <NumberingCollisionAlert codes={codes} code={code} />
    </View>
  )
}

export function NumberingCollisionAlert({
  codes,
  code,
}: {
  readonly code: NumberingCodeIndex
  readonly codes: ReadonlyArray<NumberingCodeListRow>
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { require } = useRequirePermission()
  const deviceId = useAtomValue(accountAtom).device.id
  const [pending, setPending] = useState(false)

  const devices = codes
    .filter((row) => row.codeIndex === code)
    .map(
      (row) => row.deviceName ?? t("settings.documentNumbering.codes.unnamed")
    )
    .join(", ")

  const takeNew = async () => {
    // Home shows it to staff too; a new code is the settings' to give (device/0001).
    if (!(await require("settings", "access.action.takeNumberingCode"))) return
    setPending(true)
    await runToast(async (run) => {
      await run.ok(takeNewNumberingCode({ deviceId, expectedCode: code }))
    })
    setPending(false)
  }

  return (
    <Alert variant="warning" icon={TriangleAlert}>
      <AlertTitle>
        {t("settings.documentNumbering.collision.title", {
          code: codeLetter(code),
        })}
      </AlertTitle>
      <AlertDescription>
        {t("settings.documentNumbering.collision.description", { devices })}
      </AlertDescription>
      <AlertAction>
        <Button
          size="sm"
          label={t("settings.documentNumbering.collision.takeNew")}
          pending={pending}
          onPress={() => void takeNew()}
        />
      </AlertAction>
    </Alert>
  )
}

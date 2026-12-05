import { changePin } from "@payky/core/modules/access/access-actions"
import { useState } from "react"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "../../../components/ui/card.tsx"
import { useAccess, useRequirePermission } from "../../../core/use-access.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { NewPinFields, useNewPin } from "./new-pin-fields.tsx"

/**
 * Replaces the owner PIN (access/0001), on its own screen opened from
 * Settings → Devices; the PIN is never cleared.
 */
export function ChangePinPage() {
  const { accountId } = useAccess()
  // Keyed by account, so an account switch drops the typed digits.
  return <ChangePin key={accountId} />
}

function ChangePin() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { requirePin } = useRequirePermission()
  const newPin = useNewPin()
  const [pending, setPending] = useState(false)

  const save = async () => {
    const pin = newPin.check.pin
    if (pin === null || pending) return
    setPending(true)
    // Always the current PIN first, even on a device with `admin`
    // (access/0001): a device set to Owner by mistake must not be able to
    // lock the owner out. Awaited before the new PIN reaches the core hash.
    if (!(await requirePin("access.action.changePin"))) {
      setPending(false)
      return
    }
    const saved = await runToast(async (run) => {
      await run.ok(changePin(pin))
    })
    // The digits are done with once submitted, saved or not.
    newPin.clear()
    setPending(false)
    if (saved) goBack()
  }

  return (
    <Screen>
      <FadeHeader title={t("access.changePin")} />
      <Card>
        <CardHeader>
          <CardDescription>{t("access.changePin.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <NewPinFields state={newPin} disabled={pending} />
        </CardContent>
        <CardFooter justify="flex-end" gap={8}>
          <Button
            variant="ghost"
            label={t("access.cancel")}
            disabled={pending}
            onPress={goBack}
          />
          <Button
            label={t("access.save")}
            pending={pending}
            disabled={newPin.check.pin === null}
            onPress={() => {
              void save()
            }}
          />
        </CardFooter>
      </Card>
    </Screen>
  )
}

import { roleOfDevice } from "@payky/app-shared/access-form"
import { maxFailedPinAttempts } from "@payky/core/modules/access/access-types"
import {
  renameDevice,
  unblockDevice,
} from "@payky/core/modules/device/device-actions"
import type { DeviceListRow } from "@payky/core/modules/device/device-queries"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import Ban from "lucide-react-native/icons/ban"
import LockOpen from "lucide-react-native/icons/lock-open"
import { useState } from "react"
import { View, YStack } from "tamagui"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { DialogFooter } from "../../../components/ui/dialog.tsx"
import { Field, FieldLabel } from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { shape } from "../../../theme/tokens.ts"
import { customRoleIcon, deviceRoleIcons } from "./device-role.tsx"

/**
 * Unblocks another device's PIN entry (access/0006). The current PIN even on
 * a device with `admin` (access/0001), awaited before the Task writes the
 * fresh token. This device never offers it: blocked, it cannot take a PIN.
 */
export function useUnblockDevice() {
  const runToast = useRunToast()
  const { requirePin } = useRequirePermission()

  const unblock = async (device: DeviceListRow) => {
    if (!(await requirePin("access.action.unblock"))) return
    await runToast(async (run) => {
      await run.ok(unblockDevice(device.id))
    })
  }
  return unblock
}

/** Another device whose PIN entry is blocked, with its unblock (access/0006). */
export function BlockedDeviceAlert({
  device,
}: {
  readonly device: DeviceListRow
}) {
  const { t } = useTranslation()
  const unblock = useUnblockDevice()

  return (
    <Alert variant="destructive" icon={Ban}>
      <AlertTitle>
        {t("access.list.blocked.title", { name: device.name })}
      </AlertTitle>
      <AlertDescription>
        {t("access.list.blocked.description", { count: maxFailedPinAttempts })}
      </AlertDescription>
      <AlertAction>
        <Button
          size="sm"
          variant="outline"
          iconStart={LockOpen}
          label={t("access.device.unblock")}
          onPress={() => {
            void unblock(device)
          }}
        />
      </AlertAction>
    </Alert>
  )
}

/**
 * A device's role icon on an accent tile (access/0015), the leading tile of
 * its row and of its detail; a device on no role gets the neutral one.
 */
export function DeviceRoleTile({
  device,
  size = 40,
}: {
  readonly device: Pick<DeviceListRow, "role" | "defaultPermissions">
  readonly size?: number
}) {
  const role = roleOfDevice(device)
  return (
    <View
      w={size}
      h={size}
      rounded={shape.control}
      bg={role === null ? "neutral-soft" : "accent"}
      items="center"
      justify="center"
    >
      <Icon
        icon={role === null ? customRoleIcon : deviceRoleIcons[role]}
        size={size / 2}
        color={role === null ? "color" : "accent-text"}
      />
    </View>
  )
}

/** What kind of device it is, or `undefined` when nothing is known. */
export const deviceDetails = (device: DeviceListRow): string | undefined => {
  const details = [device.deviceType, device.browserName, device.osName]
    .filter((value) => value !== null)
    .join(" · ")
  return details === "" ? undefined : details
}

/** Renames a device (synced, access/0004), in its rename dialog. */
export function RenameForm({
  device,
  onClose,
}: {
  readonly device: DeviceListRow
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [name, setName] = useState<string>(device.name)
  const [pending, setPending] = useState(false)
  const parsed = NonEmptyString255Schema.safeParse(name.trim())

  const save = async () => {
    if (!parsed.success) return
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(renameDevice({ id: device.id, name: parsed.data }))
    })
    setPending(false)
    if (saved) onClose()
  }

  return (
    <YStack gap={16}>
      <Field>
        <FieldLabel>{t("access.device.name")}</FieldLabel>
        <Input
          value={name}
          maxLength={255}
          disabled={pending}
          onChangeText={setName}
          onSubmitEditing={() => void save()}
        />
      </Field>
      <DialogFooter>
        <Button
          variant="ghost"
          label={t("access.cancel")}
          disabled={pending}
          onPress={onClose}
        />
        <Button
          label={t("access.save")}
          pending={pending}
          disabled={!parsed.success}
          onPress={() => void save()}
        />
      </DialogFooter>
    </YStack>
  )
}

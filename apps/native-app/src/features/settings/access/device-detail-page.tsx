import {
  deviceRoleOrder,
  isCustomizedForRole,
  roleOfDevice,
  withPermission,
} from "@payky/app-shared/access-form"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type DeviceRole,
  deviceRolePermissions,
  type Permission,
} from "@payky/core/modules/access/access-types"
import { decodePermissions } from "@payky/core/modules/access/access-utils"
import {
  removeDevice,
  setDeviceDefaultPermissions,
  setDeviceRole,
} from "@payky/core/modules/device/device-actions"
import {
  type DeviceListRow,
  devicesQuery,
} from "@payky/core/modules/device/device-queries"
import { useLocalSearchParams } from "expo-router"
import Ban from "lucide-react-native/icons/ban"
import Pencil from "lucide-react-native/icons/pencil"
import RotateCcw from "lucide-react-native/icons/rotate-ccw"
import Trash from "lucide-react-native/icons/trash"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { NotFoundCard } from "../../../components/not-found-card.tsx"
import { Screen } from "../../../components/screen.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  RadioGroup,
  RadioGroupItem,
} from "../../../components/ui/radio-group.tsx"
import {
  deviceRoleDescriptionKeys,
  deviceRoleLabelKeys,
  permissionDescriptionKeys,
  permissionLabelKeys,
} from "../../../core/access-labels.ts"
import { useAccess, useRequirePermission } from "../../../core/use-access.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import {
  BlockedDeviceAlert,
  DeviceRoleTile,
  deviceDetails,
  RenameForm,
} from "./device-parts.tsx"
import { deviceRoleIcons } from "./device-role.tsx"

/** The permissions in the groups a device's screen shows them in. */
const permissionGroups = [
  {
    titleKey: "access.detail.group.sales",
    permissions: ["sell", "activity", "discard"],
  },
  { titleKey: "access.detail.group.money", permissions: ["refund", "confirm"] },
  {
    titleKey: "access.detail.group.management",
    permissions: ["stats", "catalog", "settings", "admin"],
  },
] as const satisfies ReadonlyArray<{
  readonly titleKey: TranslationKey
  readonly permissions: ReadonlyArray<Permission>
}>

/**
 * One device of the account (access/0015), opened from Settings → Devices:
 * its name, what it is, its role and, while the lock is on, what it may do
 * without the PIN, each change saved at once; its unblock and its removal.
 * Native only: web edits devices in dialogs on its list.
 */
export function DeviceDetailPage() {
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: devices } = useEvoluQuery(devicesQuery)
  const device = devices.find((row) => row.id === id)

  // Removed meanwhile, here or on another device.
  if (device === undefined) {
    return (
      <Screen>
        <FadeHeader title={t("devices.title")} />
        <NotFoundCard messageKey="access.detail.notFound" />
      </Screen>
    )
  }
  return <DeviceDetail key={device.id} device={device} />
}

function DeviceDetail({ device }: { readonly device: DeviceListRow }) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const { requirePin } = useRequirePermission()
  const { deviceId, enabled: accessControlOn } = useAccess()
  const [renaming, setRenaming] = useState(false)
  const thisDevice = device.id === deviceId
  const details = deviceDetails(device)

  // Removing a device signs it out of the account (access/0013), so it
  // takes the PIN, even on a device with `admin`, once there is one; the row's
  // permissions are cleared together with the delete.
  const remove = async () => {
    if (accessControlOn && !(await requirePin("access.action.removeDevice"))) {
      return
    }
    const confirmed = await confirm({
      title: t("access.device.remove.title", { name: device.name }),
      description: t("access.device.remove.description"),
      confirmLabel: t("access.device.remove.confirm"),
      cancelLabel: t("access.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return
    const removed = await runToast(async (run) => {
      await run.ok(removeDevice(device.id))
    })
    if (removed) goBack()
  }

  return (
    <Screen>
      <FadeHeader
        title={device.name}
        endAddon={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("access.device.rename")}
            onPress={() => setRenaming(true)}
          >
            <Icon icon={Pencil} />
          </Button>
        }
      />
      <YStack items="center" gap={8}>
        <DeviceRoleTile device={device} size={56} />
        {details === undefined ? null : (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {details}
          </Text>
        )}
        <XStack gap={8} flexWrap="wrap" justify="center">
          {thisDevice ? (
            <Badge variant="outline" label={t("access.device.this")} />
          ) : null}
          {device.pinBlockedAt !== null ? (
            <Badge
              variant="destructive"
              icon={Ban}
              label={t("access.device.blocked")}
            />
          ) : null}
        </XStack>
      </YStack>
      {device.pinBlockedAt !== null && !thisDevice ? (
        <BlockedDeviceAlert device={device} />
      ) : null}
      <RoleCard device={device} thisDevice={thisDevice} />
      <PermissionsCard
        device={device}
        thisDevice={thisDevice}
        accessControlOn={accessControlOn}
      />
      {thisDevice ? null : (
        <Button
          variant="destructive"
          iconStart={Trash}
          label={t("access.detail.remove")}
          onPress={() => {
            void remove()
          }}
        />
      )}
      {renaming ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setRenaming(false)
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("access.device.rename")}</DialogTitle>
            </DialogHeader>
            <RenameForm device={device} onClose={() => setRenaming(false)} />
          </DialogContent>
        </Dialog>
      ) : null}
    </Screen>
  )
}

/**
 * Asks before one tap takes `admin` away from this device while the lock is
 * on: the access gate would cover the screen with the PIN at once, and only
 * the PIN gives it back.
 */
function useConfirmKeepingAdmin(
  device: DeviceListRow,
  thisDevice: boolean
): (next: ReadonlySet<Permission>) => Promise<boolean> {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { enabled } = useAccess()
  return async (next) => {
    const losesAdmin =
      enabled &&
      thisDevice &&
      decodePermissions(device.defaultPermissions).has("admin") &&
      !next.has("admin")
    if (!losesAdmin) return true
    return await confirm({
      title: t("access.detail.loseAdmin.title"),
      description: t("access.detail.loseAdmin.description"),
      confirmLabel: t("access.detail.loseAdmin.confirm"),
      cancelLabel: t("access.cancel"),
    })
  }
}

/** The role as choice cards; choosing one resets the permissions to it. */
function RoleCard({
  device,
  thisDevice,
}: {
  readonly device: DeviceListRow
  readonly thisDevice: boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmKeepingAdmin = useConfirmKeepingAdmin(device, thisDevice)
  const role = useInlineChoice<DeviceRole | null>(
    roleOfDevice(device),
    (next) =>
      runToast(async (run) => {
        if (next !== null) {
          await run.ok(setDeviceRole({ id: device.id, role: next }))
        }
      })
  )
  const title = t("access.detail.role.title")

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <RadioGroup<DeviceRole>
          aria-label={title}
          value={role.value}
          disabled={role.saving}
          onValueChange={(next) => {
            void (async () => {
              if (
                await confirmKeepingAdmin(new Set(deviceRolePermissions[next]))
              ) {
                await role.choose(next)
              }
            })()
          }}
        >
          {deviceRoleOrder.map((option) => (
            <FieldLabel key={option}>
              <Field orientation="horizontal" gap={12}>
                <RadioGroupItem value={option} />
                <Icon icon={deviceRoleIcons[option]} />
                <FieldContent>
                  <FieldTitle>{t(deviceRoleLabelKeys[option])}</FieldTitle>
                  <FieldDescription>
                    {t(deviceRoleDescriptionKeys[option])}
                  </FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  )
}

/**
 * What the device may do without the PIN, a switch per permission; an edit
 * keeps the role and marks the device customized for it, with the way back
 * (access/0015). Permissions apply only with the lock on, so with it off
 * the card only says so.
 */
function PermissionsCard({
  device,
  thisDevice,
  accessControlOn,
}: {
  readonly device: DeviceListRow
  readonly thisDevice: boolean
  readonly accessControlOn: boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmKeepingAdmin = useConfirmKeepingAdmin(device, thisDevice)
  const role = roleOfDevice(device)
  const granted = useInlineChoice<ReadonlySet<Permission>>(
    decodePermissions(device.defaultPermissions),
    (permissions) =>
      runToast(async (run) => {
        await run.ok(
          setDeviceDefaultPermissions({ id: device.id, permissions })
        )
      })
  )
  const [resetting, setResetting] = useState(false)
  const reset = async (to: DeviceRole) => {
    if (!(await confirmKeepingAdmin(new Set(deviceRolePermissions[to])))) {
      return
    }
    setResetting(true)
    await runToast(async (run) => {
      await run.ok(setDeviceRole({ id: device.id, role: to }))
    })
    setResetting(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("access.detail.permissions.title")}</CardTitle>
        <CardDescription>
          {t(
            accessControlOn
              ? "access.detail.permissions.description"
              : "access.detail.permissions.off"
          )}
        </CardDescription>
      </CardHeader>
      {accessControlOn ? (
        <CardContent gap={16}>
          {role !== null && isCustomizedForRole(role, granted.value) ? (
            <XStack items="center" justify="space-between" gap={8}>
              <Text
                flex={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t("access.detail.customized")}
              </Text>
              <Button
                size="sm"
                variant="outline"
                iconStart={RotateCcw}
                label={t("access.detail.reset")}
                disabled={granted.saving || resetting}
                onPress={() => void reset(role)}
              />
            </XStack>
          ) : null}
          {permissionGroups.map((group) => (
            <YStack key={group.titleKey} gap={4}>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                fontWeight={fontWeight.bold}
                letterSpacing={1}
                textTransform="uppercase"
                color="muted-foreground"
                role="heading"
              >
                {t(group.titleKey)}
              </Text>
              {group.permissions.map((permission) => (
                <SwitchRow
                  key={permission}
                  label={t(permissionLabelKeys[permission])}
                  description={t(permissionDescriptionKeys[permission])}
                  checked={granted.value.has(permission)}
                  disabled={granted.saving}
                  onCheckedChange={(checked) => {
                    const next = withPermission(
                      granted.value,
                      permission,
                      checked
                    )
                    void (async () => {
                      if (await confirmKeepingAdmin(next)) {
                        await granted.choose(next)
                      }
                    })()
                  }}
                />
              ))}
            </YStack>
          ))}
          {granted.value.has("admin") ? (
            <Alert variant="destructive" icon={TriangleAlert}>
              <AlertDescription>
                {t("access.device.adminWarning")}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  )
}

import {
  isCustomizedForRole,
  roleOfDevice,
  sortDevicesByRole,
} from "@payky/app-shared/access-form"
import { disableAccessControl } from "@payky/core/modules/access/access-actions"
import { decodePermissions } from "@payky/core/modules/access/access-utils"
import {
  type DeviceListRow,
  devicesQuery,
} from "@payky/core/modules/device/device-queries"
import { router } from "expo-router"
import KeyRound from "lucide-react-native/icons/key-round"
import Lock from "lucide-react-native/icons/lock"
import LockOpen from "lucide-react-native/icons/lock-open"
import Plus from "lucide-react-native/icons/plus"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Switch } from "../../../components/ui/switch.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../../components/vertical-nav.tsx"
import { deviceRoleLabelKeys } from "../../../core/access-labels.ts"
import { useAccess, useRequirePermission } from "../../../core/use-access.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { BlockedDeviceAlert, DeviceRoleTile } from "./device-parts.tsx"

/**
 * Settings → Devices (access/0001, access/0015) in Finito: another device
 * whose PIN is blocked, this device, the others by role, adding one, and
 * the PIN lock below them. A row opens the device's own screen, where its
 * role and permissions are set. The route is `admin` (access/0002). Web
 * keeps access/0013's single page for now.
 */
export function AccessSettingsPage() {
  const { t } = useTranslation()
  const { deviceId, enabled } = useAccess()
  const { data: devices } = useEvoluQuery(devicesQuery)
  const thisDevice = devices.filter((device) => device.id === deviceId)
  const others = sortDevicesByRole(
    devices.filter((device) => device.id !== deviceId)
  )
  const toItem = (device: DeviceListRow) => deviceItem(device, enabled, t)

  return (
    <Screen>
      <FadeHeader title={t("devices.title")} />
      {others
        .filter((device) => device.pinBlockedAt !== null)
        .map((device) => (
          <BlockedDeviceAlert key={device.id} device={device} />
        ))}
      {thisDevice.length === 0 ? null : (
        <VerticalNav
          title={t("access.device.this")}
          items={thisDevice.map(toItem)}
        />
      )}
      {others.length === 0 ? null : (
        <VerticalNav
          title={t("access.list.others")}
          items={others.map(toItem)}
          testID="access-devices"
        />
      )}
      {/* Sends this account to the new device by QR (account/0012). */}
      <Button
        variant="secondary"
        iconStart={Plus}
        label={t("access.devices.add")}
        onPress={() => router.push("/settings/access/add-device")}
      />
      <PinLockSection enabled={enabled} />
    </Screen>
  )
}

/**
 * A device's row: its role tile, name and blocked badge, and its role,
 * marked customized only while the lock is on, as permissions apply only
 * then.
 */
const deviceItem = (
  device: DeviceListRow,
  accessControlOn: boolean,
  t: ReturnType<typeof useTranslation>["t"]
): VerticalNavItem => {
  const role = roleOfDevice(device)
  const roleLabel = t(
    role === null ? "access.preset.custom" : deviceRoleLabelKeys[role]
  )
  const customized =
    accessControlOn &&
    role !== null &&
    isCustomizedForRole(role, decodePermissions(device.defaultPermissions))
  return {
    id: device.id,
    kind: "link",
    href: `/settings/access/device/${device.id}`,
    accessibilityLabel: device.name,
    icon: <DeviceRoleTile device={device} />,
    label: (
      <YStack gap={4}>
        <XStack gap={8} items="center" flexWrap="wrap">
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            numberOfLines={1}
          >
            {device.name}
          </Text>
          {device.pinBlockedAt === null ? null : (
            <Badge variant="destructive" label={t("access.device.blocked")} />
          )}
        </XStack>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
          numberOfLines={1}
        >
          {customized
            ? t("access.list.customized", { role: roleLabel })
            : roleLabel}
        </Text>
      </YStack>
    ),
  }
}

/**
 * The PIN lock's switch. Turning it on opens the wizard on its own screen
 * (access/0015) and the switch stays off until the wizard saves; turning it
 * off asks for the PIN first.
 */
function PinLockSection({ enabled }: { readonly enabled: boolean }) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { requirePin } = useRequirePermission()

  // Always the current PIN, even on a device with `admin` (access/0001),
  // awaited before the Task; the PIN is kept for turning it on again.
  const turnOff = async () => {
    if (!(await requirePin("access.action.disable"))) return
    await runToast(async (run) => {
      await run.ok(disableAccessControl())
    })
  }

  const switchLabel = t("access.list.lock.switch")
  const items: ReadonlyArray<VerticalNavItem> = [
    {
      id: "lock",
      kind: "static",
      icon: <Icon icon={enabled ? Lock : LockOpen} />,
      accessibilityLabel: switchLabel,
      label: (
        <YStack gap={4}>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {switchLabel}
          </Text>
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {t(enabled ? "access.list.lock.on" : "access.list.lock.off")}
          </Text>
        </YStack>
      ),
      action: (
        <Switch
          checked={enabled}
          aria-label={switchLabel}
          onCheckedChange={(next) => {
            if (next) router.push("/settings/access/turn-on")
            else void turnOff()
          }}
        />
      ),
    },
    ...(enabled
      ? [
          {
            id: "changePin",
            kind: "link",
            href: "/settings/access/change-pin",
            icon: <Icon icon={KeyRound} />,
            label: t("access.list.lock.changePin"),
          } as const,
        ]
      : []),
  ]

  return (
    <YStack gap={8}>
      <VerticalNav title={t("access.list.lock.title")} items={items} />
      <Text
        px={4}
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {t(
          enabled ? "access.list.lock.footer.on" : "access.list.lock.footer.off"
        )}
      </Text>
    </YStack>
  )
}

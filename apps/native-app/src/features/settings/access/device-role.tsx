import { deviceRoleOrder } from "@payky/app-shared/access-form"
import {
  type DeviceRole,
  deviceRolePermissions,
  permissions,
} from "@payky/core/modules/access/access-types"
import type { LucideIcon } from "lucide-react-native"
import Briefcase from "lucide-react-native/icons/briefcase"
import Monitor from "lucide-react-native/icons/monitor"
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal"
import Smartphone from "lucide-react-native/icons/smartphone"
import Tablet from "lucide-react-native/icons/tablet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import {
  deviceRoleLabelKeys,
  permissionLabelKeys,
} from "../../../core/access-labels.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

/** What a device is for, at a glance (access/0015). */
export const deviceRoleIcons = {
  counter: Monitor,
  waiter: Smartphone,
  customerDisplay: Tablet,
  owner: Briefcase,
} satisfies Record<DeviceRole, LucideIcon>

/** A device whose permissions match no role (`roleOfDevice` is `null`). */
export const customRoleIcon: LucideIcon = SlidersHorizontal

/**
 * What a role lets its device do without the PIN, in a few words
 * ("sell, history, discard"; everything, or nothing), for the turn-on
 * wizard and add-device (access/0015).
 */
export function useRoleAllowance(): (role: DeviceRole) => string {
  const { t, language } = useTranslation()
  return (role) => {
    const granted = deviceRolePermissions[role]
    if (granted.length === permissions.length)
      return t("access.wizard.allowsAll")
    if (granted.length === 0) return t("access.wizard.allowsNothing")
    return granted
      .map((permission) => t(permissionLabelKeys[permission]))
      .join(", ")
      .toLocaleLowerCase(language)
  }
}

/**
 * Picks a device's role (access/0015). A device on no role shows "Custom",
 * which cannot be picked back: choosing a role replaces its permissions.
 */
export function DeviceRoleSelect({
  label,
  value,
  onChange,
  fullWidth = false,
}: {
  /** Already translated: whose role this is, for screen readers. */
  readonly label: string
  readonly value: DeviceRole | null
  readonly onChange: (role: DeviceRole) => void
  readonly fullWidth?: boolean
}) {
  const { t } = useTranslation()
  const options = deviceRoleOrder.map((role) => ({
    value: role as DeviceRole | "custom",
    title: t(deviceRoleLabelKeys[role]),
  }))
  if (value === null) {
    options.push({ value: "custom", title: t("access.preset.custom") })
  }

  return (
    <Select
      value={value ?? "custom"}
      onValueChange={(role) => {
        if (role !== "custom") onChange(role)
      }}
      items={Object.fromEntries(
        options.map((option) => [option.value, option.title])
      )}
    >
      <SelectTrigger fullWidth={fullWidth} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent title={label}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

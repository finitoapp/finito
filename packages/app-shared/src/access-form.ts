import {
  type AccessPreset,
  accessPresets,
  type DeviceRole,
  deviceRolePermissions,
  type Permission,
} from "@payky/core/modules/access/access-types"
import {
  decodePermissions,
  type Pin,
  PinSchema,
} from "@payky/core/modules/access/access-utils"
import type { DeviceId } from "@payky/core/modules/device/device-types"

/** The order presets are offered in. */
export const accessPresetOrder: ReadonlyArray<AccessPreset> = [
  "none",
  "basic",
  "staff",
  "shiftLead",
  "manager",
  "owner",
]

const samePermissions = (
  expected: ReadonlyArray<Permission>,
  granted: ReadonlySet<Permission>
) =>
  expected.length === granted.size &&
  expected.every((permission) => granted.has(permission))

/** The preset a set of permissions equals, if any. */
export const presetOf = (
  granted: ReadonlySet<Permission>
): AccessPreset | null =>
  accessPresetOrder.find((preset) =>
    samePermissions(accessPresets[preset], granted)
  ) ?? null

/** The order roles are offered and devices listed in (access/0015). */
export const deviceRoleOrder: ReadonlyArray<DeviceRole> = [
  "counter",
  "waiter",
  "customerDisplay",
  "owner",
]

interface DeviceWithRole {
  readonly role: DeviceRole | null
  readonly defaultPermissions: string | null
}

/**
 * The role a device shows (access/0015): the one stored, else the one its
 * permissions equal, so a device set up from a preset before roles shows
 * one; `null` is Custom. No permissions at all is every device before
 * access control was first turned on, so only a stored role says customer
 * display.
 */
export const roleOfDevice = (device: DeviceWithRole): DeviceRole | null => {
  if (device.role !== null) return device.role
  const granted = decodePermissions(device.defaultPermissions)
  if (granted.size === 0) return null
  return (
    deviceRoleOrder.find((role) =>
      samePermissions(deviceRolePermissions[role], granted)
    ) ?? null
  )
}

/** Permissions edited by hand away from the role's (access/0015). */
export const isCustomizedForRole = (
  role: DeviceRole,
  granted: ReadonlySet<Permission>
): boolean => !samePermissions(deviceRolePermissions[role], granted)

/** A copy of `current` with one permission granted or taken away. */
export const withPermission = (
  current: ReadonlySet<Permission>,
  permission: Permission,
  granted: boolean
): ReadonlySet<Permission> => {
  const next = new Set(current)
  if (granted) next.add(permission)
  else next.delete(permission)
  return next
}

/** A PIN field takes digits only, at most the 8 a PIN can have. */
export const sanitizePinInput = (text: string): string =>
  text.replaceAll(/\D/gu, "").slice(0, 8)

export interface NewPinCheck {
  /** The PIN once both fields agree and it is 4-8 digits, else `null`. */
  readonly pin: Pin | null
  /** The first field holds something that is not a valid PIN (yet). */
  readonly invalid: boolean
  /** The repeat differs from the first field. */
  readonly mismatch: boolean
}

/** Validates a new PIN typed twice (access/0001: 4-8 digits). */
export const checkNewPin = (pin: string, repeat: string): NewPinCheck => {
  const parsed = PinSchema.safeParse(pin)
  return {
    pin: parsed.success && pin === repeat ? parsed.data : null,
    invalid: pin !== "" && !parsed.success,
    mismatch: repeat !== "" && repeat !== pin,
  }
}

/**
 * What the turn-on wizard saves for each listed device (access/0004): the
 * chosen preset, Basic for a device the owner left alone.
 */
export const wizardDeviceDefaults = (
  devices: ReadonlyArray<{ readonly id: DeviceId }>,
  presets: Readonly<Record<DeviceId, AccessPreset>>
): ReadonlyArray<{
  readonly id: DeviceId
  readonly permissions: ReadonlyArray<Permission>
}> =>
  devices.map((device) => ({
    id: device.id,
    permissions: accessPresets[presets[device.id] ?? "basic"],
  }))

/**
 * What Finito's turn-on wizard saves for each listed device (access/0015):
 * the role chosen, else the device's role (`roleOfDevice`). A device on
 * neither — every device before access control was first turned on, this
 * one included — starts as a waiter's phone, which sells but refunds and
 * confirms nothing without the PIN. A device that keeps its stored role
 * keeps the permissions it holds, so hand edits survive turning the lock
 * off and on again.
 */
export const wizardDeviceRoles = (
  devices: ReadonlyArray<DeviceWithRole & { readonly id: DeviceId }>,
  roles: Readonly<Record<DeviceId, DeviceRole>>
): ReadonlyArray<{
  readonly id: DeviceId
  readonly role: DeviceRole
  readonly permissions: ReadonlyArray<Permission>
}> =>
  devices.map((device) => {
    const role = roles[device.id] ?? roleOfDevice(device) ?? "waiter"
    const permissions =
      role === device.role
        ? [...decodePermissions(device.defaultPermissions)]
        : deviceRolePermissions[role]
    return { id: device.id, role, permissions }
  })

/**
 * Finito's device list after this device, which its screen pins first
 * (access/0015): by role in `deviceRoleOrder`, Custom last, then by name.
 */
export const sortDevicesByRole = <
  Device extends DeviceWithRole & { readonly name: string },
>(
  devices: ReadonlyArray<Device>
): ReadonlyArray<Device> => {
  const rank = (device: Device) => {
    const role = roleOfDevice(device)
    return role === null
      ? deviceRoleOrder.length
      : deviceRoleOrder.indexOf(role)
  }
  return devices
    .map((device) => ({ device, rank: rank(device) }))
    .sort(
      (a, b) => a.rank - b.rank || a.device.name.localeCompare(b.device.name)
    )
    .map(({ device }) => device)
}

/**
 * The device list in order of what each device may do (access/0013): those
 * with `admin` first, then by how many permissions they hold, then by name.
 */
export const sortDevicesByPermissions = <
  Device extends {
    readonly name: string
    readonly defaultPermissions: string | null
  },
>(
  devices: ReadonlyArray<Device>
): ReadonlyArray<Device> => {
  const rank = (device: Device) => {
    const granted = decodePermissions(device.defaultPermissions)
    return { admin: granted.has("admin") ? 1 : 0, count: granted.size }
  }
  return devices
    .map((device) => ({ device, ...rank(device) }))
    .sort(
      (a, b) =>
        b.admin - a.admin ||
        b.count - a.count ||
        a.device.name.localeCompare(b.device.name)
    )
    .map(({ device }) => device)
}

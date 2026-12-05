import {
  accessPresets,
  deviceRolePermissions,
} from "@payky/core/modules/access/access-types"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import { describe, expect, it } from "vitest"
import {
  accessPresetOrder,
  checkNewPin,
  deviceRoleOrder,
  isCustomizedForRole,
  presetOf,
  roleOfDevice,
  sanitizePinInput,
  sortDevicesByPermissions,
  sortDevicesByRole,
  withPermission,
  wizardDeviceDefaults,
  wizardDeviceRoles,
} from "./access-form.ts"

const deviceId = (value: string) => value as DeviceId

describe("presetOf", () => {
  it("names every preset by its permissions, in any order", () => {
    for (const preset of accessPresetOrder) {
      expect(presetOf(new Set([...accessPresets[preset]].reverse()))).toBe(
        preset
      )
    }
  })

  it("is null for a hand-edited set", () => {
    expect(presetOf(new Set(["sell"]))).toBeNull()
    expect(presetOf(new Set([...accessPresets.basic, "admin"]))).toBeNull()
  })
})

describe("withPermission", () => {
  it("returns a new set and leaves the old one alone", () => {
    const before = new Set<"sell">(["sell"])
    const after = withPermission(before, "admin", true)
    expect([...before]).toEqual(["sell"])
    expect([...after].sort()).toEqual(["admin", "sell"])
    expect([...withPermission(after, "sell", false)]).toEqual(["admin"])
  })
})

describe("sanitizePinInput", () => {
  it("keeps digits only, at most 8", () => {
    expect(sanitizePinInput("12 a34-5678 9")).toBe("12345678")
  })
})

describe("checkNewPin", () => {
  it("accepts a 4-8 digit PIN that is repeated", () => {
    expect(checkNewPin("1234", "1234")).toEqual({
      pin: "1234",
      invalid: false,
      mismatch: false,
    })
  })

  it("gives no PIN until the repeat agrees", () => {
    expect(checkNewPin("1234", "")).toMatchObject({
      pin: null,
      mismatch: false,
    })
    expect(checkNewPin("1234", "123")).toMatchObject({
      pin: null,
      mismatch: true,
    })
  })

  it("rejects a PIN that is too short, with no repeat error while empty", () => {
    expect(checkNewPin("123", "123")).toEqual({
      pin: null,
      invalid: true,
      mismatch: false,
    })
    expect(checkNewPin("", "")).toEqual({
      pin: null,
      invalid: false,
      mismatch: false,
    })
  })
})

describe("wizardDeviceDefaults", () => {
  it("presets every listed device to Basic unless the owner chose", () => {
    const a = deviceId("a")
    const b = deviceId("b")
    expect(
      wizardDeviceDefaults([{ id: a }, { id: b }], { [b]: "owner" })
    ).toEqual([
      { id: a, permissions: accessPresets.basic },
      { id: b, permissions: accessPresets.owner },
    ])
  })
})

describe("sortDevicesByPermissions", () => {
  it("lists admins first, then by how much a device may do, then by name", () => {
    const device = (
      name: string,
      permissions: ReadonlyArray<string> | null
    ) => ({
      name,
      defaultPermissions:
        permissions === null ? null : JSON.stringify(permissions),
    })
    const sorted = sortDevicesByPermissions([
      device("Kiosk", null),
      device("Bar", ["sell"]),
      device("Owner phone", ["admin"]),
      device("Back office", ["sell", "stats", "catalog"]),
      device("Anna's phone", ["sell"]),
      device("Manager", ["admin", "sell"]),
    ])
    expect(sorted.map(({ name }) => name)).toEqual([
      "Manager",
      "Owner phone",
      "Back office",
      "Anna's phone",
      "Bar",
      "Kiosk",
    ])
  })
})

const encoded = (permissions: ReadonlyArray<string>) =>
  permissions.length === 0 ? null : JSON.stringify(permissions)

describe("roleOfDevice", () => {
  it("shows the stored role, however the permissions were edited", () => {
    expect(
      roleOfDevice({ role: "counter", defaultPermissions: '["sell"]' })
    ).toBe("counter")
  })

  it("shows a device without a role the role its permissions match, else Custom", () => {
    for (const role of deviceRoleOrder.filter(
      (role) => role !== "customerDisplay"
    )) {
      expect(
        roleOfDevice({
          role: null,
          defaultPermissions: encoded([...deviceRolePermissions[role]]),
        })
      ).toBe(role)
    }
    expect(
      roleOfDevice({ role: null, defaultPermissions: '["sell","refund"]' })
    ).toBeNull()
  })

  it("shows a device with no permissions and no role as Custom, not as a customer display", () => {
    expect(roleOfDevice({ role: null, defaultPermissions: null })).toBeNull()
  })
})

describe("isCustomizedForRole", () => {
  it("is true only when the permissions differ from the role's", () => {
    expect(
      isCustomizedForRole("waiter", new Set(deviceRolePermissions.waiter))
    ).toBe(false)
    expect(isCustomizedForRole("waiter", new Set(["sell"]))).toBe(true)
    expect(isCustomizedForRole("customerDisplay", new Set())).toBe(false)
  })
})

describe("wizardDeviceRoles", () => {
  it("keeps a device's role and makes an untouched one, this device included, a waiter's phone", () => {
    const untouched = deviceId("untouched")
    const owner = deviceId("owner")
    const chosen = deviceId("chosen")
    const display = deviceId("display")
    expect(
      wizardDeviceRoles(
        [
          { id: untouched, role: null, defaultPermissions: null },
          {
            id: owner,
            role: null,
            defaultPermissions: encoded(accessPresets.owner),
          },
          { id: chosen, role: "owner", defaultPermissions: null },
          { id: display, role: "customerDisplay", defaultPermissions: null },
        ],
        { [chosen]: "counter" }
      )
    ).toEqual([
      {
        id: untouched,
        role: "waiter",
        permissions: deviceRolePermissions.waiter,
      },
      { id: owner, role: "owner", permissions: deviceRolePermissions.owner },
      {
        id: chosen,
        role: "counter",
        permissions: deviceRolePermissions.counter,
      },
      { id: display, role: "customerDisplay", permissions: [] },
    ])
  })

  it("keeps the permissions edited by hand on a device that keeps its role", () => {
    const edited = deviceId("edited")
    const device = {
      id: edited,
      role: "waiter",
      defaultPermissions: '["sell"]',
    } as const
    expect(wizardDeviceRoles([device], {})).toEqual([
      { id: edited, role: "waiter", permissions: ["sell"] },
    ])
    expect(wizardDeviceRoles([device], { [edited]: "waiter" })).toEqual([
      { id: edited, role: "waiter", permissions: ["sell"] },
    ])
    expect(wizardDeviceRoles([device], { [edited]: "counter" })).toEqual([
      {
        id: edited,
        role: "counter",
        permissions: deviceRolePermissions.counter,
      },
    ])
  })
})

describe("sortDevicesByRole", () => {
  it("lists devices by role, Custom last, then by name", () => {
    const device = (
      name: string,
      role: (typeof deviceRoleOrder)[number] | null,
      permissions: ReadonlyArray<string> = []
    ) => ({ name, role, defaultPermissions: encoded(permissions) })
    const sorted = sortDevicesByRole([
      device("Odd one", null, ["sell", "refund"]),
      device("Owner phone", "owner"),
      device("Display", "customerDisplay"),
      device("Bara's phone", null, accessPresets.staff),
      device("Anna's phone", "waiter"),
      device("Till", "counter", ["sell"]),
    ])
    expect(sorted.map(({ name }) => name)).toEqual([
      "Till",
      "Anna's phone",
      "Bara's phone",
      "Display",
      "Owner phone",
      "Odd one",
    ])
  })
})

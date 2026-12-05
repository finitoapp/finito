import { readFileSync } from "node:fs"
import { permissions } from "@payky/core/modules/access/access-types"
import { expectInOrder } from "@payky/core/testing/source-order"
import { expect, it } from "vitest"

const read = (name: string) =>
  readFileSync(new URL(`./${name}`, import.meta.url), "utf8")

it("asks for confirmation, awaited, before removing a device, and never for this one", () => {
  const detail = read("device-detail-page.tsx")
  expectInOrder(
    detail,
    /const remove = async/,
    /await confirm\(/,
    /if \(!confirmed\) return/,
    /await run\.ok\(removeDevice\(device\.id\)\)/
  )
  expect(detail).toMatch(/variant: "destructive"/u)
  const removeButton = detail.match(
    /\{thisDevice \? null : \(\s*<Button\b([\s\S]*?)\/>/u
  )?.[1]
  expect(removeButton).toMatch(/variant="destructive"/u)
  expect(removeButton).toMatch(/iconStart=\{Trash\}/u)
  expect(removeButton).toMatch(/void remove\(\)/u)
})

it("edits device roles and permissions only through the core actions, from the roles and permissions core defines", () => {
  const detail = read("device-detail-page.tsx")
  expect(detail).toMatch(
    /setDeviceDefaultPermissions\(\{ id: device\.id, permissions \}\)/
  )
  expect(detail).toMatch(/setDeviceRole\(\{ id: device\.id, role: next \}\)/)
  // "Reset" goes back to the role's permissions through the same action.
  expect(detail).toMatch(/setDeviceRole\(\{ id: device\.id, role: to \}\)/)
  expect(detail).toMatch(/deviceRoleOrder\.map\(\(option\)/)
  expect(detail).toMatch(
    /withPermission\(\s*granted\.value,\s*permission,\s*checked\s*\)/
  )
  // Every permission is offered, in exactly one group.
  const groups = detail.match(
    /const permissionGroups = \[([\s\S]*?)\] as const/u
  )
  const listed = [...(groups?.[1] ?? "").matchAll(/"([a-z]+)"/gu)].map(
    (match) => match[1]
  )
  expect([...listed].sort()).toEqual([...permissions].sort())
})

it("asks for the PIN, once there is one, before removing a device signs it out", () => {
  expectInOrder(
    read("device-detail-page.tsx"),
    /const remove = async/,
    /accessControlOn && !\(await requirePin\("access\.action\.removeDevice"\)\)/,
    /await confirm\(/,
    /removeDevice\(device\.id\)/
  )
})

it("asks for the current PIN, awaited, before turning access control off", () => {
  const page = read("access-settings-page.tsx")
  expectInOrder(
    page,
    /const turnOff = async/,
    /if \(!\(await requirePin\("access\.action\.disable"\)\)\) return/,
    /await run\.ok\(disableAccessControl\(\)\)/
  )
})

it("turns access control on only through the wizard's screen, never by flipping the switch", () => {
  const page = read("access-settings-page.tsx")
  expect(page).toMatch(
    /if \(next\) router\.push\("\/settings\/access\/turn-on"\)\s*else void turnOff\(\)/u
  )
  expect(page).not.toMatch(/enableAccessControl/u)
})

it("asks for the current PIN, awaited, before unblocking, and only for another blocked device", () => {
  expectInOrder(
    read("device-parts.tsx"),
    /const unblock = async/,
    /if \(!\(await requirePin\("access\.action\.unblock"\)\)\) return/,
    /await run\.ok\(unblockDevice\(device\.id\)\)/
  )
  // The list offers it for the other devices only, the detail for another one.
  expect(read("access-settings-page.tsx")).toMatch(
    /\{others\s*\.filter\(\(device\) => device\.pinBlockedAt !== null\)/u
  )
  expect(read("device-detail-page.tsx")).toMatch(
    /device\.pinBlockedAt !== null && !thisDevice/
  )
})

it("asks before a role, a reset or a switch takes admin away from this device while the lock is on", () => {
  const page = read("device-detail-page.tsx")
  expectInOrder(
    page,
    /function useConfirmKeepingAdmin/,
    /enabled &&\s*thisDevice &&/,
    /\.has\("admin"\) &&\s*!next\.has\("admin"\)/,
    /await confirm\(/
  )
  expect(page.match(/await confirmKeepingAdmin\(/gu)).toHaveLength(3)
  expectInOrder(
    page,
    /await confirmKeepingAdmin\(new Set\(deviceRolePermissions\[next\]\)\)/,
    /await role\.choose\(next\)/
  )
  expectInOrder(
    page,
    /if \(await confirmKeepingAdmin\(next\)\) \{/,
    /await granted\.choose\(next\)/
  )
})

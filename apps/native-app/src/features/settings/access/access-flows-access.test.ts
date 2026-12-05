import { readFileSync } from "node:fs"
import { expectInOrder } from "@payky/core/testing/source-order"
import { expect, it } from "vitest"

const read = (name: string) =>
  readFileSync(new URL(`./${name}`, import.meta.url), "utf8")

it("asks for the current PIN, awaited, before the new one reaches changePin, then clears the digits", () => {
  const page = read("change-pin-page.tsx")
  expectInOrder(
    page,
    /const save = async/,
    /await requirePin\("access\.action\.changePin"\)/,
    /await run\.ok\(changePin\(pin\)\)/,
    /newPin\.clear\(\)/,
    /if \(saved\) goBack\(\)/
  )
  // A refused prompt never reaches the Task.
  expect(page).toMatch(
    /if \(!\(await requirePin\("access\.action\.changePin"\)\)\) \{\s*setPending\(false\)\s*return\s*\}/u
  )
})

it("asks for the current PIN before keeping it, and holds the session from before enabling, dropping it on a failure", () => {
  const wizard = read("turn-on-page.tsx")
  expectInOrder(
    wizard,
    /const keepCurrentPin = async/,
    /if \(!\(await requirePin\("access\.action\.enable"\)\)\) return/,
    /setKeepPin\(true\)/
  )
  // Started before the write: the gate must never render the saved rules
  // without it, or it hides this page for a frame (an Android crash).
  expectInOrder(
    wizard,
    /const finish = async/,
    /setSession\(\{ accountId \}\)/,
    /await run\(\s*enableAccessControl\(/,
    /newPin\.clear\(\)/,
    /if \(!saved\) \{\s*leaving\.current = false\s*setSession\(session\)\s*return\s*\}/,
    /setSession\(\{ accountId \}\)/,
    /goBack\(\)/
  )
})

it("turns access control on with every device's role in the same batch as the PIN", () => {
  expect(read("turn-on-page.tsx")).toMatch(
    /enableAccessControl\(\{\s*pin,\s*devices: wizardDeviceRoles\(devices, roles, deviceId\),\s*\}\)/u
  )
})

it("keeps the PIN in component state only: no storage, no logging, no query key", () => {
  for (const file of [
    "change-pin-page.tsx",
    "new-pin-fields.tsx",
    "turn-on-page.tsx",
  ]) {
    const source = read(file)
    expect(source, file).not.toMatch(
      /localStorage|AsyncStorage|SecureStore|MMKV|console\.|queryKey|toast\.[a-z]+\([^)]*pin/iu
    )
  }
})

it("drops typed PINs when the account changes, and leaves the wizard once access control is on", () => {
  const wizard = read("turn-on-page.tsx")
  expect(wizard).toMatch(/<TurnOn key=\{accountId\} \/>/)
  expect(read("change-pin-page.tsx")).toMatch(
    /<ChangePin key=\{accountId\} \/>/
  )
  expect(wizard).toMatch(
    /if \(enabled && !leaving\.current\) \{\s*leaving\.current = true\s*goBack\(\)/u
  )
})

it("saves the role chosen for a new device, with its permissions, once it says which device it is", () => {
  expectInOrder(
    read("account-transfer-source-page.tsx"),
    /const role = accessControlOn \? chosenRole : null/,
    /next\.deviceId === null/,
    /setDeviceDefaultPermissions\(\{\s*id,\s*permissions: deviceRolePermissions\[role\],\s*role,\s*\}\)/u
  )
})

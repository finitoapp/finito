import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { requiredPermission } from "../../../core/route-access.ts"

const read = (name: string) =>
  readFileSync(new URL(`./${name}`, import.meta.url), "utf8")
const readTransport = (name: string) =>
  readFileSync(
    new URL(`../../shared/evolu-transports/${name}`, import.meta.url),
    "utf8"
  )

it("keeps the backup and backends screens owner-only", () => {
  expect(requiredPermission("/settings/security")).toBe("admin")
  expect(requiredPermission("/settings/backends")).toBe("admin")
})

it("changes transports only through the core device-account writes, then reloads", () => {
  for (const name of ["transport-toggle-list.tsx", "transport-add-form.tsx"]) {
    const source = readTransport(name)
    expect(source).not.toMatch(/deviceEvolu\.(upsert|update|insert)/u)
    expect(source).toMatch(/runMutationWithCompletion/)
    expect(source).toMatch(/reloadAppEvolu\(\)/)
  }
  expect(readTransport("transport-toggle-list.tsx")).toMatch(
    /setAccountEvoluTransportActive\(/
  )
  const add = readTransport("transport-add-form.tsx")
  expect(add).toMatch(/WssUrlSchema\.safeParse\(url\.trim\(\)\)/)
  expect(add.indexOf("WssUrlSchema.safeParse")).toBeLessThan(
    add.indexOf("upsertAccountEvoluWebsocketTransport(")
  )
})

it("shows and hands over the recovery phrase only behind the owner permission, never stored", () => {
  const page = read("recovery-backup-page.tsx")
  const permission =
    /await require\("admin", "access\.action\.revealRecoveryPhrase"\)/u
  const reveal = page.slice(page.indexOf("const reveal ="))
  expect(reveal.search(permission)).toBeLessThan(
    reveal.indexOf('setView("words")')
  )
  const save = page.slice(page.indexOf("const save ="))
  expect(save.search(permission)).toBeGreaterThan(-1)
  expect(save.search(permission)).toBeLessThan(save.indexOf("savePassword("))
  // Hidden again as soon as the app leaves the foreground or the PIN session
  // ends, whose gate leaves the screen mounted and the check's dialog over it.
  expect(page).toMatch(/if \(state !== "active"\) setView\("hidden"\)/u)
  expect(page).toMatch(/if \(routeLocked\) setView\("hidden"\)/u)
  const revealed = page.slice(page.indexOf("function RevealedPhrase"))
  expect(revealed).toMatch(/usePreventScreenCapture\(\)/u)
  expect(revealed).toMatch(/gcTime: 0/u)
  expect(read("recovery-words-grid.tsx")).toMatch(/\sselect="none"/u)
  for (const name of [
    "recovery-backup-page.tsx",
    "recovery-words-grid.tsx",
    "recovery-check-dialog.tsx",
  ]) {
    expect(read(name)).not.toMatch(
      /console\.|Clipboard|Share\b|localStorage|AsyncStorage|SecureStore|MMKV|aria-label|accessibilityLabel/u
    )
  }
})

it("marks the account backed up only on a confirmed save or a passed check", () => {
  const page = read("recovery-backup-page.tsx")
  expect(page.match(/markRecoveryPhraseVerified\(\)/gu)).toHaveLength(1)
  expect(page).toMatch(/if \(result === "saved"\) markBackedUp\(\)/u)
  // A hand-over proves nothing: it only asks the user.
  expect(page).toMatch(
    /if \(result === "handedOver"\) \{\s+hide\(\)\s+setConfirming\(true\)\s+\}/u
  )
  expect(page).toMatch(/onPassed=\{markBackedUp\}/u)
  expect(read("recovery-check-dialog.tsx")).toMatch(
    /if \(option !== question\.answer\) \{[^}]*setStep\(0\)[^}]*return\s+\}/u
  )
})

it("fills the restore form only with a valid recovery phrase", () => {
  const form = readFileSync(
    new URL("../../shared/restore-account-step.tsx", import.meta.url),
    "utf8"
  )
  const fill = form.slice(form.indexOf("const fillFromPasswordManager"))
  const check = fill.indexOf("!checkRestorePhrase(password).ok")
  expect(check).toBeGreaterThan(-1)
  expect(check).toBeLessThan(fill.indexOf("setWords("))
})

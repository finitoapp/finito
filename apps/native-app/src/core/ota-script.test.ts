import { execFileSync, spawnSync } from "node:child_process"
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"

const appDir = path.resolve(import.meta.dirname, "../..")

// `scripts/ota.sh` in a repository of its own, with a local origin and with
// `bun` and `eoas` replaced by stubs that log their arguments.
let root = ""
let repository = ""
const log = () => path.join(root, "log")

const env = (extra: Readonly<Record<string, string>> = {}) => ({
  PATH: `${path.join(root, "bin")}:${process.env.PATH}`,
  HOME: root,
  LOG: log(),
  EOO_TOKEN: "token",
  FINITO_OTA_PRIVATE_KEY: path.join(root, "key.pem"),
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.com",
  ...extra,
  // Expo's types require it of every environment.
  NODE_ENV: "test" as const,
})

const git = (...args: ReadonlyArray<string>) =>
  execFileSync("git", args, { cwd: repository, env: env(), stdio: "pipe" })

const commit = () => git("commit", "--quiet", "--allow-empty", "-m", "change")

const ota = (
  args: ReadonlyArray<string>,
  extra?: Readonly<Record<string, string>>
) => {
  const { status, stderr } = spawnSync(
    path.join(repository, "apps/native-app/scripts/ota.sh"),
    args,
    { env: env(extra), encoding: "utf8" }
  )
  const ran = existsSync(log())
    ? readFileSync(log(), "utf8").trim().split("\n")
    : []
  return {
    status,
    stderr,
    checked: ran.includes("bun run check"),
    published: ran.at(-1)?.startsWith("eoas ") === true,
  }
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "ota-script-"))
  repository = path.join(root, "repository")
  mkdirSync(path.join(root, "bin"))
  writeFileSync(path.join(root, "key.pem"), "key")
  for (const name of ["bun", "eoas"]) {
    const file = path.join(root, "bin", name)
    writeFileSync(
      file,
      `#!/bin/sh\necho "${name} $*" >> "$LOG"\n[ "${name} $*" != "$FAIL" ]\n`
    )
    chmodSync(file, 0o755)
  }
  const scripts = path.join(repository, "apps/native-app/scripts")
  mkdirSync(scripts, { recursive: true })
  cpSync(path.join(appDir, "scripts/ota.sh"), path.join(scripts, "ota.sh"))
  const origin = path.join(root, "origin.git")
  execFileSync("git", ["init", "--quiet", "--bare", origin], { env: env() })
  git("init", "--quiet", "--initial-branch=main")
  git("remote", "add", "origin", origin)
  git("add", ".")
  commit()
  git("push", "--quiet", "origin", "main")
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

test("production takes a commit of main or a hotfix branch, checked first", () => {
  expect(ota(["publish", "production"])).toMatchObject({
    status: 0,
    checked: true,
    published: true,
  })
  rmSync(log())
  git("switch", "--quiet", "-c", "hotfix/tip")
  commit()
  git("push", "--quiet", "origin", "hotfix/tip")
  expect(ota(["publish", "production"])).toMatchObject({
    status: 0,
    checked: true,
    published: true,
  })
})

test("production refuses a commit that is not pushed", () => {
  commit()
  const unpushed = ota(["publish", "production"])
  expect(unpushed).toMatchObject({ status: 1, published: false })
  expect(unpushed.stderr).toContain("pushed to main")
  // Pushed, but to a branch nobody merged.
  git("push", "--quiet", "origin", "HEAD:refs/heads/feat/tip")
  expect(ota(["publish", "production"])).toMatchObject({
    status: 1,
    published: false,
  })
})

test("production refuses uncommitted changes", () => {
  writeFileSync(path.join(repository, "new.ts"), "")
  const result = ota(["publish", "production"])
  expect(result).toMatchObject({ status: 1, published: false })
  expect(result.stderr).toContain("clean tree")
})

test("production refuses a commit that fails the checks", () => {
  const result = ota(["publish", "production"], { FAIL: "bun run check" })
  expect(result.status).not.toBe(0)
  expect(result).toMatchObject({ checked: true, published: false })
})

test("edge and a rollback need no pushed commit", () => {
  commit()
  for (const args of [
    ["publish", "edge"],
    ["rollback", "production"],
  ]) {
    expect(ota(args)).toMatchObject({
      status: 0,
      checked: false,
      published: true,
    })
    rmSync(log())
  }
})

test.each([{ name: "EXPO_PUBLIC_PAYKY_E2E" }, { name: "PAYKY_APP_VERSION" }])(
  "refuses a shell that sets $name",
  ({ name }) => {
    const result = ota(["publish", "edge"], { [name]: "1" })
    expect(result).toMatchObject({ status: 1, published: false })
    expect(result.stderr).toContain(name)
  }
)

/**
 * `ota.sh` publishes without these, so an APK built with one would lose its
 * value to the first update. A production value is a default in
 * `native-env.ts`, which both read (ota/0007).
 */
test("the release build sets no variable an update would lack", () => {
  expect(
    readFileSync(
      path.join(appDir, "../../.github/workflows/release.yml"),
      "utf8"
    )
  ).not.toMatch(/EXPO_PUBLIC_|PAYKY_APP_VERSION/u)
})

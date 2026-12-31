import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

const workflow = readFileSync(
  path.resolve(import.meta.dirname, "../../../../.github/workflows/ota.yml"),
  "utf8"
)
const [head = "", ...jobs] = workflow.split(/^ {2}(?=[a-z-]+:\n {4}name: )/mu)
const job = (name: string) =>
  jobs.find((text) => text.startsWith(`${name}:\n`)) ?? ""
const edge = job("publish-edge")
const production = job("publish-production")

test("the job that runs the app's code holds no secret", () => {
  expect(jobs).toHaveLength(4)
  expect(job("export")).toContain("bun x expo export")
  expect(job("check")).toContain("run: bun run check\n")
  // Neither a secret nor a variable the release build does not set (ota/0007).
  for (const text of [head, job("export"), job("check")])
    expect(text).not.toMatch(/secrets\.|environment:/u)
  expect(workflow).not.toMatch(/EXPO_PUBLIC_|PAYKY_APP_VERSION/u)
})

test("the job that signs waits for an approval and runs only pinned code", () => {
  expect(edge).toContain("secrets.OTA_SIGNING_KEY")
  const uses = edge.match(/uses: .+/gu) ?? []
  expect(uses.length).toBeGreaterThan(0)
  for (const action of uses) expect(action).toMatch(/@[0-9a-f]{40} /u)
  expect(edge).toMatch(/repository: kaladivo\/xprem\n\s+ref: [0-9a-f]{40}\n/u)
  // The published commit may be of any branch, so none of it is checked out.
  expect(edge).not.toMatch(/inputs\.commit|ref: \$/u)
})

test("the workflow runs from main and production takes only checked commits", () => {
  expect(job("export")).toMatch(
    /^ {4}if: github\.ref == 'refs\/heads\/main'$/mu
  )
  expect(job("export")).toContain(
    "--contains HEAD refs/remotes/origin/main 'refs/remotes/origin/hotfix/*'"
  )
  expect(job("check")).toMatch(
    /^ {4}if: needs\.export\.outputs\.production == 'true'$/mu
  )
  expect(production).toMatch(/^ {4}needs: \[export, check\]$/mu)
  // A condition of its own could run it although the check failed.
  expect(production).not.toMatch(/^ {4}if:/mu)
})

test("edge and production publish one export, each after its own approval", () => {
  expect(edge).toMatch(/^ {4}needs: export$/mu)
  expect(edge).toMatch(/^ {4}environment: ota-edge$/mu)
  expect(edge).toMatch(/^ {6}CHANNEL: edge$/mu)
  expect(edge).toMatch(/^ {4}steps: &publish$/mu)
  expect(production).toMatch(/^ {4}environment: ota-production$/mu)
  expect(production).toMatch(/^ {6}CHANNEL: production$/mu)
  expect(production).toMatch(/^ {4}steps: \*publish$/mu)
  expect(head).toMatch(
    /^concurrency:\n {2}group: ota\n {2}cancel-in-progress: true$/mu
  )
})

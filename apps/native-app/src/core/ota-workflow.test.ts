import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

const workflow = readFileSync(
  path.resolve(import.meta.dirname, "../../../../.github/workflows/ota.yml"),
  "utf8"
)
const [, exportJob = "", publishJob = ""] = workflow.split(
  /^ {2}(?:export|publish):$/mu
)

test("the job that runs the app's code holds no secret", () => {
  expect(exportJob).toContain("bun x expo export")
  expect(exportJob).not.toMatch(/secrets\.|environment:/u)
  // Neither a secret nor a variable the release build does not set (ota/0007).
  expect(workflow.slice(0, workflow.indexOf("jobs:"))).not.toMatch(/secrets\./u)
  expect(workflow).not.toMatch(/EXPO_PUBLIC_|PAYKY_APP_VERSION/u)
})

test("the job that signs waits for an approval and runs only pinned code", () => {
  expect(publishJob).toMatch(/^ {4}environment: ota$/mu)
  expect(publishJob).toContain("secrets.OTA_SIGNING_KEY")
  const uses = publishJob.match(/uses: .+/gu) ?? []
  expect(uses.length).toBeGreaterThan(0)
  for (const action of uses) expect(action).toMatch(/@[0-9a-f]{40} /u)
  expect(publishJob).toMatch(
    /repository: kaladivo\/xprem\n\s+ref: [0-9a-f]{40}\n/u
  )
  // The published commit may be of any branch, so none of it is checked out.
  expect(publishJob).not.toMatch(/inputs\.commit|ref: \$/u)
})

test("the workflow runs from main and production takes only checked commits", () => {
  expect(exportJob).toMatch(/^ {4}if: github\.ref == 'refs\/heads\/main'$/mu)
  expect(publishJob).toMatch(/^ {4}needs: export$/mu)
  expect(exportJob).toContain(
    "refs=(refs/remotes/origin/main 'refs/remotes/origin/hotfix/*')"
  )
  expect(exportJob).toMatch(
    /if: inputs\.channel == 'production'\n\s+run: bun run check\n/u
  )
})

import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

/**
 * The closing a payment's sale, a claim's money or a refund names
 * (`closingId`, closing/0009) is a hint the press writes in its own batch,
 * with the entries that stay the truth. So only the three hint writers name
 * the column in a write to those tables, only the press calls them, and no
 * other write carries the column in through a spread. The guard is a
 * source scan, as `closing-isolation.test.ts` is.
 */

const repoRoot = path.resolve(import.meta.dirname, "../../../../..")

const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8")

const scannedRoots = [
  "packages/core/src",
  "packages/app-shared/src",
  "apps/web-app/src",
  "apps/web-app/api",
  "apps/native-app/src",
  "apps/native-app/app",
  "apps/cli/src",
  "apps/business-site/src",
  "bin",
].filter((root) => existsSync(path.join(repoRoot, root)))

const sourceFiles = scannedRoots
  .flatMap((root) =>
    readdirSync(path.join(repoRoot, root), { recursive: true })
      .map(String)
      .filter((file) => /\.tsx?$/u.test(file))
      .map((file) => path.join(root, file).split(path.sep).join("/"))
  )
  .filter((file) => !/\.test\.tsx?$/u.test(file))

// `evolu.insert`, `update` or `upsert` with a hinted table as its first argument.
const writesHinted =
  /\b(?:insert|update|upsert)\(\s*["'](?:payment|refund|reconciliationClaim)["']/gu

/** The text of each call `pattern` starts, up to its closing parenthesis. */
const calls = (source: string, pattern: RegExp): ReadonlyArray<string> =>
  [...source.matchAll(pattern)].map(({ index }) => {
    let depth = 0
    for (let end = source.indexOf("(", index); end < source.length; end++) {
      if (source[end] === "(") depth++
      if (source[end] === ")" && --depth === 0)
        return source.slice(index, end + 1)
    }
    return source.slice(index)
  })

const writers = {
  markSalesClosed: "packages/core/src/modules/payment/payment-actions.ts",
  markRefundsClosed: "packages/core/src/modules/refund/refund-actions.ts",
  markClaimsClosed:
    "packages/core/src/modules/reconciliation-claim/reconciliation-claim-actions.ts",
}

/**
 * Every write to a hinted table that spreads into its payload, reviewed: none
 * spreads a loaded row, and each spread's type leaves `closingId` out.
 */
const reviewedSpreads = [
  // `createPayment`'s input omits `closingId`.
  "packages/core/src/modules/payment/payment-actions.ts: ...input",
  // The tip charged: `amount` and `tipAmount`.
  "packages/core/src/modules/payment/payment-actions.ts: ...revision",
  // A pending payment's `canceledAt`.
  "packages/core/src/modules/payment/payment-actions.ts: ...(status",
  // An argument of `Math.min`, not the payload.
  "packages/core/src/modules/payment/payment-preparation-actions.ts: ...invoiceExpiries",
  // A tip refund's `isTip`, here and below.
  "packages/core/src/modules/refund/refund-actions.ts: ...(refund.isTip",
  "packages/core/src/modules/refund/refund-card-settlement.ts: ...(refund.isTip",
  "packages/core/src/modules/refund/refund-qerko-payment-actions.ts: ...(part.isTip",
]

describe("the closing hints are written by the press only", () => {
  test("only the three hint writers name closingId in a write", () => {
    expect(
      sourceFiles
        .flatMap((file) =>
          calls(read(file), writesHinted)
            .filter((write) => /\bclosingId\b/u.test(write))
            .map(() => file)
        )
        .toSorted()
    ).toEqual(Object.values(writers).toSorted())
  })

  test("only the press calls them", () => {
    expect(
      sourceFiles.filter(
        (file) =>
          !Object.values(writers).includes(file) &&
          Object.keys(writers).some((writer) =>
            new RegExp(`\\b${writer}\\(`, "u").test(read(file))
          )
      )
    ).toEqual(["packages/core/src/modules/closing/closing-actions.ts"])
  })

  test("no other write spreads a closingId in", () => {
    expect(
      sourceFiles
        .flatMap((file) =>
          calls(read(file), writesHinted).flatMap((write) =>
            [...write.matchAll(/\.\.\.(\(?[\w.]+)/gu)]
              .map(([, spread]) => spread)
              .filter((spread) => spread !== "options")
              .map((spread) => `${file}: ...${spread}`)
          )
        )
        .toSorted()
    ).toEqual(reviewedSpreads.toSorted())
  })
})

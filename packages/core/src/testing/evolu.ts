import { createNodeEvolu } from "../runtime/node-evolu.ts"
import { createTestDeviceAccountDep } from "./background-jobs.ts"

/**
 * A fresh app Evolu in memory, and beside it the device database a device
 * keeps its numbering code in (device/0001): spread `deviceAccount` into
 * the deps of a test that numbers a payment or a document. Both are
 * disposed with the returned object.
 */
export const createEvoluTest = async () => {
  await using disposer = new AsyncDisposableStack()
  const { evolu } = disposer.use(await createNodeEvolu("memory"))
  const { deviceAccount } = disposer.use(await createTestDeviceAccountDep())
  const disposables = disposer.move()

  return {
    evolu,
    deviceAccount,
    [Symbol.asyncDispose]: () => disposables.disposeAsync(),
  } as const
}

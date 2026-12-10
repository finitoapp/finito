import type { AwaitedPaymentsDep } from "@payky/core/background-jobs/awaited-payments"
import type { ComgateBackgroundJob } from "@payky/core/background-jobs/background-job-types"
import {
  appBackgroundJobs,
  bankBackgroundJobs,
  businessSiteBackgroundJobs,
  cashuBackgroundJobs,
  comgateBackgroundJobs,
} from "@payky/core/background-jobs/background-jobs"
import type { NotificationStore } from "@payky/core/background-jobs/notifications"
import { runBackgroundJobs } from "@payky/core/background-jobs/run-background-jobs"
import { createDateDep } from "@payky/core/deps"
import type {
  DeviceAccountId,
  DeviceEvolu,
} from "@payky/core/evolu/device-client"
import type { Evolu } from "@payky/core/evolu/schema"
import { createComgateTerminalApiDep } from "@payky/core/integrations/comgate/comgate-terminal-client"
import { createEetApiDep } from "@payky/core/integrations/eet/eet-client"
import { createNostrDep } from "@payky/core/integrations/nostr/nostr-client"
import { createQerkoApiDep } from "@payky/core/integrations/qerko/qerko-client"
import { createQerkoConnectionStatusDep } from "@payky/core/integrations/qerko/qerko-connection-status"
import { createQerkoSocketDep } from "@payky/core/integrations/qerko/qerko-socket"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import { eetSettingsQuery } from "@payky/core/modules/eet/eet-queries"
import { isEetLogSyncEnabled } from "@payky/core/modules/eet/eet-utils"
import { createSeenDueDocumentsDep } from "@payky/core/modules/tax-document/tax-document-seen-due"
import { useAtomValue } from "jotai"
import {
  Component,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
} from "react"
import { accountAtom } from "../../atoms/account.ts"
import { appMigrationsAtom } from "../../atoms/app-migrations.ts"
import { awaitedPaymentsAtom } from "../../atoms/awaited-payments.ts"
import { cashuShardStoreAtom, cashuWalletDepAtom } from "../../atoms/cashu.ts"
import { deviceEvoluAtom } from "../../atoms/device-evolu.ts"
import { evoluAtom } from "../../atoms/evolu.ts"
import { notificationStoreAtom } from "../../atoms/notifications.ts"
import { offerOwnerAtom } from "../../atoms/offer.ts"
import { openingHoursOwnerAtom } from "../../atoms/opening-hours.ts"
import { qerkoConnectionStatusStore } from "../../atoms/qerko-connection-status.ts"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { seenDueDocumentsStore } from "../../atoms/seen-due-documents.ts"
import { captureReportedError } from "../../core/error-reporting.ts"
import { nativeEnv } from "../../core/native-env.ts"
import { nativeConsole, nativeRun } from "../../core/native-runtime.ts"
import { useComgateReachable } from "../../hooks/use-comgate-reachable.ts"
import { useEetLogOwnerSync } from "../../hooks/use-eet-log-owner-sync.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useCanReachBanks } from "../../hooks/use-service-proxy.ts"
import { eetNativeCrypto } from "../../platform/eet-crypto"
import { lockManager } from "../../platform/evolu-runtime"
import {
  createConnectivityDep,
  createFetchDep,
} from "../../platform/native-deps.ts"

/**
 * The job context: the same effects web's `AppBackgroundJobs` passes. The
 * fetch asks for the service proxy consent at each call, so the consent is
 * no input here and turning it on or off restarts no job.
 */
const createJobDeps = ({
  evolu,
  deviceEvolu,
  deviceAccountId,
  deviceId,
  notificationStore,
  awaitedPayments,
}: {
  readonly evolu: Evolu
  readonly deviceEvolu: DeviceEvolu
  readonly deviceAccountId: DeviceAccountId
  readonly deviceId: DeviceId
  readonly notificationStore: NotificationStore
  readonly awaitedPayments: AwaitedPaymentsDep["awaitedPayments"]
}) => {
  const dateDep = createDateDep()
  const fetchDep = createFetchDep({ deviceEvolu })
  return {
    evolu,
    evoluOwner: evolu.appOwner,
    deviceEvolu,
    deviceAccountId,
    deviceId,
    notifications: notificationStore.notifications,
    awaitedPayments,
    ...dateDep,
    ...fetchDep,
    ...createConnectivityDep(),
    ...createEetApiDep(
      { ...dateDep, ...fetchDep },
      {
        productionUrl: nativeEnv.EXPO_PUBLIC_PAYKY_EET_PRODUCTION_URL,
        playgroundUrl: nativeEnv.EXPO_PUBLIC_PAYKY_EET_PLAYGROUND_URL,
        native: eetNativeCrypto,
      }
    ),
    ...createQerkoApiDep({
      posId: nativeEnv.EXPO_PUBLIC_PAYKY_QERKO_POS_ID,
      baseUrl: nativeEnv.EXPO_PUBLIC_PAYKY_QERKO_BASE_URL,
    }),
    ...createQerkoSocketDep(),
    ...createQerkoConnectionStatusDep(qerkoConnectionStatusStore),
    ...createSeenDueDocumentsDep(seenDueDocumentsStore),
    ...createComgateTerminalApiDep({
      baseUrl: nativeEnv.EXPO_PUBLIC_PAYKY_COMGATE_BASE_URL,
    }),
    // The one lock authority of this JS runtime, shared with `nativeRun`.
    lockManager,
    console: nativeConsole,
    onError: (error: unknown) => {
      nativeConsole.error("Background job failed.", error)
    },
  }
}

/**
 * Runs the jobs while mounted and stops them with the component. A demo
 * account's data is fictional and never syncs: no job runs there
 * (demo-data/0001). When the account switches, the old jobs are disposed
 * before the new ones start, so two accounts never hold job locks together.
 */
function useBackgroundJobs({
  isDemo,
  start,
}: {
  readonly isDemo: boolean
  /** The run the jobs live in and the jobs started in it; stable unless they must restart. */
  readonly start: () => {
    readonly run: AsyncDisposable
    readonly jobs: Promise<AsyncDisposable>
  }
}) {
  // Resolves once the previous effect's jobs and run are fully disposed.
  const stopped = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    if (isDemo) return

    let isDisposed = false
    const previousStopped = stopped.current
    const starting = (async () => {
      await previousStopped
      if (isDisposed) return null
      const { run, jobs } = start()
      try {
        const started = await jobs
        if (!isDisposed) return { run, jobs: started }
        await started[Symbol.asyncDispose]()
      } catch (error) {
        if (!isDisposed)
          nativeConsole.error("Failed to start background jobs.", error)
      }
      await run[Symbol.asyncDispose]()
      return null
    })()

    return () => {
      isDisposed = true
      stopped.current = (async () => {
        try {
          const running = await starting
          if (running === null) return
          await running.jobs[Symbol.asyncDispose]()
          await running.run[Symbol.asyncDispose]()
        } catch (error) {
          nativeConsole.error("Failed to stop background jobs.", error)
        }
      })()
    }
  }, [isDemo, start])
}

/**
 * The Spark, EET, Qerko and Lightning address jobs, the same in the APK and
 * the PWA: none of them reads the Cashu wallet or a bank.
 */
function AppBackgroundJobs() {
  const evolu = useAtomValue(evoluAtom)
  const account = useAtomValue(accountAtom)
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  const notificationStore = useAtomValue(notificationStoreAtom)
  const awaitedPayments = useAtomValue(awaitedPaymentsAtom)
  // Jobs start behind the data migrations, so none reads a half-migrated
  // database. A failed migration still lets them start, as on web.
  useAtomValue(appMigrationsAtom)

  const deviceId = account.device.id
  const deviceAccountId = account.id
  const start = useCallback(() => {
    const run = nativeRun.create(
      createJobDeps({
        evolu,
        deviceEvolu,
        deviceAccountId,
        deviceId,
        notificationStore,
        awaitedPayments,
      })
    )
    return { run, jobs: run.ok(runBackgroundJobs(appBackgroundJobs)) }
  }, [
    evolu,
    deviceEvolu,
    deviceAccountId,
    deviceId,
    notificationStore,
    awaitedPayments,
  ])

  useBackgroundJobs({ isDemo: account.demo !== null, start })
  return null
}

/**
 * The Fio and MONETA jobs, only while this device can reach the banks: the
 * APK always, the PWA once it allowed the service proxy
 * (service-proxy/0001). Turning the consent on or off mounts or unmounts
 * this alone, so no other job restarts. In a browser each open tab of the
 * PWA runs them, as another device would: no lock elects one tab, since a
 * backgrounded or frozen tab could keep holding it and starve the visible
 * one.
 */
function BankBackgroundJobs() {
  return useCanReachBanks() ? (
    <RunningBackgroundJobs jobs={bankBackgroundJobs} />
  ) : null
}

/** Built once, so the job group stays one constant. */
const businessSiteJobs = businessSiteBackgroundJobs(
  nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL
)

/**
 * The business sites' publish job, only while the account's website switch
 * is on (business-site/0009), so switching it starts or stops this job
 * alone. A demo account runs none (`useBackgroundJobs`), and its switch
 * reads as off anyway. An e2e build runs it: it pushes only to sites under
 * `EXPO_PUBLIC_FINITO_SITES_URL`, which an e2e build points at the mock
 * server, so its pushes go nowhere else.
 */
function BusinessSiteBackgroundJobs() {
  return useFeatureEnabled("websiteEnabled") ? (
    <RunningBackgroundJobs jobs={businessSiteJobs} />
  ) : null
}

/**
 * The Comgate terminal job (comgate/0005), only where this device reaches
 * Comgate: the APK, never the PWA, which Comgate answers no call from. A demo
 * account runs none (`useBackgroundJobs`).
 */
function ComgateBackgroundJobs() {
  return useComgateReachable() ? (
    <RunningBackgroundJobs jobs={comgateBackgroundJobs} />
  ) : null
}

/** A group of jobs mounted on a condition of its own; `jobs` is a module constant. */
function RunningBackgroundJobs({
  jobs,
}: {
  readonly jobs: ReadonlyArray<ComgateBackgroundJob>
}) {
  const evolu = useAtomValue(evoluAtom)
  const account = useAtomValue(accountAtom)
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  const notificationStore = useAtomValue(notificationStoreAtom)
  const awaitedPayments = useAtomValue(awaitedPaymentsAtom)
  useAtomValue(appMigrationsAtom)

  const deviceId = account.device.id
  const deviceAccountId = account.id
  const start = useCallback(() => {
    const run = nativeRun.create(
      createJobDeps({
        evolu,
        deviceEvolu,
        deviceAccountId,
        deviceId,
        notificationStore,
        awaitedPayments,
      })
    )
    return { run, jobs: run.ok(runBackgroundJobs(jobs)) }
  }, [
    jobs,
    evolu,
    deviceEvolu,
    deviceAccountId,
    deviceId,
    notificationStore,
    awaitedPayments,
  ])

  useBackgroundJobs({ isDemo: account.demo !== null, start })
  return null
}

/**
 * The Cashu job, apart from the others: it suspends on and throws from the
 * Cashu atoms alone, under its own boundary, so a Cashu wallet that fails to
 * start, or never does, stops no other job. An account switch restarts it on
 * the new account's store and wallet after the old run is disposed.
 */
function CashuBackgroundJobs() {
  const evolu = useAtomValue(evoluAtom)
  const account = useAtomValue(accountAtom)
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  const cashuShardStore = useAtomValue(cashuShardStoreAtom)
  const cashuWalletDep = useAtomValue(cashuWalletDepAtom)
  const notificationStore = useAtomValue(notificationStoreAtom)
  const awaitedPayments = useAtomValue(awaitedPaymentsAtom)
  useAtomValue(appMigrationsAtom)
  const deviceId = account.device.id
  const deviceAccountId = account.id
  const { masterKey } = account
  const start = useCallback(() => {
    const run = nativeRun.create({
      ...createJobDeps({
        evolu,
        deviceEvolu,
        deviceAccountId,
        deviceId,
        notificationStore,
        awaitedPayments,
      }),
      masterKey,
      ...createNostrDep(nativeEnv.EXPO_PUBLIC_PAYKY_NOSTR_RELAYS),
      cashuShardStore,
      ...cashuWalletDep,
    })
    return { run, jobs: run.ok(runBackgroundJobs(cashuBackgroundJobs)) }
  }, [
    cashuShardStore,
    cashuWalletDep,
    deviceAccountId,
    deviceEvolu,
    deviceId,
    evolu,
    masterKey,
    notificationStore,
    awaitedPayments,
  ])

  useBackgroundJobs({ isDemo: account.demo !== null, start })
  return null
}

/**
 * While the account's opening hours switch is on (opening-hours/0004), keeps
 * its opening hours owner syncing (`openingHoursOwnerAtom`): Evolu pushes an
 * owner's changes only while it is in use, so a save made offline would
 * otherwise wait until the screen is opened again. Nothing registers, and
 * the atom itself leaves a demo account or an e2e build unsynced
 * (`syncsPublicOwners`).
 * ponytail: a started sync runs until the account switches or the app
 * starts again (the atom releases it only then); make the atom read the
 * switch if an idle sync ever matters.
 */
function OpeningHoursOwnerSync() {
  return useFeatureEnabled("openingHoursEnabled") ? <OpeningHoursOwner /> : null
}

function OpeningHoursOwner() {
  useAtomValue(openingHoursOwnerAtom)
  return null
}

/**
 * While the account's offers switch is on, keeps its offer owner syncing
 * (`offerOwnerAtom`), as `OpeningHoursOwnerSync` keeps the hours' owner.
 * Switched off, nothing writes under the owner.
 * ponytail: the owner's sync, once started, runs until the account switches
 * or the app starts again, as the hours owner's does.
 */
function OfferOwnerSync() {
  return useFeatureEnabled("offerEnabled") ? <OfferOwner /> : null
}

function OfferOwner() {
  useAtomValue(offerOwnerAtom)
  return null
}

/**
 * While the account's reservations switch is on, keeps its reservation owner
 * syncing (`reservationOwnerAtom`) wherever the app owner syncs
 * (reservation/0001), so a booking saved offline leaves as soon as the device
 * is back online, whichever screen is open. The atom itself leaves a demo
 * account unsynced.
 * ponytail: as `BusinessSiteOwnerSync`'s, a started sync runs until the
 * account switches or the app starts again.
 */
function ReservationOwnerSync() {
  return useFeatureEnabled("reservationEnabled") ? <ReservationOwner /> : null
}

function ReservationOwner() {
  useAtomValue(reservationOwnerAtom)
  return null
}

/**
 * While the account switches the EET log's sync on (eet/0017), keeps its log
 * owner syncing wherever the app owner syncs (`useEetLogOwnerSync`), so every
 * device sees every request and a request kept offline leaves once the
 * device is back. Off, as it is until set, the sync stops at once and the
 * log stays on each device. A demo account never syncs it.
 */
function EetLogOwnerSync() {
  const [settings] = useEvoluQuery(eetSettingsQuery).data
  return isEetLogSyncEnabled(settings) ? <EetLogOwner /> : null
}

function EetLogOwner() {
  useEetLogOwnerSync()
  return null
}

/**
 * Renders nothing: a broken app Evolu client already shows on the screens that
 * need it, and the shell has to keep working without background sync. Still
 * reported, so it cannot vanish silently (the sanctioned twin of web's
 * `AppEvoluConsumersFailed`).
 */
class AppEvoluConsumersBoundary extends Component<
  { readonly children: ReactNode },
  { readonly failed: boolean }
> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  // Like web's AppEvoluConsumersFailed: the error only, no component stack.
  override componentDidCatch(error: unknown) {
    captureReportedError(error)
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Isolated and suspended apart from the screens: losing it costs sync, not
 * the UI. The bank jobs sit under a boundary and Suspense of their own, as
 * Cashu's do, so the consent they wait on suspends and fails apart from the
 * other jobs; so do the business sites' publish job, behind the website
 * switch, the Comgate job, only in the APK, and the opening hours owner's,
 * the offer owner's, the reservation owner's and the EET log owner's syncs,
 * which no job needs.
 */
export function AppEvoluConsumers() {
  return (
    <>
      <AppEvoluConsumersBoundary>
        <Suspense fallback={null}>
          <AppBackgroundJobs />
        </Suspense>
      </AppEvoluConsumersBoundary>
      <AppEvoluConsumersBoundary>
        <Suspense fallback={null}>
          <BankBackgroundJobs />
        </Suspense>
      </AppEvoluConsumersBoundary>
      <AppEvoluConsumersBoundary>
        <Suspense fallback={null}>
          <BusinessSiteBackgroundJobs />
        </Suspense>
      </AppEvoluConsumersBoundary>
      <AppEvoluConsumersBoundary>
        <Suspense fallback={null}>
          <ComgateBackgroundJobs />
        </Suspense>
      </AppEvoluConsumersBoundary>
      <AppEvoluConsumersBoundary>
        <Suspense fallback={null}>
          <OpeningHoursOwnerSync />
          <OfferOwnerSync />
          <ReservationOwnerSync />
          <EetLogOwnerSync />
        </Suspense>
      </AppEvoluConsumersBoundary>
    </>
  )
}

/** The Cashu job under a boundary and Suspense of its own, apart from `AppEvoluConsumers`. */
export function CashuEvoluConsumers() {
  return (
    <AppEvoluConsumersBoundary>
      <Suspense fallback={null}>
        <CashuBackgroundJobs />
      </Suspense>
    </AppEvoluConsumersBoundary>
  )
}

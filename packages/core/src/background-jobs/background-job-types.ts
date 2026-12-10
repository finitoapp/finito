import type { ConsoleDep, LockManagerDep, Task } from "@evolu/common"
import type { CashuBookingDeps } from "../cashu/cashu-booking.ts"
import type { CashuTokenListenerDeps } from "../cashu/cashu-token-listener.ts"
import type { CashuTopupDeps } from "../cashu/cashu-topup.ts"
import type {
  ConnectivityDep,
  DateDep,
  DeviceIdDep,
  EvoluOwnerDep,
  FetchDep,
} from "../deps.ts"
import type { ComgateTerminalApiDep } from "../integrations/comgate/comgate-terminal-client.ts"
import type { EetApiDep } from "../integrations/eet/eet-client.ts"
import type { QerkoApiDep } from "../integrations/qerko/qerko-client.ts"
import type { QerkoConnectionStatusDep } from "../integrations/qerko/qerko-connection-status.ts"
import type { QerkoSocketDep } from "../integrations/qerko/qerko-socket.ts"
import type {
  DeviceAccountDep,
  EvoluDep,
} from "../modules/shared/evolu-deps.ts"
import type { SeenDueDocumentsDep } from "../modules/tax-document/tax-document-seen-due.ts"
import type { AwaitedPaymentsDep } from "./awaited-payments.ts"
import type { NotificationsDep } from "./notifications.ts"

export interface BackgroundJobOnErrorDep {
  readonly onError: (error: unknown) => void
}

export type BackgroundJobContext = EvoluDep &
  EvoluOwnerDep &
  ConsoleDep &
  DateDep &
  FetchDep &
  LockManagerDep &
  NotificationsDep &
  AwaitedPaymentsDep &
  BackgroundJobOnErrorDep

export type BackgroundJob = Task<AsyncDisposable, never, BackgroundJobContext>

export type AppBackgroundJobContext = BackgroundJobContext &
  DeviceIdDep &
  DeviceAccountDep &
  ConnectivityDep &
  EetApiDep &
  QerkoApiDep &
  QerkoSocketDep &
  QerkoConnectionStatusDep &
  SeenDueDocumentsDep

/** What the app's own runs add for the shared Cashu wallet. */
export type CashuBackgroundJobContext = AppBackgroundJobContext &
  CashuTopupDeps &
  CashuBookingDeps &
  CashuTokenListenerDeps

export type CashuBackgroundJob = Task<
  AsyncDisposable,
  never,
  CashuBackgroundJobContext
>

export type AppBackgroundJob = Task<
  AsyncDisposable,
  never,
  AppBackgroundJobContext
>

/** What the Comgate job adds: Comgate's API, which only Finito's APK reaches. */
export type ComgateBackgroundJobContext = AppBackgroundJobContext &
  ComgateTerminalApiDep

export type ComgateBackgroundJob = Task<
  AsyncDisposable,
  never,
  ComgateBackgroundJobContext
>

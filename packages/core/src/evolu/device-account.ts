import {
  booleanToSqliteBoolean,
  createIdFromString,
  type DeleteDatabaseError,
  evoluJsonArrayFrom,
  evoluJsonObjectFrom,
  type KyselyNotNull,
  type MutationOptions,
  type OwnerId,
  type OwnerTransport,
  type Result,
  sqliteFalse,
  sqliteTrue,
  type WebSocketUrl,
  WebSocketUrlFromString,
} from "@evolu/common"
import {
  defaultReceiptPrinterCharset,
  type ReceiptPrinterCharset,
} from "../integrations/escpos/escpos-charsets.ts"
import type { DeviceId } from "../modules/device/device-types.ts"
import { cacheQuery } from "../modules/shared/evolu-utils.ts"
import {
  createMasterKey,
  deriveEvoluOwnerId,
  type MasterKey,
} from "../modules/shared/key-derivation.ts"
import {
  NonEmptyString255,
  type TimestampMs,
  WssUrl,
} from "../modules/shared/schema.ts"
import { createRandomDisplayName } from "../utils/random-name.ts"
import {
  type AccountEvoluTransportId,
  createDeviceQuery,
  type DemoAccountState,
  type DeviceAccountId,
  type DeviceAnimations,
  type DeviceEvolu,
  type DeviceSettings,
  type DeviceSettingsRow,
  deviceSettingsId,
} from "./device-client.ts"

export interface DeviceAccount {
  readonly id: DeviceAccountId
  readonly masterKey: MasterKey
  readonly name: string
  /** Not null on a demo account, which never syncs (demo-data/0001). */
  readonly demo: DemoAccountState | null
  readonly device: {
    readonly id: DeviceId
    readonly name: string
  } | null
  readonly transports: ReadonlyArray<{
    readonly type: "WebSocket"
    readonly url: string
  }>
}

export const activeAccountQuery = createDeviceQuery((db) =>
  db
    .selectFrom("account")
    .select((eb) => [
      "account.id as id",
      "account.masterKey as masterKey",
      "account.name as name",
      "account.demo as demo",

      evoluJsonObjectFrom(
        eb
          .selectFrom("device")
          .select(["device.id as id", "device.name as name"])
          .where("device.isDeleted", "is not", sqliteTrue)
          .where("device.name", "is not", null)
          .$narrowType<{
            name: KyselyNotNull
          }>()
      ).as("device"),

      evoluJsonArrayFrom(
        eb
          .selectFrom("accountEvoluTransport")
          .leftJoin(
            "accountEvoluTransportWebsocket",
            "accountEvoluTransportWebsocket.id",
            "accountEvoluTransport.id"
          )
          .select([
            "accountEvoluTransport.type as type",
            "accountEvoluTransportWebsocket.url as url",
          ])
          .whereRef("accountEvoluTransport.accountId", "=", "account.id")
          .where("accountEvoluTransport.isDeleted", "is not", sqliteTrue)
          .where("accountEvoluTransport.type", "is not", null)
          .where("accountEvoluTransportWebsocket.url", "is not", null)
          .where("accountEvoluTransport.isActive", "=", sqliteTrue)
          .where(
            "accountEvoluTransportWebsocket.isDeleted",
            "is not",
            sqliteTrue
          )
          .$narrowType<{
            type: KyselyNotNull
            url: KyselyNotNull
          }>()
      ).as("transports"),
    ])
    .where("account.isDeleted", "is not", sqliteTrue)
    .where("account.masterKey", "is not", null)
    .where("account.name", "is not", null)
    .orderBy("account.lastUseAt", "desc")
    .limit(1)
    .$narrowType<{
      name: KyselyNotNull
      masterKey: KyselyNotNull
    }>()
)

/**
 * The device account under `id`, a removed one included: re-adding it
 * revives that row instead of adding a second one (account/0003).
 */
const accountByIdQuery = cacheQuery((id: DeviceAccountId) =>
  createDeviceQuery((db) =>
    db
      .selectFrom("account")
      .select(["account.id", "account.isDeleted", "account.localDataDeletedAt"])
      .where("account.id", "=", id)
      .where("account.name", "is not", null)
  )
)

export const accountListQuery = createDeviceQuery((db) =>
  db
    .selectFrom("account")
    .select([
      "account.id",
      "account.name",
      "account.createdAt",
      "account.lastUseAt",
      "account.nostrPicture",
      "account.nostrName",
    ])
    .where("account.isDeleted", "is not", sqliteTrue)
    .where("account.name", "is not", null)
    .where("account.masterKey", "is not", null)
    .where("account.createdAt", "is not", null)
    .where("account.lastUseAt", "is not", null)
    .orderBy("account.createdAt", "asc")
    .$narrowType<{
      name: KyselyNotNull
      createdAt: KyselyNotNull
      lastUseAt: KyselyNotNull
    }>()
)

export const createAccountMasterKey = (): MasterKey => createMasterKey()

export const createRandomAccountName = () =>
  NonEmptyString255(createRandomDisplayName())

/**
 * Stands in for the active account's app owner id inside a stored transport
 * URL, so a relay that addresses a room by path can be configured without
 * knowing which account will use it. `resolveTransportUrl` substitutes it
 * before the URL is dialed; the stored row keeps the placeholder.
 *
 * The owner id is what every relay already routes this account's messages by,
 * and it is a 22-character Base64Url string — exactly the letters, digits,
 * `-` and `_` a room id may contain — so it needs no escaping.
 */
// biome-ignore lint/suspicious/noTemplateCurlyInString: the literal `${appOwnerId}` is the stored syntax, not an interpolation that lost its backticks.
export const appOwnerIdPlaceholder = "${appOwnerId}"

/**
 * Matches the placeholder both as written and percent-encoded, because a URL
 * that has been through `new URL()` carries `$%7BappOwnerId%7D` instead. An
 * unsubstituted placeholder would put every account in one shared room, which
 * is worth two forms in one regex to rule out.
 */
const appOwnerIdPlaceholderPattern = /\$(?:\{appOwnerId\}|%7BappOwnerId%7D)/giu

/**
 * The URL Evolu dials for a stored one: the placeholder substituted, in the
 * canonical spelling Evolu requires (`wss://evolu.linky.fit/`, as Evolu also
 * labels the relay), or null for a stored URL Evolu cannot dial.
 */
export const resolveTransportUrl = (
  url: string,
  appOwnerId: string
): WebSocketUrl | null => {
  const resolved = WebSocketUrlFromString.fromUnknown(
    url.replace(appOwnerIdPlaceholderPattern, appOwnerId)
  )
  return resolved.ok ? resolved.value : null
}

/**
 * What the account's app owner syncs over: its active stored transports with
 * the placeholder resolved by the app owner's id, those Evolu cannot dial
 * left out, and none on a demo account, which never syncs (demo-data/0001).
 */
export const resolveAccountTransports = (
  account: Pick<DeviceAccount, "demo" | "transports">,
  appOwnerId: OwnerId
): ReadonlyArray<OwnerTransport> =>
  account.demo === null
    ? account.transports.flatMap((transport) => {
        const url = resolveTransportUrl(transport.url, appOwnerId)
        return url === null ? [] : [{ ...transport, url }]
      })
    : []

/**
 * The transports a new account starts with: Linky's plain relay and the live
 * relay under the app's own host. Each app names its host (brand/0006); every
 * host reaches the one live relay, so devices of both apps meet in a room.
 */
export const createDefaultEvoluTransportUrls = (
  liveRelayHost: string
): readonly [WssUrl, WssUrl] => [
  WssUrl("wss://evolu.linky.fit"),
  WssUrl(`wss://${liveRelayHost}/${appOwnerIdPlaceholder}`),
]

const createAccountEvoluTransportId = ({
  accountId,
  type,
  url,
}: {
  readonly accountId: DeviceAccountId
  readonly type: "WebSocket"
  readonly url: WssUrl
}): AccountEvoluTransportId =>
  createIdFromString<"DeviceAccountEvoluTransportId">(
    JSON.stringify({ accountId, type, url })
  )

export const upsertAccountEvoluWebsocketTransport = (
  deviceEvolu: DeviceEvolu,
  {
    accountId,
    isActive,
    url,
  }: {
    readonly accountId: DeviceAccountId
    readonly isActive: typeof sqliteFalse | typeof sqliteTrue
    readonly url: WssUrl
  },
  options?: MutationOptions
): AccountEvoluTransportId => {
  const id = createAccountEvoluTransportId({
    accountId,
    type: "WebSocket",
    url,
  })

  deviceEvolu.upsert(
    "accountEvoluTransport",
    {
      id,
      accountId,
      type: "WebSocket",
      isActive,
      // Brings back a transport the account's removal deleted.
      isDeleted: sqliteFalse,
    },
    options
  )
  deviceEvolu.upsert(
    "accountEvoluTransportWebsocket",
    {
      id,
      url,
      isDeleted: sqliteFalse,
    },
    options
  )

  return id
}

/** An account's live sync transports with their on/off state, newest first. */
export const accountTransportsQuery = cacheQuery((accountId: DeviceAccountId) =>
  createDeviceQuery((db) =>
    db
      .selectFrom("accountEvoluTransport")
      .innerJoin(
        "accountEvoluTransportWebsocket",
        "accountEvoluTransportWebsocket.id",
        "accountEvoluTransport.id"
      )
      .select([
        "accountEvoluTransport.id as id",
        "accountEvoluTransport.type as type",
        "accountEvoluTransport.isActive as isActive",
        "accountEvoluTransportWebsocket.url as url",
      ])
      .where("accountEvoluTransport.accountId", "=", accountId)
      .where("accountEvoluTransport.isDeleted", "is not", sqliteTrue)
      .where("accountEvoluTransport.isActive", "is not", null)
      .where("accountEvoluTransportWebsocket.isDeleted", "is not", sqliteTrue)
      .where("accountEvoluTransportWebsocket.url", "is not", null)
      .orderBy("accountEvoluTransport.createdAt", "desc")
      .$narrowType<{
        isActive: KyselyNotNull
        url: KyselyNotNull
      }>()
  )
)

/** Turns one of an account's sync transports on or off. */
export const setAccountEvoluTransportActive = (
  deviceEvolu: DeviceEvolu,
  {
    id,
    isActive,
  }: {
    readonly id: AccountEvoluTransportId
    readonly isActive: typeof sqliteFalse | typeof sqliteTrue
  },
  options?: MutationOptions
): void => {
  deviceEvolu.update("accountEvoluTransport", { id, isActive }, options)
}

/**
 * What an account brought from another device keeps: its name, and its
 * transports in their stored form, so one on a custom sync server syncs here
 * too. Without them the account gets a random name and the app's
 * `defaultTransports` (`createDefaultEvoluTransportUrls`).
 */
export interface NewAccountOptions {
  readonly defaultTransports: ReadonlyArray<WssUrl>
  readonly name?: NonEmptyString255 | undefined
  readonly transports?: ReadonlyArray<WssUrl> | undefined
}

/**
 * A device account's id, the same on every device and every time the
 * account is added, so adding it twice — even in two concurrent calls —
 * writes one row (account/0003). Derived from the app owner id, which sync
 * URLs carry anyway, not from the master key: the id may end up in logs.
 */
export const deriveDeviceAccountId = (masterKey: MasterKey): DeviceAccountId =>
  createIdFromString<"DeviceAccountId">(
    `payky-device-account:${deriveEvoluOwnerId(masterKey)}`
  )

const accountTransportUrls = (
  options: NewAccountOptions
): ReadonlyArray<WssUrl> =>
  options.transports !== undefined && options.transports.length > 0
    ? options.transports
    : options.defaultTransports

export const insertAccount = (
  deviceEvolu: DeviceEvolu,
  masterKey: MasterKey,
  options: NewAccountOptions
): DeviceAccount => {
  const name = options.name ?? createRandomAccountName()
  const transportUrls = accountTransportUrls(options)
  const accountId = deriveDeviceAccountId(masterKey)
  deviceEvolu.upsert("account", {
    id: accountId,
    name,
    masterKey,
    lastUseAt: Date.now(),
    isDeleted: sqliteFalse,
  })
  for (const url of transportUrls) {
    upsertAccountEvoluWebsocketTransport(deviceEvolu, {
      accountId,
      isActive: sqliteTrue,
      url,
    })
  }

  return {
    id: accountId,
    masterKey,
    name,
    demo: null,
    device: null,
    // Mirrors what the upserts above wrote, so the account syncs in the
    // session that created it rather than only after the next reload.
    transports: transportUrls.map((url) => ({
      type: "WebSocket" as const,
      url,
    })),
  }
}

/**
 * Adds a demo account and makes it the active one (demo-data/0001). Its
 * transports are stored switched off, so the settings show the relays it
 * does not use; `evoluAtom` keeps it off the network regardless. Its history
 * is generated once the app reloads into it, while `demo` is `pending`.
 */
export const insertDemoAccount = (
  deviceEvolu: DeviceEvolu,
  name: NonEmptyString255,
  defaultTransports: ReadonlyArray<WssUrl>,
  options?: MutationOptions
): DeviceAccountId => {
  const masterKey = createAccountMasterKey()
  const accountId = deriveDeviceAccountId(masterKey)
  deviceEvolu.upsert(
    "account",
    {
      id: accountId,
      name,
      masterKey,
      lastUseAt: Date.now(),
      demo: "pending",
      isDeleted: sqliteFalse,
    },
    options
  )
  for (const url of defaultTransports) {
    upsertAccountEvoluWebsocketTransport(
      deviceEvolu,
      { accountId, isActive: sqliteFalse, url },
      options
    )
  }

  return accountId
}

export function markDemoAccountSeeded(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  options?: MutationOptions
) {
  deviceEvolu.update("account", { id: accountId, demo: "seeded" }, options)
}

/** Until when this device keeps the account's backup reminder away. */
export const backupReminderSnoozeQuery = cacheQuery(
  (accountId: DeviceAccountId) =>
    createDeviceQuery((db) =>
      db
        .selectFrom("account")
        .select("account.backupReminderSnoozedUntil")
        .where("account.id", "=", accountId)
    )
)

/**
 * Keeps the account's recovery-phrase backup reminder away on this device
 * until `until` (account/0007).
 */
export function snoozeBackupReminder(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  until: TimestampMs,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "account",
    { id: accountId, backupReminderSnoozedUntil: until },
    options
  )
}

export async function loadActiveAccountRow(deviceEvolu: DeviceEvolu) {
  const data = await deviceEvolu.loadQuery(activeAccountQuery)
  return data[0] ?? null
}

/**
 * Deletes an account's app database from this device: `deleteAccountLocalData`
 * (`account-wipe.ts`) on the caller's run, which has the Evolu platform deps
 * the device database's writes do not need.
 */
export type DeleteAccountLocalData = (
  masterKey: MasterKey
) => Promise<Result<void, DeleteDatabaseError>>

/**
 * Selects the account `masterKey` belongs to, reviving it if it was removed,
 * or adds it. An account already stored keeps its name; one that was removed
 * counts as `created`, since it was not on the device, and gets its
 * transports again when the removal deleted them (access/0014). Its app
 * database, when the removal did not get to delete it, is deleted first, so
 * the account does not come back with changes this device made before it
 * was removed; the start-up sweep no longer looks at a revived account.
 * Every account sits at its derived id, rows from before moved there by
 * `deviceAccountDerivedIdMigration`.
 */
export async function createOrSelectAccount(
  deviceEvolu: DeviceEvolu,
  masterKey: MasterKey,
  options: NewAccountOptions & {
    readonly deleteLocalData: DeleteAccountLocalData
  }
): Promise<{ readonly accountId: DeviceAccountId; readonly created: boolean }> {
  const [existingAccount] = await deviceEvolu.loadQuery(
    accountByIdQuery(deriveDeviceAccountId(masterKey))
  )

  if (existingAccount !== undefined) {
    const removed = existingAccount.isDeleted === sqliteTrue
    if (removed && existingAccount.localDataDeletedAt === null) {
      // A failure leaves the database to the account it belongs to: what
      // syncs from it is this account's own data.
      await options.deleteLocalData(masterKey)
    }
    deviceEvolu.update("account", {
      id: existingAccount.id,
      lastUseAt: Date.now(),
      ...(removed
        ? {
            isDeleted: sqliteFalse,
            deviceRegistered: null,
            localDataDeletedAt: null,
          }
        : {}),
    })
    const keptTransports = removed
      ? await deviceEvolu.loadQuery(accountTransportsQuery(existingAccount.id))
      : []
    if (removed && keptTransports.length === 0) {
      for (const url of accountTransportUrls(options)) {
        upsertAccountEvoluWebsocketTransport(deviceEvolu, {
          accountId: existingAccount.id,
          isActive: sqliteTrue,
          url,
        })
      }
    }
    return { accountId: existingAccount.id, created: removed }
  }

  const account = insertAccount(deviceEvolu, masterKey, options)
  return { accountId: account.id, created: true }
}

export function selectAccount(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "account",
    {
      id: accountId,
      lastUseAt: Date.now(),
    },
    options
  )
}

/**
 * Writes the given device settings (language, theme, locale, ...) onto the
 * device's single settings row; the other columns keep their value.
 */
export function updateDeviceSettings(
  deviceEvolu: DeviceEvolu,
  patch: Partial<Omit<DeviceSettings, "id">>,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "deviceSettings",
    { id: deviceSettingsId, ...patch },
    options
  )
}

/**
 * The device's consent to the service proxy, as `isServiceProxyEnabled`
 * reads it. Both apps read it through this query, so they agree on the row.
 */
export const serviceProxySettingQuery = createDeviceQuery((db) =>
  db
    .selectFrom("deviceSettings")
    .select(["id", "serviceProxyEnabled"])
    .where("id", "=", deviceSettingsId)
)

/**
 * Whether this device lets a browser reach services without CORS through the
 * app's proxy. The one place that reads a missing row, `null` or
 * `sqliteFalse` as off.
 */
export const isServiceProxyEnabled = (
  row: Pick<DeviceSettingsRow, "serviceProxyEnabled"> | null | undefined
): boolean => row?.serviceProxyEnabled === sqliteTrue

/** Sets whether Finito animates on this device (settings/0007). */
export function setDeviceAnimations(
  deviceEvolu: DeviceEvolu,
  animations: DeviceAnimations,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "deviceSettings",
    { id: deviceSettingsId, animations },
    options
  )
}

/** Turns the device's consent to the service proxy on or off. */
export function setServiceProxyEnabled(
  deviceEvolu: DeviceEvolu,
  enabled: boolean,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "deviceSettings",
    {
      id: deviceSettingsId,
      serviceProxyEnabled: booleanToSqliteBoolean(enabled),
    },
    options
  )
}

export const receiptPrinterQuery = createDeviceQuery((db) =>
  db
    .selectFrom("deviceSettings")
    .select([
      "id",
      "receiptPrinterAddress",
      "receiptPrinterName",
      "receiptPrinterCharset",
    ])
    .where("id", "=", deviceSettingsId)
)

export interface PairedPrinter {
  readonly address: NonEmptyString255
  readonly name: NonEmptyString255
}

export interface ReceiptPrinter extends PairedPrinter {
  readonly charset: ReceiptPrinterCharset
}

export const receiptPrinterOf = (
  row:
    | Pick<
        DeviceSettingsRow,
        "receiptPrinterAddress" | "receiptPrinterName" | "receiptPrinterCharset"
      >
    | null
    | undefined
): ReceiptPrinter | null =>
  row?.receiptPrinterAddress === null ||
  row?.receiptPrinterAddress === undefined
    ? null
    : {
        address: row.receiptPrinterAddress,
        name: row.receiptPrinterName ?? row.receiptPrinterAddress,
        charset: row.receiptPrinterCharset ?? defaultReceiptPrinterCharset,
      }

export function selectReceiptPrinter(
  deviceEvolu: DeviceEvolu,
  printer: PairedPrinter | null,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "deviceSettings",
    {
      id: deviceSettingsId,
      receiptPrinterAddress: printer?.address ?? null,
      receiptPrinterName: printer?.name ?? null,
      receiptPrinterCharset: null,
    },
    options
  )
}

export function setReceiptPrinterCharset(
  deviceEvolu: DeviceEvolu,
  charset: ReceiptPrinterCharset,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "deviceSettings",
    { id: deviceSettingsId, receiptPrinterCharset: charset },
    options
  )
}

export function updateAccountName(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  name: string,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "account",
    {
      id: accountId,
      name: NonEmptyString255(name),
    },
    options
  )
}

const NOSTR_PICTURE_URL_MAX_LENGTH = 2048
/**
 * Room for the pictures both apps publish: at most 256 px a side, as JPEG,
 * which comes to some tens of kilobytes as a data URL.
 */
export const NOSTR_PICTURE_DATA_MAX_LENGTH = 96 * 1024

/**
 * What of an account's Nostr picture its device row keeps (account/0011): an
 * https URL of sane length, or an image data URL no larger than the apps'
 * own picker makes, which is what a picture chosen in the app is. Anything
 * else is left out, so the device database does not grow by whole images;
 * the account then shows its initial or the app's icon.
 */
export const storableNostrPicture = (picture: string | null): string | null => {
  if (picture === null) return null
  if (picture.startsWith("https://")) {
    return picture.length <= NOSTR_PICTURE_URL_MAX_LENGTH ? picture : null
  }
  return picture.startsWith("data:image/") &&
    picture.length <= NOSTR_PICTURE_DATA_MAX_LENGTH
    ? picture
    : null
}

/**
 * What of an account's Nostr name its device row keeps: the name trimmed, cut
 * to the column's 255 characters, and `null` when nothing is left.
 */
export const storableNostrName = (
  name: string | null
): NonEmptyString255 | null => {
  const trimmed = name?.trim().slice(0, 255) ?? ""
  return trimmed === "" ? null : NonEmptyString255(trimmed)
}

/**
 * Remembers the active account's published name and picture on its device
 * row, which the account list shows (account/0004, account/0011).
 */
export function updateAccountNostrProfile(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  profile: {
    readonly name: NonEmptyString255 | null
    readonly picture: string | null
  }
) {
  deviceEvolu.update("account", {
    id: accountId,
    nostrName: profile.name,
    nostrPicture: profile.picture,
  })
}

/**
 * The name the account list shows: the business's published name, else the
 * name the device gave the account.
 */
export const deviceAccountDisplayName = (account: {
  readonly name: string
  readonly nostrName: string | null
}): string => account.nostrName ?? account.name

/**
 * Marks the account removed from this device. Added again later, the device
 * joins the account anew (`deviceRegistered` cleared, access/0013). Its app
 * database stays until `removeAccountFromDevice` or the start-up sweep
 * deletes it (access/0014).
 */
export function removeDeviceAccount(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "account",
    {
      id: accountId,
      isDeleted: sqliteTrue,
      deviceRegistered: null,
      localDataDeletedAt: null,
    },
    options
  )
}

/**
 * Whether this device has registered itself in the account's app database
 * since the account was added to it (access/0013).
 */
export const deviceRegisteredQuery = cacheQuery((accountId: DeviceAccountId) =>
  createDeviceQuery((db) =>
    db
      .selectFrom("account")
      .select(["account.id", "account.deviceRegistered"])
      .where("account.id", "=", accountId)
  )
)

/** Notes that this device has registered itself in the account (access/0013). */
export function markDeviceRegistered(
  deviceEvolu: DeviceEvolu,
  accountId: DeviceAccountId,
  options?: MutationOptions
) {
  deviceEvolu.update(
    "account",
    { id: accountId, deviceRegistered: sqliteTrue },
    options
  )
}

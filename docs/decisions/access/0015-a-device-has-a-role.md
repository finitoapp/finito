# 0015 A device has a role

Status: accepted
Date: 2026-12-05

## Context

Under access/0013 the owner set up a device by picking one of six presets
(None, Basic, Staff, Shift lead, Manager, Owner) and, from then on, the
device was only a set of permissions: nothing said what it was for. In
Finito the owner thinks of devices by their job — the till at the counter,
a waiter's phone, a display facing the customer, the owner's own phone —
and six presets named by rank asked a question nobody in a café asks. The
device list, ordered by how much each device may do, did not read as the
café's devices either, and the PIN lock with its wizard sat under the list
as one more section.

This record supersedes access/0013. It restates everything 0013 decided,
so nothing of it is lost, and replaces its presets and its list order in
Finito.

## Decision

- A device carries a **role**: counter (Hlavní pokladna), waiter (Mobil
  obsluhy), customer display (Zákaznický displej) or owner (Majitel),
  stored in `device.role`. Each role has its permissions
  (`deviceRolePermissions`): counter those of the Shift lead preset, waiter
  Staff's, customer display none, owner all.
- Choosing a role — when the device is added, in the turn-on wizard, or in
  its detail — copies the role's permissions onto the device, in the same
  write (`setDeviceRole`). Permissions still live in `defaultPermissions`,
  so the access gate is unchanged.
- Editing permissions by hand keeps the role; the device then shows as
  customized for it, with a way back to the role's permissions.
- A device without a stored role — every device from before roles — shows
  the role its permissions equal, else Custom; no permissions at all match
  no role, so only a stored role says customer display.
- `role` is written only by whoever holds the PIN (or `admin`), as
  `defaultPermissions` is, and cleared with it when the device is removed.
  The device's own start-up upsert never writes it.
- In Finito's Settings → Devices this device is listed first, then the
  others by role in the order above, Custom last, then by name. The PIN
  lock is a switch below the list; turning it on opens the wizard on its
  own screen: the PIN, then each device's role. A device with neither a
  role nor permissions starts there as a waiter's phone, this device
  included (`wizardDeviceRoles`): it sells and discards but refunds and
  confirms nothing without the PIN, one permission more than Basic gave
  before, and the owner role would leave this device open to whoever holds
  it. A device that keeps its stored role keeps the permissions it holds,
  so hand edits survive turning the lock off and on again; one changed to
  another role takes that role's. Taking `admin` away from this device
  while the lock is on asks first, since only the PIN gives it back.
- Finito's add-device asks for the new device's role, with what it allows
  without the PIN shown, before the QR, and saves the role and its
  permissions onto the device id the new device sends once the transfer is
  done; the permissions are adjusted afterwards on the device's screen.
- The web app keeps access/0013's presets, its add-device question (Basic
  preselected) and its list order — those with `admin` first, then by how
  many permissions they hold, then by name — for now. It writes no role, so
  its devices show in Finito by the role their permissions match.

What access/0013 decided otherwise holds unchanged:

- Each device upserts its own `device` row into the active account's app
  database on start (id, type, browser, OS). That write never touches
  `defaultPermissions`, `role`, `pinBlockedAt` or `pinUnblockToken`, and
  writes `name` only while the row has none: Evolu resolves each column
  last-write-wins, so writing them on every start would undo what the owner
  set. A device that has synced no row yet still has one once the owner has
  set its role or permissions, so those are kept and the device names it on
  arrival.
- A new device is named after what it is — its maker and model on a phone
  ("Samsung SM-A546B"), its browser and system in a browser ("Chrome ·
  macOS") — and only a device nothing is known about gets the random name.
  The name is renamable and syncs.
- Sending the account to a new device by QR (account/0001) starts in
  Settings → Devices, and asks there, while access control is on, what the
  new device may do (a role in Finito, a preset on the web). The new device
  sends its device id with its `hello`, and the source saves the choice onto
  that id once the transfer is done; an older device that sends no id
  starts with none, to be set once it shows up. Settings → Accounts keeps
  the receiving side (onboarding/0011).
- `defaultPermissions = null` is no permissions; a device whose defaults
  nobody set — a restore by phrase, any new row — starts there, with no
  role.
- Removing a device signs it out of the account: the row is tombstoned
  with its permissions and role cleared, and the device, on seeing the
  tombstone — at its next start, or as it syncs in while running — drops
  the account from its device database and goes to whatever account is
  left, or to onboarding (access/0014 deletes its data too). The owner is
  told why. Removal asks for the PIN even on a device with `admin`, once
  there is one, as every irreversible access change does (access/0001); the
  device itself cannot be removed from its own list.
- A device tells an old tombstone from a removal by a flag in its device
  database, set once it has registered since the account was added: a
  device that has not yet registered in this account (a new transfer, a
  restore, a rejoin after being removed) writes its row back alive, so a
  removal from before it joined cannot sign it out; one that has registered
  never writes `isDeleted`, so a removal wins.
- The device id lives in the device database (access/0004's migration).

## Alternatives considered

- A role linked to its permissions, so editing the role's permissions
  changes every device with it: presets were never linked (access/0004),
  and one waiter's phone that may also refund would need a role of its own.
- Deriving the role from the permissions alone, with no column: the owner
  role and a counter given every permission by hand would be one device,
  and a customized device would lose what it is for.
- Keeping the presets in Finito beside the roles: two ways to say the same
  thing on one screen.
- Defaulting this device to the owner role in the wizard: the device the
  owner happens to hold while turning the lock on is often the counter
  till, which would then need no PIN for anything.

## Consequences

- `device.role` is one more column; existing rows read `null` and show the
  role their permissions match, so nothing has to be migrated.
- A customer display holds no permissions, the same `null` as a device
  nobody set up; only a stored role tells them apart, so a device with
  neither a role nor permissions shows as Custom.
- The two apps set devices up differently until the web app takes roles
  too; a device set up from a web preset that matches no role shows as
  Custom in Finito.
- A device offline since its removal keeps the account until it next
  connects; the owner sees it listed as removed only after that.
- A device whose device database was cleared registers as a new device,
  with no role or permissions, as before.
- The QR transfer's `hello` carries the device id; the two sides stay
  compatible with older builds that do not send or read it.

## Enforced by

- `packages/core/src/modules/device/device-actions.test.ts > device roles > choosing a role saves it with the role's permissions`
- `packages/core/src/modules/device/device-actions.test.ts > device roles > editing permissions by hand keeps the role, and registering again keeps both`
- `packages/core/src/modules/device/device-actions.test.ts > device roles > a new device can be given a role with permissions edited before it registers`
- `packages/core/src/modules/device/device-actions.test.ts > device roles > removing a device clears its role, so it rejoins with none`
- `packages/core/src/modules/access/access-actions.test.ts > enableAccessControl > saves each device's role with its permissions when the wizard gives one`
- `packages/app-shared/src/access-form.test.ts > roleOfDevice > shows the stored role, however the permissions were edited`
- `packages/app-shared/src/access-form.test.ts > roleOfDevice > shows a device without a role the role its permissions match, else Custom`
- `packages/app-shared/src/access-form.test.ts > roleOfDevice > shows a device with no permissions and no role as Custom, not as a customer display`
- `packages/app-shared/src/access-form.test.ts > isCustomizedForRole > is true only when the permissions differ from the role's`
- `packages/app-shared/src/access-form.test.ts > wizardDeviceRoles > keeps a device's role and makes an untouched one, this device included, a waiter's phone`
- `packages/app-shared/src/access-form.test.ts > wizardDeviceRoles > keeps the permissions edited by hand on a device that keeps its role`
- `apps/native-app/src/features/settings/access/access-settings-access.test.ts > asks before a role, a reset or a switch takes admin away from this device while the lock is on`
- `packages/app-shared/src/access-form.test.ts > sortDevicesByRole > lists devices by role, Custom last, then by name`
- `packages/app-shared/src/access-form.test.ts > sortDevicesByPermissions > lists admins first, then by how much a device may do, then by name`
- `packages/core/src/modules/device/device-actions.test.ts > device rows > registering again keeps the name and permissions the owner set`
- `packages/core/src/modules/device/device-actions.test.ts > device rows > a device removed from another one is told so and does not come back`
- `packages/core/src/modules/device/device-actions.test.ts > device rows > a device joining the account again rejoins over its old removal, with no permissions`
- `packages/core/src/modules/device/device-actions.test.ts > device rows > permissions set before a device first registers stay, and the device names its row`
- `packages/core/src/modules/device/device-utils.test.ts > defaultDeviceName > names a device by its maker and model`
- `packages/core/src/modules/device/device-utils.test.ts > defaultDeviceName > names a device without a model by its browser and system`
- `packages/core/src/modules/device/device-utils.test.ts > defaultDeviceName > leaves a device it knows nothing about to the random name`
- `packages/core/src/integrations/nostr/nostr-account-transfer.test.ts > account transfer session > tells the source which device the account went to`
- `packages/core/src/modules/access/access-utils.test.ts > device permissions > null is no permissions`
- `packages/core/src/migrations/device-id-migration.test.ts > deviceIdMigration > moves the device id out of localStorage into the device database`
- `apps/native-app/src/features/settings/access/access-settings-access.test.ts > asks for the PIN, once there is one, before removing a device signs it out`
- `apps/native-app/src/features/settings/access/access-flows-access.test.ts > saves the role chosen for a new device, with its permissions, once it says which device it is`
- `apps/native-app/src/features/settings/access/access-flows-access.test.ts > turns access control on with every device's role in the same batch as the PIN`
- `apps/web-app/e2e/access.spec.ts > a device with no permissions starts on the PIN screen`
- `apps/web-app/e2e/access-gates.spec.ts > Settings → Devices edits, renames and removes devices`

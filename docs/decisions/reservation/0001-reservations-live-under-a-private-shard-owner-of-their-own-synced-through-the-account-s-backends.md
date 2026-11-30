# 0001 Reservations live under a private shard owner of their own, synced through the account's backends

Status: accepted
Date: 2026-11-30

## Context

A business takes table bookings by phone and in person, and wants them on
every device of the account. A booking carries a guest's name and party
size, often a phone number or an e-mail: personal data of people who are not
the merchant's users and never agreed to more than being called back.

The account's other partitions are public. The site, offer and opening hours
owners are `SharedOwner`s whose readonly half the business site reads, and
that half reveals every value the owner ever held (business-site/0001,
offer/0001, opening-hours/0001). They sync through the site's relay,
`wss://evolu.linky.fit`. The app owner is private and syncs through the
account's own transports (Settings → Backends), but holds everything else:
payments, bills, the catalog.

Evolu keeps every value a column ever held, on every device and, encrypted,
on every relay; a delete is a tombstone. Evolu's `ShardOwner` is the private
partition it recommends for application data, one that can be synced on its
own terms and, with `evolu.deleteOwner`, deleted from a device as a whole.

finito-backup kept reservations under the app owner.

## Decision

Each account has one reservation owner, a `ShardOwner` that holds the
`reservation` table and nothing else, and its readonly half is never handed
out.

- **The owner.** `deriveReservationOwner` is Evolu's `deriveShardOwner` over
  the app owner, path `["reservation"]`: SLIP-21 over the app owner's
  encryption key, as the other owners are derived. Every device of the
  account and a restore from the recovery phrase get the same one, and it
  takes no path in the master key's BIP-85 tree, which Linky shares.
- **The backends.** It syncs through the account's own transports, the app
  owner's: the same stored URLs, a `${appOwnerId}` placeholder resolved with
  the app owner's id, so it rides the app owner's relay rooms and
  connections. Never through the site's relay, and not at all on a demo
  account, which has no transports (demo-data/0001).
- **One writer.** `reservation-actions.ts` alone writes the table, every
  write there names the owner, and every query in `reservation-queries.ts`
  filters by the owner it is handed (`reservation-isolation.test.ts`).

## Alternatives considered

- **Under the app owner**, as finito-backup did: no owner to derive or sync,
  but the guests' data could then never be erased apart from the account's
  whole history, and a later online booking could not be given an owner of
  its own to write into.
- **A `SharedOwner`**, as the other derived owners are: its readonly half
  exists to be handed out, which this owner never is. A `ShardOwner` says
  so in its type, and `deleteOwner` takes it.
- **The site's relay**, as the public owners use: guests' data would go to a
  relay the merchant did not choose, under Linky's retention and quota.

## Consequences

- Reservations follow the merchant's backends: a relay added, removed or
  switched off in Settings → Backends carries them or stops carrying them
  as it does the app owner.
- Evolu keeps every value a reservation ever held, deleted ones included, on
  each device and relay of the account. Erasing a guest's data needs the
  owner rotated (`["reservation", n]`) with its live rows copied over and the
  old owner deleted, or old rows anonymized; neither exists yet.
- Removing a device or an account deletes the account's whole app database,
  reservation rows included (access/0014). Only the app owner stops syncing
  before that; the reservation owner goes on until the database is deleted,
  as Linky's Cashu owners do.
- The derivation is pinned: a changed path would leave every account's
  reservations under an owner nothing reads.

## Enforced by

- `packages/core/src/modules/reservation/reservation-owner.test.ts > reservation owner derivation > derives the pinned private reservation owner from the account's Evolu owner`
- `packages/core/src/modules/reservation/reservation-owner.test.ts > reservation owner derivation > is none of the public owners whose readonly half the site reads`
- `packages/core/src/modules/reservation/reservation-isolation.test.ts > the reservation table is isolated > only reservation-actions.ts writes it`
- `packages/core/src/modules/reservation/reservation-isolation.test.ts > the reservation table is isolated > every write names an owner`
- `packages/core/src/modules/reservation/reservation-isolation.test.ts > the reservation table is isolated > every query filters by the owner it is handed`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > write every row under the given owner, never the app owner`
- `apps/native-app/src/atoms/reservation.test.ts > the reservation owner > a real account syncs it through its own backends, in the app owner's rooms`
- `apps/native-app/src/atoms/reservation.test.ts > the reservation owner > a demo account, or one with every backend off, syncs nothing`

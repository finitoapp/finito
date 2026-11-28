import { type NativeModule, requireOptionalNativeModule } from "expo"
import type { Secp256k1Native } from "./spark-secp256k1.ts"

/** What the app calls of `modules/finito-secp256k1`. */
interface FinitoSecp256k1 extends Secp256k1Native {
  /** Core's `NostrNativeCrypto.verifyEvent`. */
  readonly verifyNostrEvent: (
    serialized: string,
    id: string,
    pubkey: string,
    sig: string
  ) => boolean
  /** Core's `NostrNativeCrypto.signEvent`. */
  readonly signNostrEvent: (
    serialized: string,
    secretKey: Uint8Array
  ) => { readonly id: string; readonly sig: string }
  /** Core's `NostrNativeCrypto.conversationKey`. */
  readonly nip44ConversationKey: (
    secretKey: Uint8Array,
    pubkey: string
  ) => Uint8Array
}

/** `modules/finito-secp256k1`: libsecp256k1. */
declare class FinitoSecp256k1NativeModule
  extends NativeModule
  implements FinitoSecp256k1
{
  publicKey(privateKey: Uint8Array): Uint8Array
  multiply(point: Uint8Array, scalar: Uint8Array): Uint8Array
  add(a: Uint8Array, b: Uint8Array): Uint8Array
  decompress(point: Uint8Array): Uint8Array
  verifyNostrEvent(
    serialized: string,
    id: string,
    pubkey: string,
    sig: string
  ): boolean
  signNostrEvent(
    serialized: string,
    secretKey: Uint8Array
  ): { readonly id: string; readonly sig: string }
  nip44ConversationKey(secretKey: Uint8Array, pubkey: string): Uint8Array
}

/** Null in a binary built before the module existed, which keeps noble's. */
export const finitoSecp256k1: FinitoSecp256k1 | null =
  requireOptionalNativeModule<FinitoSecp256k1NativeModule>("FinitoSecp256k1")

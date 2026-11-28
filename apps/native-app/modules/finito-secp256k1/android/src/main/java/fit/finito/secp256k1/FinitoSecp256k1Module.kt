package fit.finito.secp256k1

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * libsecp256k1 for the Spark SDK's noble secp256k1
 * (`src/platform/spark-secp256k1.ts`): its point operations, synchronous, as
 * noble's own are; and for Nostr (core's `NostrNativeCrypto`, installed by
 * `src/platform/native-crypto.ts`), an event's signature and check and
 * NIP-44's conversation key. Every point comes back uncompressed (`04 ‖ x ‖ y`), and a
 * key, scalar or point libsecp256k1 rejects throws, which leaves the
 * operation to noble.
 *
 * Built here from Bitcoin Core's source (`CMakeLists.txt`) with only what
 * these functions need, ~0.1 MB per ABI where a prebuilt library with
 * its full tables took 1.3 MB. On the PAX A920Pro each call takes under a
 * millisecond from JS, where OpenSSL through Quick Crypto took 4.8 ms for
 * `key⋅G` and 38 ms for `k⋅P`.
 */
class FinitoSecp256k1Module : Module() {
  override fun definition() = ModuleDefinition {
    Name("FinitoSecp256k1")

    // key⋅G
    Function("publicKey") { privateKey: ByteArray ->
      rejectedIfNull(FinitoSecp256k1Native.publicKey(privateKey))
    }

    // scalar⋅point
    Function("multiply") { point: ByteArray, scalar: ByteArray ->
      rejectedIfNull(FinitoSecp256k1Native.multiply(point, scalar))
    }

    // a + b
    Function("add") { a: ByteArray, b: ByteArray ->
      rejectedIfNull(FinitoSecp256k1Native.add(a, b))
    }

    Function("decompress") { point: ByteArray ->
      rejectedIfNull(FinitoSecp256k1Native.decompress(point))
    }

    // NIP-01: `id` is the lowercase hex SHA-256 of the serialized event and
    // `sig` its BIP-340 signature by `pubkey`, both hex. False, never a
    // throw, for anything malformed. Hashed here too, so JS only serializes.
    Function("verifyNostrEvent") { serialized: String, id: String, pubkey: String, sig: String ->
      verifyNostrEvent(serialized, id, pubkey, sig)
    }

    // NIP-01: the event's id and its BIP-340 signature by `secretKey`, hex.
    Function("signNostrEvent") { serialized: String, secretKey: ByteArray ->
      val hash = sha256(serialized)
      val auxRand = ByteArray(32).also { random.nextBytes(it) }
      val signature = rejectedIfNull(FinitoSecp256k1Native.signSchnorr(hash, secretKey, auxRand))
      mapOf("id" to toHex(hash), "sig" to toHex(signature))
    }

    // NIP-44 v2: HKDF-extract (HMAC-SHA256 keyed by "nip44-v2") over the x of
    // secretKey⋅P, P the even-y point of the x-only `pubkey`. Throws for a
    // key that is no point, as nostr-tools does.
    Function("nip44ConversationKey") { secretKey: ByteArray, pubkey: String ->
      val x = fromHex(pubkey, 32) ?: throw IllegalArgumentException("Not an x-only public key.")
      val shared = rejectedIfNull(FinitoSecp256k1Native.multiply(byteArrayOf(0x02) + x, secretKey))
      Mac.getInstance("HmacSHA256").run {
        init(SecretKeySpec("nip44-v2".toByteArray(Charsets.US_ASCII), "HmacSHA256"))
        doFinal(shared.copyOfRange(1, 33))
      }
    }
  }

  private val random = SecureRandom()

  private fun sha256(text: String): ByteArray =
    MessageDigest.getInstance("SHA-256").digest(text.toByteArray(Charsets.UTF_8))

  private fun verifyNostrEvent(serialized: String, id: String, pubkey: String, sig: String): Boolean {
    val hash = sha256(serialized)
    if (toHex(hash) != id) return false
    val signature = fromHex(sig, 64) ?: return false
    val publicKey = fromHex(pubkey, 32) ?: return false
    return FinitoSecp256k1Native.verifySchnorr(signature, hash, publicKey)
  }

  private fun toHex(bytes: ByteArray): String {
    val hex = StringBuilder(bytes.size * 2)
    for (byte in bytes) {
      val value = byte.toInt() and 0xff
      hex.append(HEX_DIGITS[value ushr 4]).append(HEX_DIGITS[value and 0x0f])
    }
    return hex.toString()
  }

  // Exactly `length` bytes of hex, either case, as noble reads it; else null.
  private fun fromHex(hex: String, length: Int): ByteArray? {
    if (hex.length != length * 2) return null
    val bytes = ByteArray(length)
    for (index in 0 until length) {
      val high = hexValue(hex[index * 2])
      val low = hexValue(hex[index * 2 + 1])
      if (high < 0 || low < 0) return null
      bytes[index] = ((high shl 4) or low).toByte()
    }
    return bytes
  }

  private fun rejectedIfNull(point: ByteArray?): ByteArray =
    point ?: throw IllegalArgumentException("libsecp256k1 rejected the input.")

  // ASCII hex only: `Character.digit` takes other scripts' digits too.
  private fun hexValue(char: Char): Int = when (char) {
    in '0'..'9' -> char - '0'
    in 'a'..'f' -> char - 'a' + 10
    in 'A'..'F' -> char - 'A' + 10
    else -> -1
  }

  private companion object {
    const val HEX_DIGITS = "0123456789abcdef"
  }
}

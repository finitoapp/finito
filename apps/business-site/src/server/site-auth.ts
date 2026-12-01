import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

/*
 * The two credentials: the admin token, from the env,
 * for the admin API only, and per site a pairing code traded once for a
 * site token. The store holds only the SHA-256 of a code or a token.
 */

const sha256 = (secret: string): Buffer =>
  createHash("sha256").update(secret).digest()

/** A secret's SHA-256 as the store holds it, in hex. */
export const secretHash = (secret: string): string =>
  sha256(secret).toString("hex")

/** A new pairing code or site token: 32 random bytes, base64url. */
export const createSiteSecret = (): string =>
  randomBytes(32).toString("base64url")

/** Whether `secret` is the one `storedHash` was made from, in constant time. */
export const matchesSecretHash = (
  secret: string,
  storedHash: string
): boolean => {
  const stored = Buffer.from(storedHash, "hex")
  const given = sha256(secret)
  return stored.length === given.length && timingSafeEqual(stored, given)
}

/** The `Authorization: Bearer` token of a request, if it sends one. */
export const bearerToken = (request: Request): string | null =>
  /^Bearer (\S+)$/u.exec(request.headers.get("authorization") ?? "")?.[1] ??
  null

/**
 * Whether the request carries the admin token, compared in constant time
 * over the SHA-256 of both, which have equal lengths. No admin token set
 * means no request does.
 */
export const isAdminRequest = (
  request: Request,
  adminToken: string | undefined
): boolean => {
  const token = bearerToken(request)
  return (
    adminToken !== undefined &&
    token !== null &&
    timingSafeEqual(sha256(token), sha256(adminToken))
  )
}

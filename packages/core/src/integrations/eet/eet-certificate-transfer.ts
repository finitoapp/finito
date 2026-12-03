import type { Result } from "@evolu/common"
import { z } from "zod"

import type { DateDep } from "../../deps.ts"
import {
  type PairUri,
  type PaykyUriError,
  parseSessionUri,
  type WrongPaykyUriTypeError,
} from "../../modules/shared/payky-uri.ts"
import {
  startTransferSource,
  startTransferTarget,
  type TransferPurpose,
  type TransferSource,
  type TransferSourceState,
  type TransferTargetState,
} from "../nostr/nostr-account-transfer.ts"
import type { NostrDep } from "../nostr/nostr-client.ts"

/**
 * A cash-register certificate on its way from the computer it was
 * downloaded to into the phone (eet/0016): the `.p12` file as base64 and
 * its password, which the phone checks again before storing it. A `.p12`
 * from CA EET is 4–7 KiB; the cap keeps the whole message under NIP-44's
 * 64 KiB plaintext. Neither field is ever logged, put in an error or stored
 * on its way.
 */
export const EetCertificateTransferPayloadSchema = z.object({
  p12: z
    .string()
    .min(4)
    .max(60_000)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/u),
  password: z.string().min(1).max(64),
})
export type EetCertificateTransferPayload = z.output<
  typeof EetCertificateTransferPayloadSchema
>

const eetCertificateTransferPurpose: TransferPurpose<EetCertificateTransferPayload> =
  { uriType: "eet-cert", schema: EetCertificateTransferPayloadSchema }

/** A `payky:eet-cert` code, or why the text is not one. */
export const parseEetCertificateTransferUri = (
  text: string
): Result<PairUri, PaykyUriError | WrongPaykyUriTypeError> =>
  parseSessionUri(text.trim(), "eet-cert")

/** The phone: scans the computer's QR and receives the certificate. */
export const startEetCertificateTransferTarget = (
  deps: NostrDep & DateDep,
  {
    pair,
    onState,
  }: {
    readonly pair: PairUri
    readonly onState: (
      state: TransferTargetState<EetCertificateTransferPayload>
    ) => void
  }
): { readonly cancel: () => void } =>
  startTransferTarget(deps, {
    purpose: eetCertificateTransferPurpose,
    pair,
    onState,
  })

/** The computer: shows the QR and sends the certificate once the code matches. */
export const startEetCertificateTransferSource = (
  deps: NostrDep & DateDep,
  {
    payload,
    onState,
  }: {
    readonly payload: EetCertificateTransferPayload
    readonly onState: (state: TransferSourceState) => void
  }
): TransferSource =>
  startTransferSource(deps, {
    purpose: eetCertificateTransferPurpose,
    payload,
    onState,
  })

import { createIdFromString } from "@evolu/common"

import type { DeviceId } from "../device/device-types.ts"
import { PositiveInteger } from "../shared/schema.ts"
import type { TaxDocumentId } from "./tax-document-types.ts"

export const nextSerial = (
  largestSyncedSerial: number | null,
  lastSerialKeptOnDevice: number | null
): PositiveInteger =>
  PositiveInteger(
    Math.max(largestSyncedSerial ?? 0, lastSerialKeptOnDevice ?? 0) + 1
  )

export const formatDocumentNumber = (number: {
  readonly year: number
  readonly serial: number
}): string => `${number.year}-${String(number.serial).padStart(6, "0")}`

export const createTaxDocumentId = (document: {
  readonly deviceId: DeviceId
  readonly year: number
  readonly serial: number
}): TaxDocumentId =>
  createIdFromString<"TaxDocument">(
    `taxDocument:${document.deviceId}:${document.year}:${document.serial}`
  )

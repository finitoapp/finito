import { createIdFromString } from "@evolu/common"
import { sha256 } from "@noble/hashes/sha2.js"
import { utf8ToBytes } from "@noble/hashes/utils.js"

import type { DeviceId } from "../device/device-types.ts"
import { PositiveInteger } from "../shared/schema.ts"
import { SeriesCode, type TaxDocumentId } from "./tax-document-types.ts"

const crockfordAlphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
const seriesCodeLength = 4
const bitsPerCharacter = 5

export const deriveSeriesCode = (
  deviceId: DeviceId,
  salt: number
): SeriesCode => {
  const digest = sha256(
    utf8ToBytes(`payky-document-series:${deviceId}:${salt}`)
  )
  const firstTwentyBits =
    ((digest[0] ?? 0) << 12) | ((digest[1] ?? 0) << 4) | ((digest[2] ?? 0) >> 4)
  const characters = Array.from({ length: seriesCodeLength }, (_, index) => {
    const shift = (seriesCodeLength - 1 - index) * bitsPerCharacter
    return crockfordAlphabet[(firstTwentyBits >> shift) & 31]
  })
  return SeriesCode(characters.join(""))
}

export const chooseSeriesCode = (
  deviceId: DeviceId,
  codesOtherDevicesHold: ReadonlySet<string>
): SeriesCode => {
  for (let salt = 0; ; salt += 1) {
    const code = deriveSeriesCode(deviceId, salt)
    if (!codesOtherDevicesHold.has(code)) return code
  }
}

export const seriesCodeToIssueWith = (
  deviceId: DeviceId,
  codesDevicesHold: ReadonlyArray<{
    readonly id: DeviceId
    readonly documentSeriesCode: SeriesCode
  }>
): { readonly code: SeriesCode; readonly isNew: boolean } => {
  const own =
    codesDevicesHold.find((device) => device.id === deviceId)
      ?.documentSeriesCode ?? null
  const others = codesDevicesHold.filter((device) => device.id !== deviceId)
  const heldByAnEarlierDevice = others.some(
    (device) => device.documentSeriesCode === own && device.id < deviceId
  )
  if (own !== null && !heldByAnEarlierDevice) return { code: own, isNew: false }
  return {
    code: chooseSeriesCode(
      deviceId,
      new Set(others.map((device) => device.documentSeriesCode))
    ),
    isNew: true,
  }
}

export const nextSerial = (
  largestSyncedSerial: number | null,
  lastSerialKeptOnDevice: number | null
): PositiveInteger =>
  PositiveInteger(
    Math.max(largestSyncedSerial ?? 0, lastSerialKeptOnDevice ?? 0) + 1
  )

export const formatDocumentNumber = (number: {
  readonly seriesCode: SeriesCode
  readonly year: number
  readonly serial: number
}): string =>
  `${number.seriesCode}-${number.year}-${String(number.serial).padStart(6, "0")}`

export const createTaxDocumentId = (document: {
  readonly deviceId: DeviceId
  readonly year: number
  readonly serial: number
}): TaxDocumentId =>
  createIdFromString<"TaxDocument">(
    `taxDocument:${document.deviceId}:${document.year}:${document.serial}`
  )

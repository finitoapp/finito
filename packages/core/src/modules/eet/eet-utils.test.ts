import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import {
  DateStringSchema,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { TaxDocumentInput } from "../tax-document/tax-document-types.ts"
import { type EetDateTime, EetEstablishmentIdSchema } from "./eet-types.ts"
import {
  bytesToEetBase64,
  createEetSaleId,
  deriveEetAttemptState,
  deriveEetCertificateExpiry,
  deriveEetReversalAmount,
  deriveEetSaleStatus,
  deriveEetSetupStep,
  eetBase64ToBytes,
  eetCoversPayment,
  eetPolicyWarnings,
  extractEetMessageUuid,
  formatEetDateTime,
  getEetProductionStartsAt,
  getEetRecordingDeviceWaitEndsAt,
  getEetReversalStartsAt,
  getEetSaleStartsAt,
  getEetUnsupportedReason,
  hasLostEetAnswer,
  isEetFirstSending,
  isEetLogSyncEnabled,
  isEetSaleOverdue,
  isEetSandboxActive,
  looksLikeDisEstablishmentId,
  parseEetWarnings,
  resolveEetEnvironment,
  suggestEetCertificateLabel,
  toEetCashRegisterId,
} from "./eet-utils.ts"

const saleAt = "2027-01-09T16:45:36+01:00" as EetDateTime

describe("EetEstablishmentIdSchema", () => {
  test("accepts a whole number without leading zeros", () => {
    expect(EetEstablishmentIdSchema.safeParse("24").success).toBe(true)
    expect(EetEstablishmentIdSchema.safeParse("999999999").success).toBe(true)
  })

  test.each(["024", "A24", "0", "1000000000", "", " 24"])(
    "refuses %j",
    (value) => {
      expect(EetEstablishmentIdSchema.safeParse(value).success).toBe(false)
    }
  )
})

describe("createEetSaleId", () => {
  test("derives the same id for the same settlement of a payment on every device", () => {
    const paymentId = "p-aaaaaaaaaaaaaaaaaaaa" as PaymentId
    const accountTransactionId =
      "t-aaaaaaaaaaaaaaaaaaaa" as AccountTransactionId
    const saleId = createEetSaleId({ paymentId, accountTransactionId })

    expect(createEetSaleId({ paymentId, accountTransactionId })).toBe(saleId)
    expect(
      createEetSaleId({
        paymentId: "p-bbbbbbbbbbbbbbbbbbbb" as PaymentId,
        accountTransactionId,
      })
    ).not.toBe(saleId)
    expect(
      createEetSaleId({
        paymentId,
        accountTransactionId: "t-bbbbbbbbbbbbbbbbbbbb" as AccountTransactionId,
      })
    ).not.toBe(saleId)
  })
})

describe("toEetCashRegisterId", () => {
  test("takes the first 20 characters of the device id", () => {
    expect(toEetCashRegisterId("abcdefghij_klmnop-qrstu" as DeviceId)).toBe(
      "abcdefghij_klmnop-qr"
    )
  })
})

describe("formatEetDateTime", () => {
  test("writes the local time with its offset", () => {
    expect(formatEetDateTime(new Date("2027-01-09T15:45:36.900Z"))).toBe(
      "2027-01-09T16:45:36+01:00"
    )
    expect(formatEetDateTime(new Date("2027-07-09T15:45:36Z"))).toBe(
      "2027-07-09T17:45:36+02:00"
    )
  })
})

describe("bytesToEetBase64", () => {
  test("round-trips bytes", () => {
    const bytes = new Uint8Array([0, 1, 127, 128, 255])

    expect(eetBase64ToBytes(bytesToEetBase64(bytes))).toEqual(bytes)
  })
})

describe("getEetUnsupportedReason", () => {
  const reportable = {
    amount: NonNegativeInteger(25_000),
    currency: "CZK",
    environment: "production",
    settledAt: TimestampMs(Date.parse("2027-01-01T00:00:00+01:00")),
    productionFrom: null,
  } as const

  test("accepts a CZK amount", () => {
    expect(getEetUnsupportedReason(reportable)).toBeNull()
  })

  test("refuses another currency", () => {
    expect(getEetUnsupportedReason({ ...reportable, currency: "EUR" })).toBe(
      "currency"
    )
  })

  test("refuses an amount EET cannot carry", () => {
    expect(
      getEetUnsupportedReason({
        ...reportable,
        amount: NonNegativeInteger(10_000_000_000),
      })
    ).toBe("amount")
  })

  test("leaves out a production sale made before EET 2.0 opens", () => {
    expect(
      getEetUnsupportedReason({
        ...reportable,
        settledAt: TimestampMs(Date.parse("2026-12-31T23:59:59+01:00")),
      })
    ).toBe("beforeProductionStart")
  })

  test("reports from an earlier day the merchant chose", () => {
    expect(
      getEetUnsupportedReason({
        ...reportable,
        settledAt: TimestampMs(Date.parse("2026-12-15T00:00:00+01:00")),
        productionFrom: DateStringSchema.decode("2026-12-15"),
      })
    ).toBeNull()
  })

  test("sends to the playground whatever the day", () => {
    expect(
      getEetUnsupportedReason({
        ...reportable,
        environment: "playground",
        settledAt: TimestampMs(Date.parse("2026-07-01T00:00:00+02:00")),
      })
    ).toBeNull()
  })
})

describe("getEetProductionStartsAt", () => {
  test("starts at midnight in Prague, summer time included", () => {
    expect(getEetProductionStartsAt(null)).toBe(
      Date.parse("2027-01-01T00:00:00+01:00")
    )
    expect(
      getEetProductionStartsAt(DateStringSchema.decode("2026-10-01"))
    ).toBe(Date.parse("2026-10-01T00:00:00+02:00"))
  })
})

describe("resolveEetEnvironment", () => {
  test("defaults to production when it is available", () => {
    expect(
      resolveEetEnvironment({
        environment: null,
        isTestCertificate: false,
        isProductionAvailable: true,
      })
    ).toBe("production")
  })

  test("keeps the chosen playground", () => {
    expect(
      resolveEetEnvironment({
        environment: "playground",
        isTestCertificate: false,
        isProductionAvailable: true,
      })
    ).toBe("playground")
  })

  test("falls back to the playground without a production endpoint", () => {
    expect(
      resolveEetEnvironment({
        environment: "production",
        isTestCertificate: false,
        isProductionAvailable: false,
      })
    ).toBe("playground")
  })

  test("stays on the playground with a test certificate", () => {
    expect(
      resolveEetEnvironment({
        environment: "production",
        isTestCertificate: true,
        isProductionAvailable: true,
      })
    ).toBe("playground")
  })
})

describe("deriveEetSaleStatus", () => {
  test.each([
    {
      name: "a production confirmation",
      input: {
        confirmation: { isTest: false },
        environment: "production" as const,
        unsupportedReason: null,
        lastAttemptResult: null,
      },
      status: "confirmed",
    },
    {
      name: "a playground confirmation",
      input: {
        confirmation: { isTest: true },
        environment: "playground" as const,
        unsupportedReason: null,
        lastAttemptResult: null,
      },
      status: "testConfirmed",
    },
    {
      name: "a confirmation after a rejected attempt",
      input: {
        confirmation: { isTest: false },
        environment: "production" as const,
        unsupportedReason: null,
        lastAttemptResult: "rejected" as const,
      },
      status: "confirmed",
    },
    {
      name: "an unsupported currency",
      input: {
        confirmation: null,
        environment: "production" as const,
        unsupportedReason: "currency" as const,
        lastAttemptResult: null,
      },
      status: "unsupported",
    },
    {
      name: "a rejected attempt",
      input: {
        confirmation: null,
        environment: "production" as const,
        unsupportedReason: null,
        lastAttemptResult: "rejected" as const,
      },
      status: "rejected",
    },
    {
      name: "a retryable attempt",
      input: {
        confirmation: null,
        environment: "production" as const,
        unsupportedReason: null,
        lastAttemptResult: "retry" as const,
      },
      status: "pending",
    },
    {
      name: "no attempt yet",
      input: {
        confirmation: null,
        environment: "production" as const,
        unsupportedReason: null,
        lastAttemptResult: null,
      },
      status: "pending",
    },
  ])("derives $status for $name", ({ input, status }) => {
    expect(deriveEetSaleStatus(input)).toBe(status)
  })
})

describe("isEetSaleOverdue", () => {
  test("flags a pending sale 49 hours after the time of sale", () => {
    expect(
      isEetSaleOverdue({
        status: "pending",
        saleAt,
        now: new Date("2027-01-11T16:45:37+01:00"),
      })
    ).toBe(true)
    expect(
      isEetSaleOverdue({
        status: "pending",
        saleAt,
        now: new Date("2027-01-11T17:45:36+01:00"),
      })
    ).toBe(true)
  })

  test("does not flag a pending sale within 48 hours", () => {
    expect(
      isEetSaleOverdue({
        status: "pending",
        saleAt,
        now: new Date("2027-01-11T16:45:36+01:00"),
      })
    ).toBe(false)
  })

  test("flags a rejected sale and never a confirmed one", () => {
    const now = new Date("2027-01-12T00:00:00+01:00")

    expect(isEetSaleOverdue({ status: "rejected", saleAt, now })).toBe(true)
    expect(isEetSaleOverdue({ status: "confirmed", saleAt, now })).toBe(false)
    expect(isEetSaleOverdue({ status: "testConfirmed", saleAt, now })).toBe(
      false
    )
    expect(isEetSaleOverdue({ status: "unsupported", saleAt, now })).toBe(false)
  })
})

const tablet = "tablet-device-id-0001" as DeviceId
const phone = "phone-device-id-00001" as DeviceId
const startsAt = TimestampMs(Date.parse("2027-01-09T15:45:36.000Z"))
const minutesAfterStart = (minutes: number) =>
  new Date(startsAt + minutes * 60 * 1000)
const noAttempt: {
  readonly attemptStartedAt: TimestampMs | null
  readonly lastAttemptAt: TimestampMs | null
} = { attemptStartedAt: null, lastAttemptAt: null }

describe("isEetFirstSending", () => {
  test.each([
    ["the recording device right after the start", tablet, noAttempt, 0, true],
    ["the recording device at 5 minutes", tablet, noAttempt, 5, true],
    ["the recording device after 5 minutes", tablet, noAttempt, 6, false],
    ["another device", phone, noAttempt, 0, false],
    [
      "an attempt already started",
      tablet,
      { attemptStartedAt: startsAt, lastAttemptAt: null },
      1,
      false,
    ],
    [
      "an attempt from before attempts were recorded up front",
      tablet,
      { attemptStartedAt: null, lastAttemptAt: startsAt },
      1,
      false,
    ],
  ])("is %s: %s", (_case, deviceId, attempts, minutes, expected) => {
    expect(
      isEetFirstSending({
        attempts,
        recordingDeviceId: tablet,
        deviceId,
        startsAt,
        now: minutesAfterStart(minutes),
      })
    ).toBe(expected)
  })

  test.each([
    [5, false],
    [6, true],
  ])(
    "errs toward first after a takeover by a clock %i minutes ahead: %s",
    (minutesAhead, expected) => {
      const takeover = minutesAfterStart(10)
      const recordingClockAfterTakeover = new Date(
        takeover.getTime() - minutesAhead * 60 * 1000 + 1
      )

      expect(
        getEetRecordingDeviceWaitEndsAt({
          attempts: noAttempt,
          recordingDeviceId: tablet,
          deviceId: phone,
          startsAt,
          now: takeover,
        })
      ).toBeNull()
      expect(
        isEetFirstSending({
          attempts: noAttempt,
          recordingDeviceId: tablet,
          deviceId: tablet,
          startsAt,
          now: recordingClockAfterTakeover,
        })
      ).toBe(expected)
    }
  )
})

describe("hasLostEetAnswer", () => {
  test("sees an attempt whose answer was never recorded", () => {
    const later = TimestampMs(startsAt + 60_000)
    expect(hasLostEetAnswer(noAttempt)).toBe(false)
    expect(
      hasLostEetAnswer({ attemptStartedAt: startsAt, lastAttemptAt: startsAt })
    ).toBe(false)
    expect(
      hasLostEetAnswer({ attemptStartedAt: startsAt, lastAttemptAt: null })
    ).toBe(true)
    expect(
      hasLostEetAnswer({ attemptStartedAt: later, lastAttemptAt: startsAt })
    ).toBe(true)
  })
})

describe("getEetRecordingDeviceWaitEndsAt", () => {
  test("keeps another device waiting for 10 minutes unless an attempt exists", () => {
    const endsAt = startsAt + 10 * 60 * 1000
    const wait = (deviceId: DeviceId, minutes: number, attempts = noAttempt) =>
      getEetRecordingDeviceWaitEndsAt({
        attempts,
        recordingDeviceId: tablet,
        deviceId,
        startsAt,
        now: minutesAfterStart(minutes),
      })

    expect(wait(phone, 3)).toBe(endsAt)
    expect(wait(phone, 10)).toBeNull()
    expect(wait(tablet, 3)).toBeNull()
    expect(
      wait(phone, 3, { attemptStartedAt: startsAt, lastAttemptAt: startsAt })
    ).toBeNull()
  })
})

describe("getEetReversalStartsAt", () => {
  test("starts at the later of the refund and its sale's confirmation", () => {
    const refundedAt = TimestampMs(Date.parse("2027-01-10T08:00:00.000Z"))

    expect(
      getEetReversalStartsAt({
        refundedAt,
        saleConfirmedAt: "2027-01-09T16:45:40+01:00" as EetDateTime,
      })
    ).toBe(refundedAt)
    expect(
      getEetReversalStartsAt({
        refundedAt,
        saleConfirmedAt: "2027-01-10T10:00:00+01:00" as EetDateTime,
      })
    ).toBe(Date.parse("2027-01-10T09:00:00.000Z"))
  })
})

describe("isEetSandboxActive", () => {
  const enabledAt = 1_780_000_000_000 as Parameters<
    typeof isEetSandboxActive
  >[0]["enabledAt"]

  test("is on only while EET is enabled with the playground", () => {
    expect(isEetSandboxActive({ enabledAt, environment: "playground" })).toBe(
      true
    )
    expect(isEetSandboxActive({ enabledAt, environment: "production" })).toBe(
      false
    )
    expect(
      isEetSandboxActive({ enabledAt: null, environment: "playground" })
    ).toBe(false)
  })
})

describe("deriveEetCertificateExpiry", () => {
  const now = new Date("2026-06-05T12:00:00.000Z")

  test("warns when the certificate expires in 20 days", () => {
    expect(
      deriveEetCertificateExpiry({
        validTo: new Date("2026-06-25T12:00:00.000Z"),
        now,
      })
    ).toBe("expiresSoon")
  })

  test("reports an expired certificate", () => {
    expect(
      deriveEetCertificateExpiry({
        validTo: new Date("2026-06-05T11:59:59.000Z"),
        now,
      })
    ).toBe("expired")
  })

  test("says nothing about a certificate valid for 21 more days", () => {
    expect(
      deriveEetCertificateExpiry({
        validTo: new Date("2026-06-26T12:00:00.000Z"),
        now,
      })
    ).toBe("valid")
  })
})

describe("parseEetWarnings", () => {
  test("round-trips stored warnings", () => {
    const warnings = [{ code: 4, message: "dat_trzby is in the future" }]

    expect(parseEetWarnings(JSON.stringify(warnings))).toEqual(warnings)
  })

  test("reads a broken value as no warnings", () => {
    expect(parseEetWarnings("not json")).toEqual([])
    expect(parseEetWarnings('[{"code":"x"}]')).toEqual([])
  })
})

describe("getEetSaleStartsAt", () => {
  const settledAt = TimestampMs(1_000_000)
  const given = (fields: Partial<TaxDocumentInput>): TaxDocumentInput => ({
    deviceId: "device-1" as DeviceId,
    lineRates: [],
    givenAt: TimestampMs(1_600_000),
    ...fields,
  })

  test("starts at staff's answer when it came after the settlement", () => {
    expect(
      getEetSaleStartsAt({ settledAt, input: given({ issue: "yes" }) })
    ).toBe(1_600_000)
    expect(
      getEetSaleStartsAt({
        settledAt,
        input: given({ eet: "yes", eetGivenAt: TimestampMs(1_800_000) }),
      })
    ).toBe(1_800_000)
    expect(
      getEetSaleStartsAt({
        settledAt,
        input: given({
          issue: "yes",
          eet: "yes",
          eetGivenAt: TimestampMs(1_200_000),
        }),
      })
    ).toBe(1_600_000)
  })

  test("starts at the settlement without an answer or before it", () => {
    expect(getEetSaleStartsAt({ settledAt, input: null })).toBe(settledAt)
    expect(getEetSaleStartsAt({ settledAt, input: given({}) })).toBe(settledAt)
    // `givenAt` without an issue answer is the time of other input, such as
    // a buyer, and an EET answer given by itself does not use it.
    expect(
      getEetSaleStartsAt({ settledAt, input: given({ eet: "yes" }) })
    ).toBe(settledAt)
    expect(
      getEetSaleStartsAt({
        settledAt,
        input: given({ issue: "yes", givenAt: TimestampMs(500_000) }),
      })
    ).toBe(settledAt)
  })
})

describe("eetCoversPayment", () => {
  test("covers a payment whose first claim came while EET was on", () => {
    const enabledAt = TimestampMs(1_000)
    expect(
      eetCoversPayment({ enabledAt, firstClaimedAt: TimestampMs(1_000) })
    ).toBe(true)
    expect(
      eetCoversPayment({ enabledAt, firstClaimedAt: TimestampMs(999) })
    ).toBe(false)
    expect(eetCoversPayment({ enabledAt, firstClaimedAt: null })).toBe(false)
    expect(
      eetCoversPayment({ enabledAt: null, firstClaimedAt: TimestampMs(2_000) })
    ).toBe(false)
  })
})

describe("eetPolicyWarnings", () => {
  test("warns that EET reports nothing while documents are off", () => {
    expect(
      eetPolicyWarnings({
        eetEnabled: true,
        documentsOn: false,
        documentPolicies: {},
        eetPolicies: {},
      })
    ).toEqual([{ type: "documentsOff" }])
    expect(
      eetPolicyWarnings({
        eetEnabled: false,
        documentsOn: false,
        documentPolicies: {},
        eetPolicies: {},
      })
    ).toEqual([])
  })

  test("warns of a group without documents whose EET policy would report it", () => {
    expect(
      eetPolicyWarnings({
        eetEnabled: true,
        documentsOn: true,
        documentPolicies: {
          cash: "never",
          card: "never",
          transfer: "ask",
          bitcoin: "always",
        },
        eetPolicies: { cash: "always", card: "never" },
      })
    ).toEqual([{ type: "documentNever", group: "cash" }])
  })

  test("raises nothing for documents asked with EET on", () => {
    expect(
      eetPolicyWarnings({
        eetEnabled: true,
        documentsOn: true,
        documentPolicies: { cash: "ask", card: "ask" },
        eetPolicies: { cash: "always", card: "ask" },
      })
    ).toEqual([])
  })
})

describe("deriveEetSetupStep", () => {
  const now = new Date("2027-01-05T10:00:00Z")
  const unit = EetEstablishmentIdSchema.decode("1052")
  const valid = {
    validTo: TimestampMs(new Date("2027-12-02T00:00:00Z").getTime()),
    isTestCertificate: false,
  }

  test("starts at the beginning until the establishment number is saved", () => {
    expect(
      deriveEetSetupStep({ establishmentId: null, certificate: null, now })
    ).toBe("start")
    expect(
      deriveEetSetupStep({ establishmentId: null, certificate: valid, now })
    ).toBe("start")
  })

  test("resumes at the certificate once the establishment number is saved", () => {
    expect(
      deriveEetSetupStep({ establishmentId: unit, certificate: null, now })
    ).toBe("certificate")
  })

  test("asks for the merchant's own certificate over a test one or an expired one", () => {
    expect(
      deriveEetSetupStep({
        establishmentId: unit,
        certificate: { ...valid, isTestCertificate: true },
        now,
      })
    ).toBe("certificate")
    expect(
      deriveEetSetupStep({
        establishmentId: unit,
        certificate: {
          ...valid,
          validTo: TimestampMs(new Date("2027-01-01T00:00:00Z").getTime()),
        },
        now,
      })
    ).toBe("certificate")
  })

  test("resumes at the check once both are stored", () => {
    expect(
      deriveEetSetupStep({ establishmentId: unit, certificate: valid, now })
    ).toBe("enable")
  })
})

describe("looksLikeDisEstablishmentId", () => {
  test.each([
    ["12", true],
    ["1052", true],
    ["99994", true],
    ["1", false],
    ["105", false],
    ["20", false],
    ["129", false],
  ])("judges %s as %s", (value, expected) => {
    expect(
      looksLikeDisEstablishmentId(EetEstablishmentIdSchema.decode(value))
    ).toBe(expected)
  })
})

describe("suggestEetCertificateLabel", () => {
  test("names the app and the business", () => {
    expect(
      suggestEetCertificateLabel({
        appName: "Finito",
        businessName: " Kavárna Na Rohu ",
      })
    ).toBe("Finito – Kavárna Na Rohu")
  })

  test("names the app alone without a business name", () => {
    expect(
      suggestEetCertificateLabel({ appName: "Finito", businessName: null })
    ).toBe("Finito")
  })

  test("keeps to the portal's 64 characters", () => {
    const label = suggestEetCertificateLabel({
      appName: "Finito",
      businessName: "Ž".repeat(80),
    })
    expect(Array.from(label)).toHaveLength(64)
  })
})

describe("extractEetMessageUuid", () => {
  test("reads uuid_zpravy from a request's header", () => {
    expect(
      extractEetMessageUuid(
        '<eet:Hlavicka dat_odesl="2026-12-01T09:00:00+01:00" uuid_zpravy="a5f1e3b0-0000-4000-8000-000000000001" prvni_zaslani="true"/>'
      )
    ).toBe("a5f1e3b0-0000-4000-8000-000000000001")
  })

  test("gives null for a message without one", () => {
    expect(extractEetMessageUuid("<soap:Fault/>")).toBeNull()
  })
})

describe("isEetLogSyncEnabled", () => {
  test.each([
    { name: "settings never written", settings: undefined, expected: false },
    {
      name: "a switch never set",
      settings: { logSyncEnabled: null },
      expected: false,
    },
    {
      name: "a switch off",
      settings: { logSyncEnabled: sqliteFalse },
      expected: false,
    },
    {
      name: "a switch on",
      settings: { logSyncEnabled: sqliteTrue },
      expected: true,
    },
  ] as const)("reads $name as $expected", ({ settings, expected }) => {
    expect(isEetLogSyncEnabled(settings)).toBe(expected)
  })
})

describe("deriveEetAttemptState", () => {
  test.each([
    {
      name: "a sale EET accepted",
      row: { outcome: "accepted", unanswered: sqliteFalse, hasRequest: true },
      expected: "accepted",
    },
    {
      name: "a test message EET answered",
      row: { outcome: "verified", unanswered: sqliteFalse, hasRequest: true },
      expected: "verified",
    },
    {
      name: "a request whose answer was never read",
      row: { outcome: "retry", unanswered: sqliteTrue, hasRequest: true },
      expected: "unanswered",
    },
    {
      name: "a response whose signature failed",
      row: { outcome: "rejected", unanswered: sqliteTrue, hasRequest: true },
      expected: "unanswered",
    },
    {
      name: "an answer asking to send again",
      row: { outcome: "retry", unanswered: sqliteFalse, hasRequest: true },
      expected: "retry",
    },
    {
      name: "an answer refusing the sale",
      row: { outcome: "rejected", unanswered: sqliteFalse, hasRequest: true },
      expected: "rejected",
    },
    {
      name: "a failure before anything was sent",
      row: { outcome: "retry", unanswered: sqliteFalse, hasRequest: false },
      expected: "unsent",
    },
    {
      name: "a request the app never heard back on",
      row: { outcome: null, unanswered: null, hasRequest: true },
      expected: "unfinished",
    },
  ] as const)("reads $name as $expected", ({ row, expected }) => {
    expect(deriveEetAttemptState(row)).toBe(expected)
  })
})

describe("deriveEetReversalAmount", () => {
  /** A 250.00 payment settled twice: reported once, the second unreported. */
  const settledTwice = {
    isTip: false,
    reportedAmount: 25_000,
    reversedAmount: 0,
    goodsReceivedAmount: 50_000,
    goodsReportedAmount: 25_000,
    goodsReversedAmount: 0,
  }

  test("reverses nothing for a refund of the money no sale reported", () => {
    expect(
      deriveEetReversalAmount({
        ...settledTwice,
        reversibleAmount: 25_000,
        goodsRefundedAmount: 25_000,
      })
    ).toBe(0)
  })

  test("reverses what a refund returns beyond the unreported money", () => {
    expect(
      deriveEetReversalAmount({
        ...settledTwice,
        reversibleAmount: 50_000,
        goodsRefundedAmount: 50_000,
      })
    ).toBe(25_000)
  })

  test("reverses a second refund once the first used up the unreported money", () => {
    expect(
      deriveEetReversalAmount({
        ...settledTwice,
        reversibleAmount: 10_000,
        goodsRefundedAmount: 35_000,
      })
    ).toBe(10_000)
  })

  test("leaves to a later refund what an earlier one's reversal took", () => {
    expect(
      deriveEetReversalAmount({
        ...settledTwice,
        reversedAmount: 10_000,
        goodsReversedAmount: 10_000,
        reversibleAmount: 25_000,
        goodsRefundedAmount: 50_000,
      })
    ).toBe(15_000)
  })

  test("reverses a refund of a payment reported in full as before", () => {
    expect(
      deriveEetReversalAmount({
        ...settledTwice,
        goodsReceivedAmount: 25_000,
        reversibleAmount: 5_000,
        goodsRefundedAmount: 5_000,
      })
    ).toBe(5_000)
  })

  test("leaves a tip refund to the reported tip alone", () => {
    expect(
      deriveEetReversalAmount({
        ...settledTwice,
        isTip: true,
        reversibleAmount: 2_000,
        goodsRefundedAmount: 0,
      })
    ).toBe(2_000)
  })
})

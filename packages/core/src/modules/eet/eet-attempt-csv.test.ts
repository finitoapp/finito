import { describe, expect, test } from "vitest"

import { NumberingCodeIndex } from "../shared/numbering.ts"
import { DateStringSchema, TimestampMs } from "../shared/schema.ts"
import {
  type EetAttemptCsvRow,
  eetAttemptsCsvFileName,
  formatEetAttemptsCsv,
} from "./eet-attempt-csv.ts"

const reversal: EetAttemptCsvRow = {
  kind: "reversal",
  outcome: "rejected",
  unanswered: 0,
  startedAt: Date.UTC(2026, 11, 1, 8, 0, 0),
  finishedAt: Date.UTC(2026, 11, 1, 8, 0, 1, 250),
  paymentSerialNumber: 42,
  paymentCodeIndex: NumberingCodeIndex(2),
  paymentNumberDate: DateStringSchema.decode("2026-12-01"),
  paymentId: "payment-1",
  refundId: "refund-1",
  deviceId: "device-1",
  deviceName: "Bar; terasa",
  environment: "production",
  firstSubmission: 1,
  totalAmount: "-250.00",
  currency: "CZK",
  saleAt: "2026-12-01T09:00:00+01:00",
  eic: "CZ1234567890",
  establishmentId: "24",
  cashRegisterId: "device-1",
  sequenceNumber: "refund-1",
  messageUuid: "a5f1e3b0-0000-4000-8000-000000000001",
  pok: null,
  receivedAt: null,
  isTest: null,
  errorType: "EetErrorCode",
  errorCode: 6,
  errorMessage: 'Chybný "id_provoz"\nřádek 2',
  warningsJson: null,
  requestXml: '<a b="c"/>',
  responseXml: null,
}

const unfinished: EetAttemptCsvRow = {
  ...reversal,
  kind: "sale",
  outcome: null,
  unanswered: null,
  finishedAt: null,
  deviceName: null,
  paymentCodeIndex: null,
  paymentNumberDate: null,
  refundId: null,
  errorType: null,
  errorCode: null,
  errorMessage: null,
}

describe("formatEetAttemptsCsv", () => {
  test("writes Czech Excel's CSV: a byte order mark, semicolons, CRLF and quoted fields", () => {
    const csv = formatEetAttemptsCsv([reversal, unfinished], {
      withXml: false,
    })

    expect(csv.startsWith("﻿")).toBe(true)
    expect(csv.slice(1).split("\r\n")).toEqual([
      "sent_at;finished_at;duration_ms;kind;outcome;unanswered;payment_number;payment_id;refund_id;device;environment;prvni_zaslani;celk_trzba;currency;dat_trzby;eic_popl;id_jednotky;id_pokl;porad_cis;uuid_zpravy;pok;dat_prij;test;error_type;error_code;error_message;warnings",
      '2026-12-01T08:00:00.000Z;2026-12-01T08:00:01.250Z;1250;reversal;rejected;false;261201-B-42;payment-1;refund-1;"Bar; terasa";production;true;-250.00;CZK;2026-12-01T09:00:00+01:00;CZ1234567890;24;device-1;refund-1;a5f1e3b0-0000-4000-8000-000000000001;;;;EetErrorCode;6;"Chybný ""id_provoz""\nřádek 2";',
      "2026-12-01T08:00:00.000Z;;;sale;;;42;payment-1;;device-1;production;true;-250.00;CZK;2026-12-01T09:00:00+01:00;CZ1234567890;24;device-1;refund-1;a5f1e3b0-0000-4000-8000-000000000001;;;;;;;",
      "",
    ])
  })

  test("adds the request and the response only with the XML", () => {
    const [header, row] = formatEetAttemptsCsv([reversal], { withXml: true })
      .slice(1)
      .split("\r\n")

    expect(header?.endsWith(";warnings;request_xml;response_xml")).toBe(true)
    expect(row?.endsWith(';"<a b=""c""/>";')).toBe(true)
  })
})

describe("eetAttemptsCsvFileName", () => {
  test("names the first and the last day of the period", () => {
    expect(
      eetAttemptsCsvFileName({
        from: TimestampMs(new Date(2026, 11, 1).getTime()),
        to: TimestampMs(new Date(2027, 0, 1).getTime()),
      })
    ).toBe("eet-2026-12-01_2026-12-31.csv")
  })
})

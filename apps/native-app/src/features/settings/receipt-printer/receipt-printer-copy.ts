import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { ReceiptPrinterCharset } from "@payky/core/integrations/escpos/escpos-charsets"
import type {
  BrowserPrinterWay,
  ReceiptPrinterFailure,
} from "../../../platform/receipt-printer.ts"

export const receiptPrinterFailureKeys = {
  unsupported: "settings.receiptPrinter.failure.unsupported",
  bluetoothOff: "settings.receiptPrinter.failure.bluetoothOff",
  permissionDenied: "settings.receiptPrinter.failure.permissionDenied",
  notPaired: "settings.receiptPrinter.failure.notPaired",
  noAnswer: "settings.receiptPrinter.failure.noAnswer",
  writeFailed: "settings.receiptPrinter.failure.writeFailed",
  noAnswerOrBluetoothOff:
    "settings.receiptPrinter.failure.noAnswerOrBluetoothOff",
  accessWithdrawn: "settings.receiptPrinter.failure.accessWithdrawn",
  outOfPaper: "settings.receiptPrinter.failure.outOfPaper",
  overheated: "settings.receiptPrinter.failure.overheated",
  busy: "settings.receiptPrinter.failure.busy",
} satisfies Record<ReceiptPrinterFailure, TranslationKey>

export const receiptPrinterCharsetTitleKeys = {
  "windows-1250": "settings.receiptPrinter.charset.windows1250.title",
  cp852: "settings.receiptPrinter.charset.cp852.title",
  plain: "settings.receiptPrinter.charset.plain.title",
} satisfies Record<ReceiptPrinterCharset, TranslationKey>

export const receiptPrinterCharsetDescriptionKeys = {
  "windows-1250": "settings.receiptPrinter.charset.windows1250.description",
  cp852: "settings.receiptPrinter.charset.cp852.description",
  plain: "settings.receiptPrinter.charset.plain.description",
} satisfies Record<ReceiptPrinterCharset, TranslationKey>

export const browserPrinterWayKeys = {
  serialPort: "settings.receiptPrinter.way.serialPort",
  bluetoothLe: "settings.receiptPrinter.way.bluetoothLe",
} satisfies Record<BrowserPrinterWay, TranslationKey>

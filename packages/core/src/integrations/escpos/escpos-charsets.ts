export const receiptPrinterCharsets = [
  "windows-1250",
  "cp852",
  "plain",
] as const

export type ReceiptPrinterCharset = (typeof receiptPrinterCharsets)[number]

export const defaultReceiptPrinterCharset: ReceiptPrinterCharset =
  "windows-1250"

const NONE = String.fromCharCode(0xfffd)

const windows1250From0x80 = [
  `€${NONE}‚${NONE}„…†‡${NONE}‰Š‹ŚŤŽŹ`,
  `${NONE}‘’“”•–—${NONE}™š›śťžź`,
  `${NONE}ˇ˘Ł¤Ą¦§¨©Ş«¬${NONE}®Ż`,
  `°±˛ł´µ¶·¸ąş»Ľ˝ľż`,
  `ŔÁÂĂÄĹĆÇČÉĘËĚÍÎĎ`,
  `ĐŃŇÓÔŐÖ×ŘŮÚŰÜÝŢß`,
  `ŕáâăäĺćçčéęëěíîď`,
  `đńňóôőö÷řůúűüýţ˙`,
].join("")

const cp852From0x80 = [
  `ÇüéâäůćçłëŐőîŹÄĆ`,
  `ÉĹĺôöĽľŚśÖÜŤťŁ×č`,
  `áíóúĄąŽžĘę¬źČş«»`,
  `░▒▓│┤ÁÂĚŞ╣║╗╝Żż┐`,
  `└┴┬├─┼Ăă╚╔╩╦╠═╬¤`,
  `đĐĎËďŇÍÎě┘┌█▄ŢŮ▀`,
  `ÓßÔŃńňŠšŔÚŕŰýÝţ´`,
  `${NONE}˝˛ˇ˘§÷¸°¨˙űŘř■${NONE}`,
].join("")

const asciiPrintable = Array.from({ length: 0x7f - 0x20 }, (_, index) =>
  String.fromCharCode(0x20 + index)
).join("")

const byteTable = (from0x80: string): ReadonlyMap<string, number> =>
  new Map([
    ...Array.from(
      asciiPrintable,
      (char, index) => [char, 0x20 + index] as const
    ),
    ...Array.from(
      from0x80,
      (char, index) => [char, 0x80 + index] as const
    ).filter(([char]) => char !== NONE),
  ])

const byteTables = {
  "windows-1250": byteTable(windows1250From0x80),
  cp852: byteTable(cp852From0x80),
  plain: byteTable(""),
} satisfies Record<ReceiptPrinterCharset, ReadonlyMap<string, number>>

const withoutDiacritics = (char: string): string =>
  char.normalize("NFD").replace(/\p{M}/gu, "")

const printableAs = (
  char: string,
  table: ReadonlyMap<string, number>
): string => {
  if (table.has(char)) return char
  const base = withoutDiacritics(char)
  if (base !== char && Array.from(base).every((letter) => table.has(letter)))
    return base
  if (char === "€") return "EUR"
  return "?"
}

export const normalizedPrintText = (text: string): string =>
  text
    .normalize("NFC")
    .replace(/[\p{M}\p{Cf}]/gu, "")
    .replace(/\s/gu, " ")

export const toPrinterText = (
  text: string,
  charset: ReceiptPrinterCharset
): string =>
  Array.from(normalizedPrintText(text), (char) =>
    printableAs(char, byteTables[charset])
  ).join("")

export const toPrinterBytes = (
  printerText: string,
  charset: ReceiptPrinterCharset
): ReadonlyArray<number> =>
  Array.from(
    printerText,
    (char) => byteTables[charset].get(char) ?? "?".charCodeAt(0)
  )

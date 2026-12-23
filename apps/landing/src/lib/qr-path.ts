import { encode } from "uqr"

/** `value` as a QR code with its quiet zone: an SVG path of its dark modules. */
export function qrPath(value: string): {
  readonly size: number
  readonly path: string
} {
  const { data, size } = encode(value, { ecc: "M", border: 4 })
  let path = ""
  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`
    })
  })
  return { size, path }
}

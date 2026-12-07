/**
 * XML laid out for reading: each tag on its own line, indented two spaces a
 * level, and an element holding only text kept on one line. It only moves
 * the whitespace between tags, dropping what was there, so it is for showing
 * a message, never for copying or sending one: the exact text is the
 * original. Tags are split at the first `>`, which an attribute value
 * holding one would cut short; EET's messages hold none.
 */
export const formatXmlForReading = (xml: string): string => {
  const tokens = xml.split(/(<[^>]*>)/u).filter((token) => token.trim() !== "")
  const lines: string[] = []
  let depth = 0
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index] ?? ""
    const indent = "  ".repeat(depth)
    if (token.startsWith("</")) {
      depth = Math.max(0, depth - 1)
      lines.push(`${"  ".repeat(depth)}${token}`)
      continue
    }
    if (!token.startsWith("<")) {
      lines.push(`${indent}${token.trim()}`)
      continue
    }
    const opens = !/^<[?!]|\/>$/u.test(token)
    const text = tokens[index + 1]
    const close = tokens[index + 2]
    if (
      opens &&
      text !== undefined &&
      !text.startsWith("<") &&
      close?.startsWith("</") === true
    ) {
      lines.push(`${indent}${token}${text.trim()}${close}`)
      index += 2
      continue
    }
    lines.push(`${indent}${token}`)
    if (opens) depth++
  }
  return lines.join("\n")
}

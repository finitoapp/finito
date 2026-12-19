import type { StandardSchemaV1 } from "@standard-schema/spec"
import { z } from "zod"

type InferStandardInput<TSchema extends StandardSchemaV1> =
  StandardSchemaV1.InferInput<TSchema>

type InferStandardOutput<TSchema extends StandardSchemaV1> =
  StandardSchemaV1.InferOutput<TSchema>

const pathToZodPath = (
  path: ReadonlyArray<PropertyKey | StandardSchemaV1.PathSegment> | undefined
): PropertyKey[] =>
  (path ?? []).map((segment) =>
    typeof segment === "object" ? segment.key : segment
  )

export const standardSchemaToZod = <TSchema extends StandardSchemaV1>(
  schema: TSchema
): z.ZodType<InferStandardOutput<TSchema>, InferStandardInput<TSchema>> => {
  return z
    .custom<InferStandardInput<TSchema>>()
    .transform((value, ctx): InferStandardOutput<TSchema> => {
      const result = schema["~standard"].validate(value)
      if (result instanceof Promise)
        throw new Error(
          `Only synchronous validation is supported for standard schemas.`
        )

      if (result.issues) {
        for (const issue of result.issues) {
          ctx.issues.push({
            code: "custom",
            message: issue.message,
            path: pathToZodPath(issue.path),
            input: value,
          })
        }

        return z.NEVER
      }

      return result.value
    }) as z.ZodType<InferStandardOutput<TSchema>, InferStandardInput<TSchema>>
}

/**
 * A JSON string decoded into `schema`'s output, and back. Use it instead of
 * `JSON.parse`: `z.safeDecode` reports malformed JSON as an ordinary issue,
 * so callers need no `try`/`catch`, and `z.encode` validates before writing.
 *
 * `schema` must be encodable: a `.transform()` or `preprocess` in it (also
 * `standardSchemaToZod`) makes `z.encode` throw — `z.safeEncode` too.
 */
export const jsonCodec = <TSchema extends z.core.$ZodType>(schema: TSchema) =>
  z.codec(z.string(), schema, {
    decode: (text, ctx) => {
      try {
        return JSON.parse(text)
      } catch (error) {
        ctx.issues.push({
          code: "invalid_format",
          format: "json",
          input: text,
          message: error instanceof Error ? error.message : "Invalid JSON",
        })
        return z.NEVER
      }
    },
    encode: (value) => JSON.stringify(value),
  })

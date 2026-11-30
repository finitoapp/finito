import { describe, expect, test } from "vitest"
import { appOwnerIdPlaceholder } from "../../evolu/device-account.ts"
import { TimeOfDaySchema, WssUrlSchema } from "./schema.ts"

describe("WssUrlSchema", () => {
  test("accepts a plain wss URL, including the owner placeholder", () => {
    expect(WssUrlSchema.safeParse("wss://relay.example.com").success).toBe(true)
    expect(
      WssUrlSchema.safeParse(`wss://relay.example.com/${appOwnerIdPlaceholder}`)
        .success
    ).toBe(true)
  })

  test("rejects other protocols and credentials", () => {
    expect(WssUrlSchema.safeParse("ws://relay.example.com").success).toBe(false)
    expect(
      WssUrlSchema.safeParse("wss://user:pass@relay.example.com").success
    ).toBe(false)
    expect(WssUrlSchema.safeParse("wss://user@relay.example.com").success).toBe(
      false
    )
  })
})

describe("TimeOfDaySchema", () => {
  test.each(["00:00", "09:00", "12:30", "23:59"])("accepts %s", (value) => {
    expect(TimeOfDaySchema.safeParse(value).success).toBe(true)
  })

  test.each(["9:00", "24:00", "25:00", "12:60", "12:5", "12.30", ""])(
    "refuses %s",
    (value) => {
      expect(TimeOfDaySchema.safeParse(value).success).toBe(false)
    }
  )
})

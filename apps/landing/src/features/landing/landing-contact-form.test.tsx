// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { landingResources } from "@/core/landing-copy.ts"
import { LandingContactForm } from "@/features/landing/landing-contact-form.tsx"

describe("LandingContactForm", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () =>
      root.render(
        <>
          <a href="#contact" data-contact-message="About cards">
            <span id="cards">Cards</span>
          </a>
          <a href="#contact" data-contact-message="About support" id="support">
            Support
          </a>
          <a href="#contact" id="plain">
            Contact
          </a>
          <LandingContactForm
            copy={landingResources.en}
            language="en"
            apiBaseUrl={null}
          />
        </>
      )
    )
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const message = () => container.querySelector("textarea")?.value
  const click = (id: string) =>
    act(async () => document.getElementById(id)?.click())
  const type = (text: string) =>
    act(async () => {
      const field = container.querySelector("textarea")
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value"
      )?.set?.call(field, text)
      field?.dispatchEvent(new Event("input", { bubbles: true }))
    })

  test("starts the message with what the link to it is about", async () => {
    await click("plain")
    expect(message()).toBe("")

    await click("cards")
    expect(message()).toBe("About cards")

    await click("support")
    expect(message()).toBe("About support")
  })

  test("keeps a message the visitor wrote", async () => {
    await click("cards")
    await type("About cards, for two shops")
    await click("support")

    expect(message()).toBe("About cards, for two shops")
  })
})

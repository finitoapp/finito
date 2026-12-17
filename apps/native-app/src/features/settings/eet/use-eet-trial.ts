import { fetchPlaygroundCertificates } from "@payky/core/integrations/eet/playground-certificates-client"
import {
  enableEet,
  saveEetEstablishmentId,
  selectEetEnvironment,
  storeEetCertificate,
} from "@payky/core/modules/eet/eet-actions"
import {
  type EetEstablishmentId,
  EetEstablishmentIdSchema,
} from "@payky/core/modules/eet/eet-types"
import { deriveEetCertificateExpiry } from "@payky/core/modules/eet/eet-utils"
import { useState } from "react"
import { apiUrl } from "../../../core/native-env.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { useEetSettings } from "../../shared/use-eet-settings.ts"

/**
 * The establishment number a trial runs under when none is stored yet. The
 * playground checks only its format, and this one looks like DIS+'s (at
 * least two digits, the last 1 to 4), so the trial answers without
 * warning 6.
 */
const TRIAL_ESTABLISHMENT_ID: EetEstablishmentId =
  EetEstablishmentIdSchema.decode("11")

/**
 * EET in the sandbox in one tap (eet/0004): the first of the tax
 * administration's official test certificates, an establishment number that
 * looks like one unless the merchant's own is stored already, the
 * playground, and reporting on. The EET page then shows the sandbox, from
 * which the merchant goes live. `start` resolves whether it all went
 * through; a failure has shown its toast.
 *
 * Never over the merchant's own certificate while it is valid: a trial
 * would replace it and send the sales to the sandbox (`available` false,
 * `start` refuses). Reporting already on is not switched on again, which
 * would move `enabledAt` past sales not yet reported.
 */
export function useEetTrial() {
  const runToast = useRunToast()
  const { settings, isTestCertificate, isEnabled } = useEetSettings()
  const establishmentId = settings?.establishmentId ?? null
  const validTo = settings?.validTo ?? null
  const [pending, setPending] = useState(false)
  const available =
    validTo === null ||
    isTestCertificate ||
    deriveEetCertificateExpiry({
      validTo: new Date(validTo),
      now: new Date(),
    }) === "expired"

  const start = async (): Promise<boolean> => {
    if (!available) return false
    setPending(true)
    const started = await runToast(async (run) => {
      const certificates = await run(
        fetchPlaygroundCertificates(
          apiUrl("/api/eet/playground-certificates"),
          eetNativeCrypto
        )
      )
      const certificate = certificates.ok ? certificates.value[0] : undefined
      if (certificate === undefined) {
        return "settings.eet.setup.intro.trialFailed"
      }
      await run.ok(
        storeEetCertificate({ certificate, isTestCertificate: true })
      )
      if (establishmentId === null) {
        await run.ok(saveEetEstablishmentId(TRIAL_ESTABLISHMENT_ID))
      }
      await run.orThrow(selectEetEnvironment("playground"))
      if (isEnabled) return undefined
      const enabled = await run(enableEet())
      return enabled.ok ? undefined : "settings.eet.enabled.incomplete"
    })
    setPending(false)
    return started
  }

  return { available, pending, start }
}

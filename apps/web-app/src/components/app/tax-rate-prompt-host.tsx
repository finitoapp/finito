import {
  answerTaxRatePromptAtom,
  dismissTaxRatePromptsAtom,
  taxRatePromptQueueAtom,
} from "@payky/app-shared/tax-rate-prompt"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { formatTaxRateLabel } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { useAtomValue, useSetAtom } from "jotai"
import { Suspense, useEffect, useState } from "react"
import { evoluCounterAtom } from "@/atoms/evolu-counter.ts"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx"
import { buttonVariants } from "@/components/ui/button.tsx"
import { useEvoluQuery } from "@/hooks/use-evolu-query.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { router } from "@/router.tsx"

export function TaxRatePromptHost() {
  const asked = useAtomValue(taxRatePromptQueueAtom)[0] ?? null
  const answer = useSetAtom(answerTaxRatePromptAtom)
  const dismissAll = useSetAtom(dismissTaxRatePromptsAtom)
  const accountVersion = useAtomValue(evoluCounterAtom)
  const [displayed, setDisplayed] = useState(asked)

  useEffect(() => {
    if (asked !== null) setDisplayed(asked)
  }, [asked])

  // biome-ignore lint/correctness/useExhaustiveDependencies: accountVersion is the trigger
  useEffect(() => dismissAll, [accountVersion, dismissAll])

  useEffect(
    () => router.subscribe("onBeforeNavigate", () => dismissAll()),
    [dismissAll]
  )

  const answerAsked = (taxRateId: TaxRateId | null) => {
    if (asked !== null) answer({ prompt: asked, taxRateId })
  }

  return (
    <AlertDialog
      open={asked !== null}
      onOpenChange={(open) => {
        if (!open) answerAsked(null)
      }}
      onOpenChangeComplete={(open) => {
        if (!open) setDisplayed(null)
      }}
    >
      <AlertDialogContent>
        {displayed !== null && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{displayed.title}</AlertDialogTitle>
              <AlertDialogDescription>
                {displayed.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Suspense fallback={null}>
              <TaxRateChoices onChoose={answerAsked} />
            </Suspense>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function TaxRateChoices({
  onChoose,
}: {
  readonly onChoose: (taxRateId: TaxRateId | null) => void
}) {
  const { t } = useTranslation()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)

  return (
    <div className="flex flex-col gap-2">
      {taxRates.length === 0 && (
        <AlertDialogDescription>
          {t("taxRatePrompt.noRates")}
        </AlertDialogDescription>
      )}
      {taxRates.map((taxRate) => (
        <AlertDialogAction
          key={taxRate.id}
          className={buttonVariants({ size: "lg" })}
          onClick={() => onChoose(taxRate.id)}
        >
          {formatTaxRateLabel(taxRate)}
        </AlertDialogAction>
      ))}
      <AlertDialogCancel
        className={buttonVariants({ size: "lg", variant: "outline" })}
        onClick={() => onChoose(null)}
      >
        {t("taxRatePrompt.cancel")}
      </AlertDialogCancel>
    </div>
  )
}

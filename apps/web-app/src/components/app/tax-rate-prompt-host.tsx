import {
  answerTaxRatePromptAtom,
  dismissTaxRatePromptsAtom,
  type TaxRatePrompt,
  taxRatePromptQueueAtom,
} from "@payky/app-shared/tax-rate-prompt"
import { offeredGeneralItems } from "@payky/core/modules/tax-document/tax-document-line-utils"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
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

  const answerAsked: TaxRatePrompt["resolve"] = (taxRateId, generalItem) => {
    if (asked !== null) answer({ prompt: asked, taxRateId, generalItem })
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
              <TaxRateChoices
                asksGeneralItem={displayed.asksGeneralItem}
                onChoose={answerAsked}
              />
            </Suspense>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function TaxRateChoices({
  asksGeneralItem,
  onChoose,
}: Pick<TaxRatePrompt, "asksGeneralItem"> & {
  readonly onChoose: TaxRatePrompt["resolve"]
}) {
  const { t } = useTranslation()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const choices = asksGeneralItem
    ? offeredGeneralItems(taxRates).map((item, index) => ({
        key: index,
        label: formatTaxRateLabel({
          name:
            item.key === undefined
              ? item.name
              : t(`taxRatePrompt.generalItem.${item.key}`),
          rate: item.rate,
        }),
        choose: () => onChoose(null, item),
      }))
    : taxRates.map((taxRate) => ({
        key: taxRate.id,
        label: formatTaxRateLabel(taxRate),
        choose: () => onChoose(taxRate.id),
      }))

  return (
    <div className="flex flex-col gap-2">
      {choices.length === 0 && (
        <AlertDialogDescription>
          {t("taxRatePrompt.noRates")}
        </AlertDialogDescription>
      )}
      {choices.map((choice) => (
        <AlertDialogAction
          key={choice.key}
          className={buttonVariants({ size: "lg" })}
          onClick={choice.choose}
        >
          {choice.label}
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

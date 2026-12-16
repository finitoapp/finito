import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentsAreOn } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { saveMethodPolicy } from "@payky/core/modules/method-policy/method-policy-actions"
import type { MethodPolicy } from "@payky/core/modules/method-policy/method-policy-types"
import { router } from "expo-router"
import Ban from "lucide-react-native/icons/ban"
import CircleQuestionMark from "lucide-react-native/icons/circle-question-mark"
import Info from "lucide-react-native/icons/info"
import Stamp from "lucide-react-native/icons/stamp"
import { useState } from "react"
import { Text } from "tamagui"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { useCurrentMethodPolicies } from "../../shared/method-policy-section.tsx"
import { methodPolicyView } from "../../shared/method-policy-view.ts"
import { SetupHeading } from "./eet-setup-parts.tsx"
import {
  footerButtonProps,
  type WizardNav,
  WizardScreen,
} from "./eet-setup-wizard.tsx"

/**
 * Step 5: which payments EET reports, for every payment-method group at
 * once (settings/0012); each group apart is set on the overview later.
 * While documents are off it suggests switching them on first, since EET
 * then reports nothing (eet/0021), but does not hold the merchant back.
 * Groups already set apart keep their policies unless one is picked here.
 */
export function EetSetupPolicyStep({
  nav,
  onNext,
}: {
  readonly nav: WizardNav
  readonly onNext: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const view = methodPolicyView(useCurrentMethodPolicies("eet"))
  const [choice, setChoice] = useState<MethodPolicy | null>(view.all)
  const [pending, setPending] = useState(false)

  const next = async () => {
    if (choice === null || choice === view.all) {
      onNext()
      return
    }
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(
        saveMethodPolicy({ subject: "eet", group: "all", policy: choice })
      )
    })
    setPending(false)
    if (saved) onNext()
  }

  return (
    <WizardScreen
      nav={nav}
      footer={
        <Button
          {...footerButtonProps}
          label={t("settings.eet.setup.done")}
          disabled={choice === null && view.allState !== "mixed"}
          pending={pending}
          onPress={() => void next()}
        />
      }
    >
      <SetupHeading
        title={t("settings.eet.setup.policy.title")}
        description={t("settings.eet.setup.policy.description")}
      />
      {documentsAreOn(legalEntity, settings) ? null : (
        <Alert variant="warning" icon={Info}>
          <AlertTitle>
            {t("settings.eet.setup.policy.documentsOff.title")}
          </AlertTitle>
          <AlertDescription>
            {t("settings.eet.setup.policy.documentsOff.description")}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.receipts.off.switchOn")}
              onPress={() => router.push("/settings/receipts")}
            />
          </AlertAction>
        </Alert>
      )}
      <OptionToggleGroup<MethodPolicy>
        value={choice}
        disabled={pending}
        options={[
          {
            value: "always",
            icon: Stamp,
            title: t("settings.methodPolicy.always"),
            description: t("settings.eet.setup.policy.always"),
          },
          {
            value: "ask",
            icon: CircleQuestionMark,
            title: t("settings.methodPolicy.ask"),
            description: t("settings.eet.setup.policy.ask"),
          },
          {
            value: "never",
            icon: Ban,
            title: t("settings.methodPolicy.never"),
            description: t("settings.eet.setup.policy.never"),
          },
        ]}
        onChange={setChoice}
      />
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {t(
          view.allState === "mixed"
            ? "settings.eet.setup.policy.keepsGroups"
            : "settings.eet.setup.policy.later"
        )}
      </Text>
    </WizardScreen>
  )
}

import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { saveMethodPolicy } from "@payky/core/modules/method-policy/method-policy-actions"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type {
  MethodGroup,
  MethodPolicy,
  MethodPolicySubject,
} from "@payky/core/modules/method-policy/method-policy-types"
import {
  type CurrentMethodPolicies,
  currentMethodPolicies,
} from "@payky/core/modules/method-policy/method-policy-utils"
import type { LucideIcon } from "lucide-react-native"
import Banknote from "lucide-react-native/icons/banknote"
import Bitcoin from "lucide-react-native/icons/bitcoin"
import CreditCard from "lucide-react-native/icons/credit-card"
import Landmark from "lucide-react-native/icons/landmark"
import type { ReactNode } from "react"
import { Text, XStack, YStack } from "tamagui"
import { QerkoIcon } from "../../components/qerko-icon.tsx"
import { Section } from "../../components/section.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { methodPolicyView } from "./method-policy-view.ts"

const groupIcons = {
  cash: Banknote,
  card: CreditCard,
  transfer: Landmark,
  bitcoin: Bitcoin,
  qerkoPayment: QerkoIcon,
} satisfies Record<MethodGroup, LucideIcon>

/** The payment-method list's own names for the groups. */
const groupLabelKeys = {
  cash: "settings.paymentAccounts.method.cashRegister",
  card: "settings.paymentAccounts.method.cardSwitchio",
  transfer: "settings.paymentAccounts.method.iban",
  bitcoin: "settings.paymentAccounts.method.bitcoin",
  qerkoPayment: "settings.paymentAccounts.method.qerkoPayment",
} satisfies Record<MethodGroup, TranslationKey>

const policyKeys = {
  always: "settings.methodPolicy.always",
  ask: "settings.methodPolicy.ask",
  never: "settings.methodPolicy.never",
} satisfies Record<MethodPolicy, TranslationKey>

const policies = ["always", "ask", "never"] as const

/** Each group's current document or EET policy (tax-document/0027). */
export function useCurrentMethodPolicies(
  subject: MethodPolicySubject
): CurrentMethodPolicies {
  return currentMethodPolicies(
    useEvoluQuery(methodPolicyChangesQuery(subject)).data
  )
}

/**
 * A policy chosen per payment-method group (settings/0012): one row for
 * every method, which reads "varies" while the groups differ, and behind
 * "Set per payment method" a row per group, an unset one reading "Ask (not
 * chosen yet)". A pick is saved at once. A group in `blocked` is disabled,
 * with the node under its row saying why.
 */
export function MethodPolicySection({
  title,
  footnote,
  subject,
  blocked = {},
}: {
  readonly title: string
  readonly footnote: ReadonlyArray<string>
  readonly subject: MethodPolicySubject
  readonly blocked?: Partial<Record<MethodGroup, ReactNode>>
}) {
  const { t } = useTranslation()
  const view = methodPolicyView(useCurrentMethodPolicies(subject))

  return (
    <Section title={title} footnote={footnote}>
      <Card>
        <CardContent>
          <YStack gap={16}>
            <PolicyRow
              label={t("settings.methodPolicy.allMethods")}
              note={
                view.allState === "mixed" ? (
                  <Note>{t("settings.methodPolicy.mixed")}</Note>
                ) : view.allState === "unset" ? (
                  <UnsetNote />
                ) : null
              }
              group="all"
              policy={view.all}
              subject={subject}
            />
            <Separator />
            <Collapsible defaultOpen={view.allState === "mixed"}>
              <CollapsibleTrigger>
                <XStack items="center" gap={8}>
                  <Text
                    flex={1}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    fontWeight={fontWeight.semibold}
                  >
                    {t("settings.methodPolicy.perMethod")}
                  </Text>
                  <CollapsibleChevron size={18} color="muted-foreground" />
                </XStack>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <YStack gap={16} pt={16}>
                  {view.groups.map(({ group, policy }) => (
                    <YStack key={group} gap={8}>
                      <PolicyRow
                        icon={groupIcons[group]}
                        label={t(groupLabelKeys[group])}
                        note={
                          policy === null && blocked[group] === undefined ? (
                            <UnsetNote />
                          ) : null
                        }
                        group={group}
                        policy={policy}
                        subject={subject}
                        disabled={blocked[group] !== undefined}
                      />
                      {blocked[group]}
                    </YStack>
                  ))}
                </YStack>
              </CollapsibleContent>
            </Collapsible>
          </YStack>
        </CardContent>
      </Card>
    </Section>
  )
}

function PolicyRow({
  icon,
  label,
  note,
  group,
  policy,
  subject,
  disabled = false,
}: {
  readonly icon?: LucideIcon
  readonly label: string
  readonly note: ReactNode
  readonly group: MethodGroup | "all"
  readonly policy: MethodPolicy | null
  readonly subject: MethodPolicySubject
  readonly disabled?: boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const choice = useInlineChoice<MethodPolicy | null>(policy, (next) =>
    runToast(async (run) => {
      if (next === null) return undefined
      await run.ok(saveMethodPolicy({ subject, group, policy: next }))
    })
  )

  return (
    <YStack gap={8}>
      <XStack items="center" gap={8}>
        {icon === undefined ? null : (
          <Icon icon={icon} size={16} color="muted-foreground" />
        )}
        <Text
          flex={1}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {label}
        </Text>
        {note}
      </XStack>
      <ToggleGroup<MethodPolicy>
        value={choice.value}
        variant="outline"
        spacing={0}
        columns={3}
        disabled={disabled || choice.saving}
        aria-label={label}
        onValueChange={(next) => {
          void choice.choose(next)
        }}
      >
        {policies.map((each) => (
          <ToggleGroupItem key={each} value={each}>
            {t(policyKeys[each])}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </YStack>
  )
}

function Note({ children }: { readonly children: string }) {
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      color="muted-foreground"
    >
      {children}
    </Text>
  )
}

function UnsetNote() {
  const { t } = useTranslation()
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      fontWeight={fontWeight.semibold}
      color="warning"
    >
      {t("settings.methodPolicy.unset")}
    </Text>
  )
}

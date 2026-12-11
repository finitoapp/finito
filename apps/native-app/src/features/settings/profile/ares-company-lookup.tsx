import { aresSearchFailureKeys } from "@payky/app-shared/business-identity-form"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { useAresLookup } from "@payky/app-shared/use-ares-lookup"
import { searchAresBusinesses } from "@payky/core/integrations/ares/ares-client"
import { useQuery } from "@tanstack/react-query"
import Search from "lucide-react-native/icons/search"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { type AresQuery, classifyAresQuery, queryOfHit } from "./ares-query.ts"

/**
 * Finito's one field for finding the business in ARES by its IČO or its
 * name (business-identity/0006), a card with the hits listed under it:
 * 8 digits enter the IČO through `submitRegistrationNumber` (the identity's
 * `useAresLookup`, which then reads the register), anything else searches
 * ARES by name on the press only, and a picked hit enters its IČO the same
 * way. Nothing leaves the device for an IČO failing its check or a name
 * shorter than 3 characters. `onFillByHand` adds a link to the form for a
 * business typed by hand.
 */
export function AresCompanyLookup({
  submitRegistrationNumber,
  onFillByHand,
}: {
  readonly submitRegistrationNumber: ReturnType<
    typeof useAresLookup
  >["submitRegistrationNumber"]
  readonly onFillByHand?: () => void
}) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  const [typed, setTyped] = useState("")
  const [refusal, setRefusal] = useState<TranslationKey | null>(null)
  const [searchedName, setSearchedName] = useState<string | null>(null)
  const [entering, setEntering] = useState(false)

  // Once per name: ARES restricts repeated identical queries. The answer is
  // the search's Result, so a refusal is data, never retried.
  const search = useQuery({
    queryKey: ["ares-search", searchedName],
    enabled: searchedName !== null,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
    queryFn: async () => {
      await using run = appRun()
      return await run(searchAresBusinesses(searchedName ?? ""))
    },
  })

  const submit = async (query: AresQuery) => {
    setRefusal(null)
    switch (query.type) {
      case "invalidRegistrationNumber":
        setRefusal("settings.documents.registrationNumberInvalid")
        return
      case "nameTooShort":
        setRefusal("settings.business.aresSearchNameTooShort")
        return
      case "name":
        // The same name again asks again only after a failure.
        if (query.name === searchedName && search.data?.ok !== true) {
          void search.refetch()
        }
        setSearchedName(query.name)
        return
      case "registrationNumber":
        setEntering(true)
        await runToast(() => submitRegistrationNumber(query.registrationNumber))
        setEntering(false)
        return
    }
  }

  const hits = search.data?.ok === true ? search.data.value : []
  const searchLine = search.isFetching
    ? t("settings.business.searching")
    : search.isError
      ? t("settings.documents.aresUnreachable")
      : search.data === undefined
        ? null
        : !search.data.ok
          ? t(aresSearchFailureKeys[search.data.error.type])
          : search.data.value.length === 0
            ? t("settings.business.aresSearchNone")
            : null

  return (
    <YStack gap={8}>
      <Card>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel>{t("settings.business.lookupLabel")}</FieldLabel>
              <Input
                value={typed}
                invalid={refusal !== null}
                disabled={entering}
                autoCorrect={false}
                returnKeyType="search"
                onChangeText={(text) => {
                  setTyped(text)
                  setRefusal(null)
                }}
                onSubmitEditing={() => void submit(classifyAresQuery(typed))}
              />
              <FieldDescription>
                {t("settings.business.lookupDescription")}
              </FieldDescription>
              <FieldError>
                {refusal === null ? undefined : t(refusal)}
              </FieldError>
            </Field>
            <XStack flexWrap="wrap" items="center" gap={8}>
              <Button
                label={t("settings.business.search")}
                iconStart={Search}
                pending={entering || search.isFetching}
                onPress={() => void submit(classifyAresQuery(typed))}
              />
              {onFillByHand === undefined ? null : (
                <Button
                  variant="link"
                  label={t("settings.business.fillByHand")}
                  onPress={onFillByHand}
                />
              )}
            </XStack>
            {searchLine === null ? null : (
              <FieldDescription>{searchLine}</FieldDescription>
            )}
            <FieldDescription>
              {t("settings.business.lookupPrivacy")}
            </FieldDescription>
          </FieldGroup>
        </CardContent>
      </Card>
      {hits.length === 0 ? null : (
        <VerticalNav
          items={hits.map((hit) => ({
            kind: "button",
            id: hit.registrationNumber,
            accessibilityLabel: hit.legalName,
            disabled: entering,
            onPress: () => void submit(queryOfHit(hit)),
            label: (
              <YStack gap={4}>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {hit.legalName}
                </Text>
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {[
                    t("settings.business.registrationNumberShort", {
                      registrationNumber: hit.registrationNumber,
                    }),
                    ...(hit.city === null ? [] : [hit.city]),
                  ].join(" · ")}
                </Text>
              </YStack>
            ),
          }))}
        />
      )}
    </YStack>
  )
}

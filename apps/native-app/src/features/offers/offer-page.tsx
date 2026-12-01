import type { InferRow, SharedOwner } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { requiredTextCodec } from "@payky/app-shared/inline-edit-codecs"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { businessSiteConnectionsQuery } from "@payky/core/modules/business-site/business-site-queries"
import {
  addOfferSection,
  deleteOffer,
  deleteOfferSection,
  duplicateOffer,
  moveOfferSection,
  type OfferNotFoundError,
  renameOfferSection,
  updateOffer,
} from "@payky/core/modules/offer/offer-actions"
import { offerDetailQuery } from "@payky/core/modules/offer/offer-queries"
import {
  OfferId,
  type OfferLineId,
  type OfferSectionId,
} from "@payky/core/modules/offer/offer-types"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { router, useLocalSearchParams } from "expo-router"
import { useAtomValue } from "jotai"
import ArrowDown from "lucide-react-native/icons/arrow-down"
import ArrowUp from "lucide-react-native/icons/arrow-up"
import Copy from "lucide-react-native/icons/copy"
import ExternalLink from "lucide-react-native/icons/external-link"
import Pencil from "lucide-react-native/icons/pencil"
import Plus from "lucide-react-native/icons/plus"
import Trash2 from "lucide-react-native/icons/trash-2"
import { Suspense, useState } from "react"
import { Linking } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { evoluAtom } from "../../atoms/evolu.ts"
import { offerOwnerAtom } from "../../atoms/offer.ts"
import { CopyLink } from "../../components/copy-link.tsx"
import { DateField, TimeField } from "../../components/date-time-field"
import { FadeHeader } from "../../components/fade-header.tsx"
import { InlineEditField } from "../../components/inline-edit-field.tsx"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../components/library-picture.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Screen } from "../../components/screen.tsx"
import { SwitchRow } from "../../components/switch-row.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { VerticalNavRow } from "../../components/vertical-nav.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { sitesShowingOffer } from "../shared/site-connection.ts"
import { CatalogItemPicker } from "./catalog-item-picker.tsx"
import { NameDialog, type NameRequest } from "./name-dialog.tsx"
import {
  type OfferDetailLine,
  OfferLineDialog,
  type OpenOfferLine,
} from "./offer-line-dialog.tsx"
import {
  fromValidityMs,
  parseValidity,
  type ValidityBound,
  type ValidityDraft,
  type ValidityDrafts,
  validityDefaultTimes,
} from "./offer-validity.ts"

type OfferDetail = InferRow<ReturnType<typeof offerDetailQuery>>
type OfferDetailSection = OfferDetail["sections"][number]

const duplicateOfferErrorKeys = {
  OfferNotFound: "offers.notFound",
} as const satisfies Record<OfferNotFoundError["type"], TranslationKey>

/**
 * One offer, Finito only, from the Offers tab and beside it on a wide
 * window (navigation/0002): its name and Published switch, its validity,
 * its sections with their lines, and Duplicate and Delete. Every change
 * saves itself under the offer owner; once published, the address of each
 * connected site whose form picks it, which the Published switch's
 * description says.
 */
export function OfferPage() {
  const { offerId } = useLocalSearchParams<{ offerId: string }>()
  const parsed = OfferId.safeParse(offerId)
  return parsed.success ? <OfferLoader id={parsed.data} /> : <OfferNotFound />
}

function OfferNotFound() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("offers.title")} />
      <NotFoundCard messageKey="offers.notFound" />
    </Screen>
  )
}

function OfferLoader({ id }: { readonly id: OfferId }) {
  const owner = useAtomValue(offerOwnerAtom)
  const detailQuery = offerDetailQuery(owner.id, id)
  // The offer, and the switches the address reads.
  usePreloadEvoluQueries([detailQuery, settingsQuery])
  const [offer] = useEvoluQuery(detailQuery).data
  return offer === undefined ? (
    <OfferNotFound />
  ) : (
    <OfferEditor owner={owner} offer={offer} />
  )
}

/** A line of the offer, by id, with where it stands in its section. */
const findLine = (
  sections: ReadonlyArray<OfferDetailSection>,
  id: OfferLineId
): OpenOfferLine | null => {
  for (const section of sections) {
    const index = section.lines.findIndex((line) => line.id === id)
    const line = section.lines[index]
    if (line !== undefined)
      return {
        line,
        first: index === 0,
        last: index === section.lines.length - 1,
      }
  }
  return null
}

function OfferEditor({
  owner,
  offer,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const websiteEnabled = useFeatureEnabled("websiteEnabled")
  const [nameRequest, setNameRequest] = useState<NameRequest | null>(null)
  const [openLineId, setOpenLineId] = useState<OfferLineId | null>(null)
  const [pickerSectionId, setPickerSectionId] = useState<OfferSectionId | null>(
    null
  )

  const published = useInlineChoice(offer.status === "published", (next) =>
    runToast(async (run) => {
      await run.ok(
        updateOffer({
          owner,
          id: offer.id,
          status: next ? "published" : "draft",
        })
      )
    })
  )

  const addSection = () =>
    setNameRequest({
      title: t("offers.section.add"),
      label: t("offers.section.name.label"),
      placeholder: t("offers.section.name.placeholder"),
      submitLabel: t("offers.create"),
      initial: "",
      onSubmit: (name) =>
        runToast(async (run) => {
          await run.ok(addOfferSection({ owner, offerId: offer.id, name }))
        }),
    })

  const renameSection = (section: OfferDetailSection) =>
    setNameRequest({
      title: t("offers.section.rename"),
      label: t("offers.section.name.label"),
      placeholder: t("offers.section.name.placeholder"),
      submitLabel: t("offers.save"),
      initial: section.name,
      onSubmit: (name) =>
        runToast(async (run) => {
          await run.ok(renameOfferSection({ owner, id: section.id, name }))
        }),
    })

  const duplicate = () =>
    void runToast(async (run) => {
      // The copy's name falls back to the offer's own when the suffix
      // would take it past 255 characters.
      const copyName = NonEmptyString255Schema.safeParse(
        t("offers.copyName", { name: offer.name })
      )
      const copy = await run(
        duplicateOffer({
          owner,
          id: offer.id,
          name: copyName.success ? copyName.data : offer.name,
        })
      )
      if (!copy.ok) return duplicateOfferErrorKeys[copy.error.type]
      router.replace(`/offers/${copy.value}`)
    })

  const remove = async () => {
    const deleted = await confirmedRun(
      {
        title: t("offers.delete.confirm.title", { name: offer.name }),
        description: t("offers.delete.confirm.description"),
        confirmLabel: t("offers.delete.confirm.confirm"),
        cancelLabel: t("offers.cancel"),
        variant: "destructive",
      },
      deleteOffer({ owner, id: offer.id })
    )
    if (deleted) router.back()
  }

  return (
    <Screen>
      <FadeHeader title={offer.name} />
      <Card>
        <CardContent>
          <FieldGroup>
            <InlineEditField
              label={t("offers.name.label")}
              placeholder={t("offers.name.placeholder")}
              defaultValue={offer.name}
              codec={requiredTextCodec}
              errorKey="offers.name.invalid"
              onSave={(name) =>
                runToast(async (run) => {
                  await run.ok(updateOffer({ owner, id: offer.id, name }))
                })
              }
            />
            <SwitchRow
              label={t("offers.published.label")}
              description={t("offers.published.description")}
              checked={published.value}
              disabled={published.saving}
              onCheckedChange={(next) => void published.choose(next)}
            />
            {published.value && websiteEnabled ? (
              <Suspense fallback={null}>
                <OfferAddresses offerId={offer.id} />
              </Suspense>
            ) : null}
          </FieldGroup>
        </CardContent>
      </Card>
      <OfferValidity key={offer.id} owner={owner} offer={offer} />
      {offer.sections.length === 0 ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
          text="center"
        >
          {t("offers.sections.empty")}
        </Text>
      ) : (
        offer.sections.map((section, index) => (
          <SectionCard
            key={section.id}
            owner={owner}
            section={section}
            first={index === 0}
            last={index === offer.sections.length - 1}
            onRename={() => renameSection(section)}
            onAddItems={() => setPickerSectionId(section.id)}
            onOpenLine={setOpenLineId}
          />
        ))
      )}
      <Button
        variant="secondary"
        iconStart={Plus}
        label={t("offers.section.add")}
        onPress={addSection}
      />
      <XStack gap={8}>
        <Button
          flex={1}
          variant="secondary"
          iconStart={Copy}
          label={t("offers.duplicate")}
          onPress={duplicate}
        />
        <Button
          flex={1}
          variant="destructive"
          iconStart={Trash2}
          label={t("offers.delete")}
          onPress={() => void remove()}
        />
      </XStack>
      <NameDialog request={nameRequest} onClose={() => setNameRequest(null)} />
      <OfferLineDialog
        owner={owner}
        open={openLineId === null ? null : findLine(offer.sections, openLineId)}
        onClose={() => setOpenLineId(null)}
      />
      <CatalogItemPicker
        owner={owner}
        sectionId={pickerSectionId}
        onClose={() => setPickerSectionId(null)}
      />
    </Screen>
  )
}

/**
 * Where guests read the offer: each connected site whose form picks it in
 * an offer field, by the site's address.
 */
function OfferAddresses({ offerId }: { readonly offerId: OfferId }) {
  const { t } = useTranslation()
  const ownerId = useAtomValue(evoluAtom).appOwner.id
  const { data: connections } = useEvoluQuery(
    businessSiteConnectionsQuery(ownerId)
  )
  const sites = sitesShowingOffer(connections, offerId)
  if (sites.length === 0) return null
  return (
    <Field>
      <FieldLabel>{t("offers.address.label")}</FieldLabel>
      {sites.map(({ id, url }) => (
        <XStack key={id} items="center" gap={4}>
          <Text
            flex={1}
            minW={0}
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
          >
            {url}
          </Text>
          <CopyLink
            value={url}
            aria-label={t("offers.address.copy")}
            copied={t("offers.address.copied")}
            failed={t("offers.address.copyFailed")}
            size="icon"
          />
          <Button
            size="icon"
            variant="ghost"
            aria-label={t("offers.address.open")}
            iconStart={ExternalLink}
            onPress={() => void Linking.openURL(url)}
          />
        </XStack>
      ))}
    </Field>
  )
}

const validityKeys = {
  from: {
    label: "offers.validity.from",
    date: "offers.validity.from.date",
    time: "offers.validity.from.time",
    clear: "offers.validity.from.clear",
  },
  to: {
    label: "offers.validity.to",
    date: "offers.validity.to.date",
    time: "offers.validity.to.time",
    clear: "offers.validity.to.clear",
  },
} as const satisfies Record<
  ValidityBound,
  Record<"label" | "date" | "time" | "clear", TranslationKey>
>

/**
 * When the offer shows on the website: a date and a time on the device's
 * clock for each end, either one open. A date alone counts its whole day
 * (`validityDefaultTimes`); a time alone waits for its date. A bound saves
 * once its date is picked, and at once when cleared, which clears its time
 * too; an end before the start is shown and not saved.
 */
function OfferValidity({
  owner,
  offer,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  // ponytail: read once per offer, so another device's change shows only
  // once the screen opens again; follow the stored bounds if that matters.
  const [drafts, setDrafts] = useState<ValidityDrafts>(() => ({
    from: fromValidityMs(offer.validFrom),
    to: fromValidityMs(offer.validTo),
  }))
  const { backwards } = parseValidity(drafts)

  const change = (bound: ValidityBound, draft: ValidityDraft) => {
    const next = { ...drafts, [bound]: draft }
    setDrafts(next)
    const { validFrom, validTo, backwards: nextBackwards } = parseValidity(next)
    if (nextBackwards) return
    if (validFrom === offer.validFrom && validTo === offer.validTo) return
    void runToast(async (run) => {
      await run.ok(
        updateOffer({
          owner,
          id: offer.id,
          validFrom: validFrom === offer.validFrom ? undefined : validFrom,
          validTo: validTo === offer.validTo ? undefined : validTo,
        })
      )
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("offers.validity.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {(["from", "to"] as const).map((bound) => (
            <ValidityField
              key={bound}
              bound={bound}
              value={drafts[bound]}
              backwards={bound === "to" && backwards}
              onChange={(draft) => change(bound, draft)}
            />
          ))}
          <FieldDescription>
            {t("offers.validity.description")}
          </FieldDescription>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

/** One bound: its date and its time side by side, with what is wrong under them. */
function ValidityField({
  bound,
  value,
  backwards,
  onChange,
}: {
  readonly bound: ValidityBound
  readonly value: ValidityDraft
  readonly backwards: boolean
  readonly onChange: (draft: ValidityDraft) => void
}) {
  const { t } = useTranslation()
  const keys = validityKeys[bound]
  const dateMissing = value.date === null && value.time !== null
  return (
    <Field>
      <FieldLabel>{t(keys.label)}</FieldLabel>
      <XStack gap={8}>
        <YStack flex={1} minW={0}>
          <DateField
            value={value.date}
            label={t(keys.date)}
            clearLabel={t(keys.clear)}
            invalid={backwards || dateMissing}
            onChange={(date) =>
              onChange(
                date === null
                  ? { date: null, time: null }
                  : { date, time: value.time ?? validityDefaultTimes[bound] }
              )
            }
          />
        </YStack>
        <YStack flex={1} minW={0}>
          <TimeField
            value={value.time}
            label={t(keys.time)}
            invalid={backwards}
            onChange={(time) => onChange({ ...value, time })}
          />
        </YStack>
      </XStack>
      <FieldError>
        {backwards
          ? t("offers.validity.backwards")
          : dateMissing
            ? t("offers.validity.dateMissing")
            : undefined}
      </FieldError>
    </Field>
  )
}

const availabilityBadges = {
  soldOut: { labelKey: "offers.line.soldOut", variant: "destructive" },
  hidden: { labelKey: "offers.line.hidden", variant: "outline" },
} as const satisfies Record<
  NonNullable<OfferDetailLine["availability"]>,
  {
    readonly labelKey: TranslationKey
    readonly variant: "destructive" | "outline"
  }
>

/**
 * A section: its name with up, down, rename and delete, its lines, each
 * led by its library picture (offer/0005) and opening the line's dialog,
 * and "Add items", which opens the catalog picker on it.
 */
function SectionCard({
  owner,
  section,
  first,
  last,
  onRename,
  onAddItems,
  onOpenLine,
}: {
  readonly owner: SharedOwner
  readonly section: OfferDetailSection
  readonly first: boolean
  readonly last: boolean
  readonly onRename: () => void
  readonly onAddItems: () => void
  readonly onOpenLine: (id: OfferLineId) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  // One read of the library for every line's picture, as the catalog list.
  const productLibrary = useProductLibrary()
  const pictureUrl = libraryPictureUrlReader(productLibrary)

  const move = (direction: "up" | "down") =>
    void runToast(async (run) => {
      await run.ok(moveOfferSection({ owner, id: section.id, direction }))
    })

  const remove = () =>
    void confirmedRun(
      {
        title: t("offers.section.delete.confirm.title", {
          name: section.name,
        }),
        description: t("offers.section.delete.confirm.description"),
        confirmLabel: t("offers.delete.confirm.confirm"),
        cancelLabel: t("offers.cancel"),
        variant: "destructive",
      },
      deleteOfferSection({ owner, id: section.id })
    )

  return (
    <Card>
      <CardHeader>
        <XStack items="center" gap={4}>
          <CardTitle flex={1} minW={0}>
            {section.name}
          </CardTitle>
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={ArrowUp}
            aria-label={t("offers.moveUp")}
            disabled={first}
            onPress={() => move("up")}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={ArrowDown}
            aria-label={t("offers.moveDown")}
            disabled={last}
            onPress={() => move("down")}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={Pencil}
            aria-label={t("offers.section.rename")}
            onPress={onRename}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={Trash2}
            aria-label={t("offers.section.delete")}
            onPress={remove}
          />
        </XStack>
      </CardHeader>
      {section.lines.length === 0 ? (
        <CardContent>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("offers.section.empty")}
          </Text>
        </CardContent>
      ) : (
        <YStack>
          {section.lines.map((line) => {
            const badge =
              line.availability === null
                ? null
                : availabilityBadges[line.availability]
            return (
              <VerticalNavRow
                key={line.id}
                item={{
                  kind: "button",
                  id: line.id,
                  icon:
                    productLibrary.library === undefined ? undefined : (
                      <LibraryPictureSlot
                        url={pictureUrl(
                          line.libraryProductId,
                          ROW_PICTURE_SIZE
                        )}
                      />
                    ),
                  accessibilityLabel:
                    badge === null
                      ? line.name
                      : `${line.name}, ${t(badge.labelKey)}`,
                  label: (
                    <XStack items="center" gap={8}>
                      <Text
                        flex={1}
                        minW={0}
                        numberOfLines={1}
                        fontSize={fontSize.sm}
                        lineHeight={fontSize.sm}
                        fontWeight={fontWeight.medium}
                      >
                        {line.name}
                      </Text>
                      {badge === null ? null : (
                        <Badge
                          variant={badge.variant}
                          label={t(badge.labelKey)}
                        />
                      )}
                    </XStack>
                  ),
                  action: (
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      color="muted-foreground"
                    >
                      {formatMoney(
                        { value: line.unitAmount, currency: line.currency },
                        locale
                      )}
                    </Text>
                  ),
                  onPress: () => onOpenLine(line.id),
                }}
              />
            )
          })}
        </YStack>
      )}
      <CardFooter>
        <Button
          variant="secondary"
          size="sm"
          iconStart={Plus}
          label={t("offers.items.add")}
          onPress={onAddItems}
        />
      </CardFooter>
    </Card>
  )
}

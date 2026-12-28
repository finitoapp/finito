import type { SharedOwner } from "@evolu/common"
import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { requiredTextCodec } from "@payky/app-shared/inline-edit-codecs"
import { nextMidnight, useNow } from "@payky/app-shared/use-now"
import { businessSiteConnectionsQuery } from "@payky/core/modules/business-site/business-site-queries"
import {
  deleteOffer,
  duplicateOffer,
  type OfferNotFoundError,
  updateOffer,
} from "@payky/core/modules/offer/offer-actions"
import type { OfferId } from "@payky/core/modules/offer/offer-types"
import {
  type OfferGroup,
  type OfferValidityPreset,
  offerGroup,
  offerValidityPreset,
  repeatTomorrowShiftDays,
} from "@payky/core/modules/offer/offer-utils"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { addDays } from "date-fns"
import { router } from "expo-router"
import { useAtomValue } from "jotai"
import ArrowLeft from "lucide-react-native/icons/arrow-left"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import CalendarPlus from "lucide-react-native/icons/calendar-plus"
import Copy from "lucide-react-native/icons/copy"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import ExternalLink from "lucide-react-native/icons/external-link"
import EyeOff from "lucide-react-native/icons/eye-off"
import Globe from "lucide-react-native/icons/globe"
import Link from "lucide-react-native/icons/link"
import Pencil from "lucide-react-native/icons/pencil"
import Trash2 from "lucide-react-native/icons/trash-2"
import X from "lucide-react-native/icons/x"
import { Fragment, Suspense, useState } from "react"
import { Linking } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { evoluAtom } from "../../atoms/evolu.ts"
import { DateField, TimeField } from "../../components/date-time-field"
import { goBack } from "../../components/fade-header.tsx"
import { InlineEditField } from "../../components/inline-edit-field.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu.tsx"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "../../components/ui/field.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useDetailDialog } from "../../core/master-pane.ts"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import { useCopyToClipboard } from "../../hooks/use-copy-to-clipboard.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { control, fontSize, shape } from "../../theme/tokens.ts"
import {
  siteConnectionName,
  sitesShowingOffer,
} from "../shared/site-connection.ts"
import type { OfferDetail } from "./offer-line-dialog.tsx"
import {
  offerNameDate,
  offerRepeatDate,
  repeatedOfferName,
} from "./offer-name.ts"
import {
  fromValidityMs,
  parseValidity,
  type ValidityBound,
  type ValidityDraft,
  type ValidityDrafts,
  validityDefaultTimes,
} from "./offer-validity.ts"
import { useFormatValidity } from "./use-format-validity.ts"

/**
 * From this width the bar stands in one row; below it, two. Measured: the
 * row holds the name, the widest validity chip and status ("Scheduled from
 * Dec 12, 2026"), Unpublish and the menu from about this wide.
 */
const ONE_ROW_MIN_WIDTH = 640

const statusKeys = {
  live: "offers.status.live",
  draft: "offers.status.draft",
  past: "offers.status.ended",
} as const satisfies Record<Exclude<OfferGroup, "scheduled">, TranslationKey>

/**
 * An offer's top bar, pinned above its sections (`Screen`'s `header`):
 * Back, the name edited in place, its validity, which opens the validity
 * dialog, where it stands (a draft, on the website, scheduled or ended,
 * `offerGroup`), Publish or a quiet Unpublish, and the menu of everything
 * else (`OfferMenu`). One row where it fits, else the name on the first and
 * the rest on a second.
 */
export function OfferHeader({
  owner,
  offer,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const dialog = useDetailDialog()
  const formatValidity = useFormatValidity()
  const [validityOpen, setValidityOpen] = useState(false)
  const [width, setWidth] = useState(0)
  // Renders again when the validity starts or ends, which moves the status.
  const now = useNow([offer.validFrom, offer.validTo]).getTime()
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
  const validity = formatValidity(offer) ?? t("offers.validity.none")
  const status = published.value
    ? offerGroup({ ...offer, status: "published" }, now)
    : "draft"
  const statusLabel =
    status === "scheduled"
      ? t("offers.status.scheduled", {
          date: formatDate(new Date(offer.validFrom ?? now), locale),
        })
      : t(statusKeys[status])
  const wide = width >= ONE_ROW_MIN_WIDTH

  const back =
    dialog === null ? (
      <Button
        variant="ghost"
        size="icon"
        iconStart={ArrowLeft}
        aria-label={t("nav.back")}
        onPress={goBack}
      />
    ) : (
      <Button
        variant="ghost"
        size="icon"
        iconStart={X}
        aria-label={t("dialog.close")}
        onPress={dialog.close}
      />
    )
  const name = (
    // Its fill, drawn out by the heading's inset, meets the back button.
    <View flex={1} minW={wide ? 160 : 0} ml={4}>
      <InlineEditField
        look="heading"
        label={t("offers.name.label")}
        placeholder={t("offers.name.placeholder")}
        defaultValue={offer.name}
        codec={requiredTextCodec}
        errorKey="offers.name.invalid"
        trailing={
          <View pointerEvents="none">
            <Icon icon={Pencil} size={16} color="muted-foreground" />
          </View>
        }
        onSave={(next) =>
          runToast(async (run) => {
            await run.ok(updateOffer({ owner, id: offer.id, name: next }))
          })
        }
      />
    </View>
  )
  const validityChip = (
    <Button
      // Shrinks to the bar, cutting a long range short.
      shrink={1}
      minW={0}
      variant="outline"
      iconStart={CalendarClock}
      label={validity}
      aria-label={t("offers.validity.current", { validity })}
      onPress={() => setValidityOpen(true)}
    />
  )
  const statusView = (
    <XStack shrink={1} minW={0} items="center" gap={6}>
      <View
        w={8}
        h={8}
        rounded={shape.pill}
        bg={status === "live" ? "success" : "muted-foreground"}
      />
      <Text
        shrink={1}
        numberOfLines={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {statusLabel}
      </Text>
    </XStack>
  )
  const actionLabel = t(published.value ? "offers.unpublish" : "offers.publish")
  const action = (
    <Button
      // Unpublish is the quiet one, on a phone its icon alone, so the
      // validity and the status keep the room.
      variant={published.value ? "secondary" : "default"}
      size={published.value && !wide ? "icon" : "default"}
      iconStart={published.value ? EyeOff : Globe}
      label={published.value && !wide ? undefined : actionLabel}
      aria-label={actionLabel}
      pending={published.saving}
      onPress={() => void published.choose(!published.value)}
    />
  )
  const menu = (
    <OfferMenu owner={owner} offer={offer} published={published.value} />
  )

  return (
    <>
      <YStack
        gap={8}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {wide ? (
          <XStack items="center" gap={8} minH={control.md}>
            {back}
            {name}
            {validityChip}
            {statusView}
            {action}
            {menu}
          </XStack>
        ) : (
          <>
            <XStack items="center" gap={8} minH={control.md}>
              {back}
              {name}
              {menu}
            </XStack>
            <XStack
              items="center"
              justify="space-between"
              gap={8}
              minH={control.md}
            >
              <XStack shrink={1} minW={0} items="center" gap={8}>
                {validityChip}
                {statusView}
              </XStack>
              {action}
            </XStack>
          </>
        )}
      </YStack>
      <OfferValidityDialog
        owner={owner}
        offer={offer}
        open={validityOpen}
        onClose={() => setValidityOpen(false)}
      />
    </>
  )
}

const duplicateOfferErrorKeys = {
  OfferNotFound: "offers.notFound",
} as const satisfies Record<OfferNotFoundError["type"], TranslationKey>

/**
 * The offer's "⋯": Duplicate, Repeat for the next day (offer/0010, named by
 * that day, for an offer with a validity), the address of each connected
 * site whose form picks it copied or opened once published (offer/0013),
 * and last Delete, after
 * a confirmation. A copy opens once made; until then the trigger spins and
 * neither copy can be chosen again.
 */
function OfferMenu({
  owner,
  offer,
  published,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
  readonly published: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const websiteEnabled = useFeatureEnabled("websiteEnabled")
  const [copying, setCopying] = useState<"duplicate" | "repeat" | null>(null)
  const day = offer.validFrom ?? offer.validTo
  const now = useNow((at) => [nextMidnight(at)])
  const repeatShiftDays = repeatTomorrowShiftDays(offer, now.getTime())

  /**
   * Duplicate, named apart by a suffix, or Repeat, valid on the next day
   * under the offer's own name, or its default name for the new day
   * (offer/0010); either opens the copy.
   */
  const copy = async (kind: "duplicate" | "repeat") => {
    if (copying !== null) return
    setCopying(kind)
    await runToast(async (run) => {
      // The copy's name falls back to the offer's own when the suffix
      // would take it past 255 characters.
      const copyName = NonEmptyString255Schema.safeParse(
        t("offers.copyName", { name: offer.name })
      )
      const shiftDays = repeatTomorrowShiftDays(offer, Date.now()) ?? 0
      // A name the list gave the original's day follows the copy's day.
      const repeatName = NonEmptyString255Schema.safeParse(
        repeatedOfferName({
          name: offer.name,
          day: day ?? 0,
          shiftDays,
          defaultNames: (nameDay) => {
            const date = offerNameDate(nameDay, locale)
            return [
              t("offers.dailyName", { date }),
              t("offers.defaultName", { date }),
            ]
          },
        })
      )
      const copied = await run(
        duplicateOffer({
          owner,
          id: offer.id,
          ...(kind === "repeat"
            ? {
                name: repeatName.success ? repeatName.data : offer.name,
                shiftDays,
              }
            : { name: copyName.success ? copyName.data : offer.name }),
        })
      )
      if (!copied.ok) return duplicateOfferErrorKeys[copied.error.type]
      router.replace(`/offers/${copied.value}`)
    })
    setCopying(null)
  }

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
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            iconStart={Ellipsis}
            aria-label={t("offers.more")}
            pending={copying !== null}
          />
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          icon={Copy}
          disabled={copying !== null}
          onPress={() => void copy("duplicate")}
        >
          {t("offers.duplicate")}
        </DropdownMenuItem>
        {day === null || repeatShiftDays === null ? null : (
          <DropdownMenuItem
            icon={CalendarPlus}
            disabled={copying !== null}
            onPress={() => void copy("repeat")}
          >
            {t("offers.repeatOn", {
              date: offerRepeatDate(
                addDays(day, repeatShiftDays).getTime(),
                locale
              ),
            })}
          </DropdownMenuItem>
        )}
        {published && websiteEnabled ? (
          <Suspense fallback={null}>
            <SiteLinkItems offerId={offer.id} />
          </Suspense>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          icon={Trash2}
          onPress={() => void remove()}
        >
          {t("offers.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Where guests read the offer, copied or opened: each connected site whose
 * form picks it in an offer field, by the site's address, named by the site
 * once there are several.
 */
function SiteLinkItems({ offerId }: { readonly offerId: OfferId }) {
  const { t } = useTranslation()
  const copyToClipboard = useCopyToClipboard()
  const ownerId = useAtomValue(evoluAtom).appOwner.id
  const { data: connections } = useEvoluQuery(
    businessSiteConnectionsQuery(ownerId)
  )
  const sites = sitesShowingOffer(connections, offerId)
  const named = sites.length > 1
  return sites.map((site) => {
    const name = siteConnectionName(site)
    return (
      <Fragment key={site.id}>
        <DropdownMenuItem
          icon={Link}
          onPress={() =>
            void copyToClipboard(site.url, {
              copied: t("offers.link.copied"),
              failed: t("offers.link.copyFailed"),
            })
          }
        >
          {named
            ? t("offers.link.copySite", { site: name })
            : t("offers.link.copy")}
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={ExternalLink}
          onPress={() => void Linking.openURL(site.url)}
        >
          {named
            ? t("offers.link.openSite", { site: name })
            : t("offers.link.open")}
        </DropdownMenuItem>
      </Fragment>
    )
  })
}

const presetLabels = {
  none: "offers.validity.none",
  today: "offers.validity.today",
  tomorrow: "offers.validity.tomorrow",
  thisWeek: "offers.validity.thisWeek",
} as const satisfies Record<OfferValidityPreset, TranslationKey>

const presets = Object.keys(presetLabels) as ReadonlyArray<OfferValidityPreset>

/**
 * When the offer shows on the website: a preset in one tap (offer/0010),
 * which saves and closes, or the two ends picked by hand under Custom.
 */
function OfferValidityDialog({
  owner,
  offer,
  open,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
  readonly open: boolean
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {open ? (
        <OfferValidityForm owner={owner} offer={offer} onClose={onClose} />
      ) : null}
    </Dialog>
  )
}

/**
 * The presets, the one the offer has now in the primary fill, and the two
 * ends: a date and a time on the device's clock for each, either one open.
 * A date alone counts its whole day (`validityDefaultTimes`); a time alone
 * waits for its date. A bound saves once its date is picked, and at once
 * when cleared, which clears its time too; an end before the start is shown
 * and not saved.
 */
function OfferValidityForm({
  owner,
  offer,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  // Read as the dialog opens; the presets close it, so they never leave
  // these behind.
  const [drafts, setDrafts] = useState<ValidityDrafts>(() => ({
    from: fromValidityMs(offer.validFrom),
    to: fromValidityMs(offer.validTo),
  }))
  const [now] = useState(Date.now)
  const { backwards } = parseValidity(drafts)
  const current = presets.find((preset) => {
    const validity = offerValidityPreset(preset, now)
    return (
      validity.validFrom === offer.validFrom &&
      validity.validTo === offer.validTo
    )
  })

  const choose = (preset: OfferValidityPreset) => {
    onClose()
    void runToast(async (run) => {
      await run.ok(
        updateOffer({
          owner,
          id: offer.id,
          ...offerValidityPreset(preset, Date.now()),
        })
      )
    })
  }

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
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{t("offers.validity.title")}</DialogTitle>
        <DialogDescription>
          {t("offers.validity.description")}
        </DialogDescription>
      </DialogHeader>
      <XStack flexWrap="wrap" gap={8}>
        {presets.map((preset) => (
          <Button
            key={preset}
            grow={1}
            flexBasis="40%"
            variant={preset === current ? "default" : "secondary"}
            label={t(presetLabels[preset])}
            onPress={() => choose(preset)}
          />
        ))}
      </XStack>
      <FieldSet>
        <FieldLegend variant="label">{t("offers.validity.custom")}</FieldLegend>
        {(["from", "to"] as const).map((bound) => (
          <ValidityField
            key={bound}
            bound={bound}
            value={drafts[bound]}
            backwards={bound === "to" && backwards}
            onChange={(draft) => change(bound, draft)}
          />
        ))}
      </FieldSet>
      <DialogFooter>
        <Button label={t("offers.done")} onPress={onClose} />
      </DialogFooter>
    </DialogContent>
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
 * One bound: its date and its time side by side, each given the room its
 * whole value and picker icon need (a date with its clear button, a time
 * with AM/PM), the time wrapping under the date when the dialog cannot hold
 * both; what is wrong under them.
 */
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
      <XStack flexWrap="wrap" gap={8}>
        <YStack grow={1} flexBasis={200} minW={0}>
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
        <YStack grow={1} flexBasis={140} minW={0}>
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

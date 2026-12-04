import type { SharedOwner } from "@evolu/common"
import type { OfferSectionId } from "@payky/core/modules/offer/offer-types"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import type { WriteQueue } from "../shared/use-write-queue.ts"
import { CatalogPanel } from "./catalog-panel.tsx"
import type { OfferDetail } from "./offer-line-dialog.tsx"

/**
 * The sheet "Add items" opens on a section below the width that shows the
 * catalog beside the offer: the catalog panel, each item tapped added to
 * that section, a whole category to the section named after it. It stays open
 * until Done, so several go in at once. `null` keeps it closed.
 */
export function CatalogItemPicker({
  owner,
  offer,
  sectionId,
  enqueue,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
  readonly sectionId: OfferSectionId | null
  readonly enqueue: WriteQueue
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <Dialog
      open={sectionId !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {sectionId === null ? null : (
        <DialogContent closeLabel={t("dialog.close")}>
          <DialogHeader>
            <DialogTitle>{t("offers.items.add")}</DialogTitle>
          </DialogHeader>
          <CatalogPanel
            owner={owner}
            offer={offer}
            targetSectionId={sectionId}
            enqueue={enqueue}
          />
          <DialogFooter>
            <Button label={t("offers.done")} onPress={onClose} />
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

/**
 * Each native screen or screen part and the web file(s) that draw the same
 * thing, so a rebuilt screen can be checked against web (`ui-parity.test.ts`).
 * Native paths are relative to `apps/native-app`, web paths to the repo root.
 * A `matched` entry must render the same kit components as its web files,
 * apart from `allowedDifferences`, each with its reason.
 */

export interface UiParityEntry {
  readonly native: string
  /** Empty for a native-only part; `note` says why. */
  readonly web: ReadonlyArray<string>
  readonly note?: string
  readonly status: "pending" | "matched"
  /** Kit component name → why native differs from web there. */
  readonly allowedDifferences?: Readonly<Record<string, string>>
}

const noCashReceivedField =
  "Finito takes the rounded charge in cash and changes the tip on a screen of its own instead of a field for the cash received (payment/0049)"

export const uiParityMap: ReadonlyArray<UiParityEntry> = [
  {
    native: "src/components/app/access-gate.tsx",
    web: ["apps/web-app/src/components/app/access-gate.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/app-background-jobs.tsx",
    web: ["apps/web-app/src/components/app/app-background-jobs.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/app-migrations.tsx",
    web: ["apps/web-app/src/components/app/app-migrations.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/app-error-screen.tsx",
    web: ["apps/web-app/src/components/app/error-boundary.tsx"],
    status: "matched",
    allowedDifferences: {
      Button:
        "Web uses kit buttons for copy, repair, and retry; native draws plain React Native copy and retry buttons in its root error boundary and has no repair (no service worker or cache to clear).",
      Card: "Web renders a rich error card; native uses plain React Native because Expo Router mounts this boundary outside the app providers.",
      CardContent:
        "Web renders a rich error card; native uses plain React Native because Expo Router mounts this boundary outside the app providers.",
      CardDescription:
        "Web renders a rich error card; native uses plain React Native because Expo Router mounts this boundary outside the app providers.",
      CardFooter:
        "Web renders a rich error card; native uses plain React Native because Expo Router mounts this boundary outside the app providers.",
      CardHeader:
        "Web renders a rich error card; native uses plain React Native because Expo Router mounts this boundary outside the app providers.",
      CardTitle:
        "Web renders a rich error card; native uses plain React Native because Expo Router mounts this boundary outside the app providers.",
      Collapsible:
        "Web exposes expandable technical details; native displays the available error name, message, and version inline.",
      CollapsibleContent:
        "Web exposes expandable technical details; native displays the available error name, message, and version inline.",
      CollapsibleTrigger:
        "Web exposes expandable technical details; native displays the available error name, message, and version inline.",
    },
  },
  {
    native: "src/components/app/app-loader.tsx",
    web: [],
    status: "matched",
    note: "Web's boot loader is the #app-loader markup in apps/web-app/index.html, not a TSX file; native draws the same centered app icon on the theme background.",
  },
  {
    native: "src/components/app/confirm-host.tsx",
    web: ["apps/web-app/src/components/app/confirm-dialog-host.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/demo-data-seed.tsx",
    web: ["apps/web-app/src/components/app/demo-data-seed.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/device-registration.tsx",
    web: ["apps/web-app/src/components/app/device-registration.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/pin-prompt-host.tsx",
    web: ["apps/web-app/src/components/app/pin-prompt-host.tsx"],
    status: "matched",
    allowedDifferences: {
      Dialog:
        "Native presents the one-shot prompt in a React Native Modal; web uses the Dialog primitive.",
      DialogContent:
        "Native presents the one-shot prompt in a React Native Modal; web uses the Dialog primitive.",
      DialogTitle:
        "Native presents the one-shot prompt in a React Native Modal; web uses the Dialog primitive.",
    },
  },
  {
    native: "src/components/app/pin-screen.tsx",
    web: ["apps/web-app/src/components/app/pin-screen.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/sentry-controller.tsx",
    web: ["apps/web-app/src/components/app/sentry-controller.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/switchio-restored-result.tsx",
    web: ["apps/web-app/src/components/app/switchio-restored-result.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/switchio-restored-closure.tsx",
    web: [],
    note: "Finito only: web's Capacitor bridge takes card payments but cannot close the terminal's batch, so there is no closure to restore (payment/0008).",
    status: "matched",
  },
  {
    native: "src/components/app/switchio-restored-refund.tsx",
    web: [],
    note: "Finito only: web does not refund to the card through SwitchioPay, so there is no refund result to restore or attempt to ask about (refund/0007).",
    status: "matched",
  },
  {
    native: "src/components/app/tax-rate-prompt-host.tsx",
    web: ["apps/web-app/src/components/app/tax-rate-prompt-host.tsx"],
    status: "matched",
  },
  {
    native: "src/components/app/toast-host.tsx",
    web: ["apps/web-app/src/components/ui/sonner.tsx"],
    status: "matched",
    allowedDifferences: {
      Toast: "Native renders its UI-kit Toast; web mounts the Sonner host.",
    },
  },
  {
    native: "src/components/collision-alert.tsx",
    web: ["apps/web-app/src/components/collision-alert.tsx"],
    status: "matched",
  },
  {
    native: "src/components/date-time-field.tsx",
    web: [],
    note: "Finito only: the time and date fields opening hours pick from Android's own dialogs (opening-hours/0004); web has no such field to mirror.",
    status: "matched",
    allowedDifferences: {
      Button: "the ghost clear button beside a set field, when it is clearable",
    },
  },
  {
    native: "src/components/date-time-field.web.tsx",
    web: [],
    note: "Finito only: the PWA's time and date fields for opening hours, a browser <input type=time|date> (opening-hours/0004); web has no such field to mirror.",
    status: "matched",
    allowedDifferences: {
      Input: "the kit Input as a browser time or date input",
      Button: "the ghost clear button beside a set field, when it is clearable",
    },
  },
  {
    native: "src/components/copy-link.tsx",
    web: [],
    note: "Native only: web copies through a Button inline.",
    status: "matched",
    allowedDifferences: {
      Button: "web inlines this ghost copy Button at each call site",
    },
  },
  {
    native: "src/components/copyable-qr-code.tsx",
    web: ["apps/web-app/src/components/copyable-qr-code.tsx"],
    status: "matched",
  },
  {
    native: "src/components/detail-row.tsx",
    web: ["apps/web-app/src/components/detail-row.tsx"],
    status: "matched",
  },
  {
    native: "src/components/fade-header.tsx",
    web: ["apps/web-app/src/components/fade-header.tsx"],
    status: "matched",
  },
  {
    native: "src/components/field.tsx",
    web: ["apps/web-app/src/components/ui/field.tsx"],
    status: "matched",
    allowedDifferences: {
      Field:
        "Native's app-level Field composes the input, label, and validation display.",
      FieldError:
        "Native's app-level Field composes the input, label, and validation display.",
      FieldLabel:
        "Native's app-level Field composes the input, label, and validation display.",
      Input:
        "Native's app-level Field composes the input, label, and validation display.",
      Label:
        "Web's field module renders Label inside FieldLabel; native uses the native FieldLabel primitive.",
      Separator:
        "Web's field module includes an optional FieldSeparator; native's single-field app helper has no separator.",
    },
  },
  {
    native: "src/components/inline-edit-field.tsx",
    web: ["apps/web-app/src/features/shared/forms/inline-edit-field.tsx"],
    status: "matched",
  },
  {
    native: "src/components/list-skeleton.tsx",
    web: ["apps/web-app/src/components/list-skeleton.tsx"],
    status: "matched",
    allowedDifferences: {
      VerticalNavShell:
        "web shares the shell as verticalNavShellClassName; RN has no class names, so it is a styled component",
      VerticalNavTitle:
        "web shares the title as verticalNavTitleClassName; same reason",
    },
  },
  {
    native: "src/components/loading-view.tsx",
    web: [],
    note: "Native-only ActivityIndicator fallback for Suspense; non-Suspense states render in their owning screens.",
    status: "matched",
  },
  {
    native: "src/components/not-found-card.tsx",
    web: ["apps/web-app/src/components/not-found-card.tsx"],
    status: "matched",
  },
  {
    native: "src/components/option-toggle-group.tsx",
    web: ["apps/web-app/src/components/option-toggle-group.tsx"],
    status: "matched",
    allowedDifferences: {
      ChoiceSelectedRim:
        "web rings the selected item with a border-primary class; native lays the kit's gold rim over its control edge (design/0005)",
    },
  },
  {
    native: "src/components/password-textarea.tsx",
    web: ["apps/web-app/src/components/password-textarea.tsx"],
    status: "matched",
  },
  {
    native: "src/components/qr-code.tsx",
    web: ["apps/web-app/src/components/copyable-qr-code.tsx"],
    status: "matched",
  },
  {
    native: "src/components/route-message.tsx",
    web: ["apps/web-app/src/components/route-message.tsx"],
    status: "matched",
  },
  {
    native: "src/components/scan-code-scanner.tsx",
    web: ["apps/web-app/src/components/scan-code-scanner.tsx"],
    status: "matched",
    allowedDifferences: {
      Button:
        "Native uses the UI-kit Button for permission grant/open-settings actions and the torch toggle; web uses browser permission UI and ScannerTorchButton.",
      ScannerTorchButton:
        "Web owns a ScannerTorchButton composition; native renders its torch toggle with the UI-kit Button.",
    },
  },
  {
    native: "src/components/screen.tsx",
    web: [],
    note: "Native only: web lays a page out with the route layout and the phone column.",
    status: "matched",
    allowedDifferences: {
      Button:
        "the chat mode's jump-to-latest button, which web draws in ChatScrollArea (settings/chat/chat-layout.tsx)",
    },
  },
  {
    native: "src/components/search-input.tsx",
    web: ["apps/web-app/src/components/search-input.tsx"],
    status: "matched",
  },
  {
    native: "src/components/success-panel.tsx",
    web: ["apps/web-app/src/components/success-panel.tsx"],
    status: "matched",
  },
  {
    native: "src/components/table-tile-shell.tsx",
    web: ["apps/web-app/src/features/shared/table-tile.tsx"],
    status: "matched",
  },
  {
    native: "src/components/vertical-nav.tsx",
    web: ["apps/web-app/src/components/vertical-nav.tsx"],
    status: "matched",
  },
  {
    native: "src/features/activity/activity-parts.tsx",
    web: [
      "apps/web-app/src/features/activity/activity-row.tsx",
      "apps/web-app/src/features/activity/activity-history-skeleton.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      VerticalNav:
        "native draws each history's day cards here, in the ActivityList both histories share; web draws them in payment-history.tsx and bill-history.tsx",
      VerticalNavRow:
        "a wide window's table is one card, each day a band in it, so its rows are VerticalNav's rows without a card per day (navigation/0020); web has no Activity tables",
      ListSkeleton:
        "web's pagination placeholder is ActivityHistorySkeleton, a VerticalNav-shaped skeleton; native uses the kit's ListSkeleton",
      Skeleton: "inside ListSkeleton",
    },
  },
  {
    native: "src/features/activity/activity-layout.tsx",
    web: ["apps/web-app/src/features/activity/activity-layout.tsx"],
    status: "matched",
    allowedDifferences: {
      ListSkeleton:
        "the lists' Suspense fallback, which native's layout draws under the header; web's pages draw ActivityHistorySkeleton, the same VerticalNav-shaped placeholder",
      MenuBarSpacer:
        "the room under the bottom bar, which native draws over its stack (MenuBar); web's _terminal layout draws the bar beside the page",
      Button:
        "Finito's export of sales (closing/0015) at the end of the header (navigation/0024)",
    },
  },
  {
    native: "src/features/activity/eet-reports-page.tsx",
    web: [],
    status: "matched",
    note: "Finito only: the sales for EET get a screen of their own, a day table as Activity's, opened from the EET page (eet/0033); web lists them in a card on its EET settings page (eet-unconfirmed-sales-card.tsx).",
    allowedDifferences: {
      FadeHeader: "the screen's own header with Back to the EET page",
      ToggleGroup:
        "the filter chips, all, waiting, overdue and rejected, as Activity's sales filters",
      ToggleGroupItem:
        "the filter chips, all, waiting, overdue and rejected, as Activity's sales filters",
    },
  },
  {
    native: "src/features/activity/bill-detail-page.tsx",
    web: ["apps/web-app/src/features/activity/bill-detail.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "drawn by the hero and the blocks Finito splits the bill detail into: bill-detail-facts, -payments and -history (design/0010)",
      CardTitle:
        "drawn by the hero and the blocks Finito splits the bill detail into: bill-detail-facts, -payments and -history (design/0010)",
      CardDescription:
        "drawn by the hero and the blocks Finito splits the bill detail into: bill-detail-facts, -payments and -history (design/0010)",
      CardAction:
        "drawn by the hero and the blocks Finito splits the bill detail into: bill-detail-facts, -payments and -history (design/0010)",
      DetailRow:
        "drawn by the hero and the blocks Finito splits the bill detail into: bill-detail-facts, -payments and -history (design/0010)",
      Separator:
        "drawn by the hero and the blocks Finito splits the bill detail into: bill-detail-facts, -payments and -history (design/0010)",
      Badge:
        "drawn by BillStatusBadge, PaymentStatusBadge and EetSaleStatusLabel, which wrap web's Badge + class maps",
      CollisionAlert:
        "web wraps the same CollisionAlert in BillCancellationCollisionPanel; native composes it with BillCancellationCollisionActions in place",
    },
  },
  {
    native: "src/features/activity/document-printout-button.tsx",
    web: ["apps/web-app/src/features/activity/document-printout-button.tsx"],
    status: "matched",
  },
  {
    native: "src/features/activity/detail-parts.tsx",
    web: [
      "apps/web-app/src/features/activity/bill-coverage-warning.tsx",
      "apps/web-app/src/components/detail-row.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      DropdownMenu:
        "DetailMenu, the ⋯ menu with Copy ID both detail screens draw in their header (design/0009, design/0010)",
      DropdownMenuTrigger:
        "DetailMenu, the ⋯ menu with Copy ID both detail screens draw in their header (design/0009, design/0010)",
      Button:
        "DetailMenu, the ⋯ menu with Copy ID both detail screens draw in their header (design/0009, design/0010)",
      DropdownMenuContent:
        "DetailMenu, the ⋯ menu with Copy ID both detail screens draw in their header (design/0009, design/0010)",
      DropdownMenuItem:
        "DetailMenu, the ⋯ menu with Copy ID both detail screens draw in their header (design/0009, design/0010)",
      Collapsible: "Technical, web's PaymentDetailTechnical",
      CollapsibleContent: "Technical, web's PaymentDetailTechnical",
      CollapsibleTrigger: "Technical, web's PaymentDetailTechnical",
      DetailRow:
        "the coverage warning's amount rows (web's BillCoverageAmountRow) and OptionalRow",
      FadeHeader:
        "DetailScreen, web's detail page header in activity-pages.tsx",
    },
  },
  {
    native: "src/features/activity/payment-eet-attempts.tsx",
    web: [],
    note: "Finito only: a payment's requests from the EET request log (eet/0017), whose screens are Finito's alone.",
    status: "matched",
    allowedDifferences: {
      VerticalNav:
        "the payment's newest requests to EET, each opening its detail, and Show all opening the log on this payment, headed by a Section above the card (design/0005)",
    },
  },
  {
    native: "src/features/activity/export-dialog.tsx",
    web: [],
    note: "Finito only: the export for the accountant (closing/0014) and of sales (closing/0015), over one period sheet; the web app has neither.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the export's sheet",
      DialogContent: "the period, what it holds and the file name",
      DialogHeader: "the sheet's title",
      DialogTitle: "Export for the accountant, or Export sales",
      FieldDescription:
        "says the sales export counts days from midnight (settings/0014)",
      FieldGroup: "the export's rows",
      ToggleGroup:
        "last month, this month, one day or custom days, and summary by day or each record (closing/0017)",
      ToggleGroupItem: "each period and each detail",
      DetailRow: "the period, what it holds and the file name",
      Alert:
        "the export refused or failed, and what each detail gives (closing/0017)",
      AlertDescription: "each alert's text",
      DialogFooter: "Cancel and Export",
      Button: "Cancel and Export, and the detail's question mark",
    },
  },
  {
    native: "src/features/shared/document-link-button.tsx",
    web: [],
    note: "Finito only (document-link): a document's digital receipt, published and shown as a QR (document-link/0001).",
    status: "matched",
    allowedDifferences: {
      Button:
        "Finito only (document-link): Digital receipt, Close and Try again",
      Dialog: "Finito only (document-link): the digital receipt's sheet",
      DialogContent:
        "Finito only (document-link): sending, the QR or the failure",
      DialogHeader: "Finito only (document-link): the sheet's title",
      DialogTitle: "Finito only (document-link): Digital receipt",
      DialogDescription:
        "Finito only (document-link): the scan hint or the failure",
      DialogFooter: "Finito only (document-link): Close and Try again",
    },
  },
  {
    native: "src/features/activity/link-card.tsx",
    web: [],
    note: "Finito only: one of a payment's links in its detail, an icon tile over a title and a line (navigation/0020).",
    status: "matched",
  },
  {
    native: "src/features/activity/payment-qerko-attempts.tsx",
    web: ["apps/web-app/src/features/activity/payment-qerko-attempts.tsx"],
    status: "matched",
  },
  {
    native: "src/features/activity/payment-delete-button.tsx",
    web: ["apps/web-app/src/features/activity/payment-delete-button.tsx"],
    status: "matched",
    allowedDifferences: {
      Button:
        "Finito deletes from the payment detail's ⋯ menu, so the file exports the hook behind it (design/0009)",
    },
  },
  {
    native: "src/features/activity/payment-detail-page.tsx",
    web: ["apps/web-app/src/features/activity/payment-detail.tsx"],
    status: "matched",
    allowedDifferences: {
      Card: "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      CardHeader:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      CardTitle:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      CardDescription:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      CardAction:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      Badge:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      CardContent:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      Timeline:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineItem:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineHeader:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineDate:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineTitle:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineIndicator:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineSeparator:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      TimelineContent:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      DetailRow:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      Separator:
        "drawn by the hero and the blocks Finito splits the payment detail into: payment-detail-facts, -bill, -eet and -history (design/0009)",
      DropdownMenu:
        "the header's ⋯ menu with Copy ID, Correct to cash and Delete, where web has a delete button (design/0009)",
      DropdownMenuTrigger:
        "the header's ⋯ menu with Copy ID, Correct to cash and Delete, where web has a delete button (design/0009)",
      DropdownMenuContent:
        "the header's ⋯ menu with Copy ID, Correct to cash and Delete, where web has a delete button (design/0009)",
      DropdownMenuItem:
        "the header's ⋯ menu with Copy ID, Correct to cash and Delete, where web has a delete button (design/0009)",
      DropdownMenuSeparator:
        "the header's ⋯ menu with Copy ID, Correct to cash and Delete, where web has a delete button (design/0009)",
      Collapsible:
        "drawn by Technical in detail-parts.tsx, which both detail screens share; web keeps PaymentDetailTechnical in payment-detail.tsx",
      CollapsibleContent:
        "drawn by Technical in detail-parts.tsx, which both detail screens share; web keeps PaymentDetailTechnical in payment-detail.tsx",
      CollapsibleTrigger:
        "drawn by Technical in detail-parts.tsx, which both detail screens share; web keeps PaymentDetailTechnical in payment-detail.tsx",
    },
  },
  {
    native: "src/features/activity/cash-correction-dialog.tsx",
    web: [],
    note: "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
    status: "matched",
    allowedDifferences: {
      Dialog:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      DialogContent:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      DialogHeader:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      DialogTitle:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      DialogFooter:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      Alert:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      AlertTitle:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      AlertDescription:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
      Button:
        "the correction to cash of a payment confirmed by hand, which only Finito offers (payment/0044)",
    },
  },
  {
    native: "src/features/activity/payment-detail-facts.tsx",
    web: [],
    note: "the payment's facts list (method, cash, tip, bill, EET, device), which Finito draws where web's summary and card cards are (design/0009)",
    status: "matched",
    allowedDifferences: {
      VerticalNav: "the facts list (design/0009)",
    },
  },
  {
    native: "src/features/activity/payment-detail-bill.tsx",
    web: [],
    note: "the partly paid bill's progress and what this payment paid, from its frozen lines, which Finito draws where web's bill card is (design/0009)",
    status: "matched",
    allowedDifferences: {
      Card: "the partly paid bill's block and what this payment paid (design/0009)",
      CardContent:
        "the partly paid bill's block and what this payment paid (design/0009)",
      Button:
        "the partly paid bill's block and what this payment paid (design/0009)",
      DetailRow:
        "the partly paid bill's block and what this payment paid (design/0009)",
      CollisionAlert:
        "the partly paid bill's block and what this payment paid (design/0009)",
      Separator:
        "the partly paid bill's block and what this payment paid (design/0009)",
    },
  },
  {
    native: "src/features/activity/payment-detail-eet.tsx",
    web: [],
    note: "the EET sale card, which Finito shows only while the sale needs attention (design/0009); web keeps PaymentDetailEetSaleCard in payment-detail.tsx",
    status: "matched",
    allowedDifferences: {
      Card: "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
      CardHeader:
        "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
      CardTitle:
        "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
      CardAction:
        "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
      CardContent:
        "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
      DetailRow:
        "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
      Button:
        "web's PaymentDetailEetSaleCard, shown only while the sale needs attention (design/0009)",
    },
  },
  {
    native: "src/features/activity/payment-detail-history.tsx",
    web: [],
    note: "the payment's timeline and its one technical block, which Finito draws where web's reconciliations are (design/0009)",
    status: "matched",
    allowedDifferences: {
      Badge:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      Card: "the timeline and technical block that replace web's reconciliations (design/0009)",
      CardContent:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      Timeline:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineItem:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineHeader:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineDate:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineTitle:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineIndicator:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineSeparator:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      TimelineContent:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
      DetailRow:
        "the timeline and technical block that replace web's reconciliations (design/0009)",
    },
  },
  {
    native: "src/features/activity/bill-detail-facts.tsx",
    web: [],
    note: "the bill's facts list (table, opened, closed, device, EET, refunded), which Finito draws where web's summary card is (design/0010)",
    status: "matched",
    allowedDifferences: {
      VerticalNav: "the facts list (design/0010)",
    },
  },
  {
    native: "src/features/activity/bill-detail-payments.tsx",
    web: [],
    note: "the bill's payments and items, which Finito draws as blocks of their own where web lists them in its cards (design/0010)",
    status: "matched",
    allowedDifferences: {
      Card: "the payments and items blocks (design/0010)",
      CardContent: "the payments and items blocks (design/0010)",
      Separator: "the payments and items blocks (design/0010)",
      DetailRow: "the payments and items blocks (design/0010)",
      VerticalNavRow: "the payments and items blocks (design/0010)",
    },
  },
  {
    native: "src/features/activity/bill-detail-history.tsx",
    web: [],
    note: "the bill's timeline and its technical block, which web does not draw (design/0010)",
    status: "matched",
    allowedDifferences: {
      Card: "the timeline and technical block (design/0010)",
      CardContent: "the timeline and technical block (design/0010)",
      Timeline: "the timeline and technical block (design/0010)",
      TimelineItem: "the timeline and technical block (design/0010)",
      TimelineHeader: "the timeline and technical block (design/0010)",
      TimelineDate: "the timeline and technical block (design/0010)",
      TimelineTitle: "the timeline and technical block (design/0010)",
      TimelineIndicator: "the timeline and technical block (design/0010)",
      TimelineSeparator: "the timeline and technical block (design/0010)",
      TimelineContent: "the timeline and technical block (design/0010)",
      DetailRow: "the timeline and technical block (design/0010)",
    },
  },
  {
    native: "src/features/activity/payment-detail-documents.tsx",
    web: ["apps/web-app/src/features/activity/payment-detail-documents.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card (design/0005)",
    },
  },
  {
    native: "src/features/activity/payment-detail-buyer.tsx",
    web: ["apps/web-app/src/features/activity/payment-detail-buyer.tsx"],
    status: "matched",
  },
  {
    native: "src/features/activity/payment-detail-items.tsx",
    web: ["apps/web-app/src/features/activity/payment-detail-items.tsx"],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/paid-document.tsx",
    web: [],
    note: "the Paid screen's Print of the payment's document on the receipt printer, which only Finito has (receipt-printer/0001), beside its digital receipt, which only Finito offers (document-link/0008), and its document question, which only Finito asks (tax-document/0027)",
    status: "matched",
    allowedDifferences: {
      Button:
        "Print on the receipt printer, which only Finito has (receipt-printer/0001), beside the digital receipt, which only Finito offers (document-link/0008), and the document question's answers, which only Finito asks (tax-document/0027)",
      Switch:
        "the document question's EET switch, which only Finito asks (tax-document/0027, design/0020)",
    },
  },
  {
    native: "src/features/activity/sales-page.tsx",
    web: [
      "apps/web-app/src/features/activity/payment-history.tsx",
      "apps/web-app/src/features/activity/bill-history.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      VerticalNav: "drawn by the shared ActivityList in activity-parts.tsx",
      ToggleGroup:
        "Finito's filter for payments whose document waits on staff's decision (tax-document/0027), which its notification opens; the web history has none",
      ToggleGroupItem: "inside the undecided filter's ToggleGroup",
      Separator:
        "the rules that group the filter chips: all, what waits on someone, the rest (design/0014)",
    },
  },
  {
    native: "src/features/activity/payment-refunds.tsx",
    web: ["apps/web-app/src/features/activity/payment-refunds.tsx"],
    status: "matched",
  },
  {
    native: "src/features/activity/refund-detail-documents.tsx",
    web: ["apps/web-app/src/features/activity/refund-detail-documents.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card (design/0005)",
    },
  },
  {
    native: "src/features/activity/refund-detail-page.tsx",
    web: ["apps/web-app/src/features/activity/refund-detail-page.tsx"],
    status: "matched",
    allowedDifferences: {
      FadeHeader: "DetailScreen, web's page header",
    },
  },
  {
    native: "src/features/activity/refund-eet-reversal.tsx",
    web: ["apps/web-app/src/features/activity/refund-eet-reversal.tsx"],
    status: "matched",
  },
  {
    native: "src/features/activity/refund-page.tsx",
    web: ["apps/web-app/src/features/activity/refund-page.tsx"],
    status: "matched",
    allowedDifferences: {
      FadeHeader: "DetailScreen, web's page header",
      Alert:
        "a reversal SwitchioPay declined offers the refund to the card on the screen (refund/0008); SwitchioPay is Finito-only, so web never declines one",
      AlertTitle:
        "a reversal SwitchioPay declined offers the refund to the card on the screen (refund/0008); SwitchioPay is Finito-only, so web never declines one",
      AlertDescription:
        "a reversal SwitchioPay declined offers the refund to the card on the screen (refund/0008); SwitchioPay is Finito-only, so web never declines one",
      AlertAction:
        "a reversal SwitchioPay declined offers the refund to the card on the screen (refund/0008); SwitchioPay is Finito-only, so web never declines one",
    },
  },
  {
    native: "src/features/activity/bill-status-display.tsx",
    web: ["apps/web-app/src/features/activity/bill-status-display.ts"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "web exports the badge's class map and draws the Badge at each call site; native wraps both in BillStatusBadge",
    },
  },
  {
    native: "src/features/activity/payment-status-display.tsx",
    web: ["apps/web-app/src/features/activity/payment-status-display.tsx"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "web exports paymentStatusBadgeClassName and draws the Badge at each call site; native wraps both in PaymentStatusBadge",
    },
  },
  {
    native: "src/features/bill/assign-table-dialog.tsx",
    web: ["apps/web-app/src/features/bill/assign-table-dialog.tsx"],
    status: "matched",
  },
  {
    native: "src/features/bill/bill-page.tsx",
    web: ["apps/web-app/src/features/bill/bill-page.tsx"],
    status: "matched",
    note: "Finito's favorites (navigation/0025) have no web counterpart: their chip, the bill opening on them, their editor, picker and empty page, and the item's sheet on a long press.",
    allowedDifferences: {
      RouteMessage:
        "web answers an unparsable bill id in the route file (_terminal.bill.tsx); native's route renders this page, which does it",
      EditableTitle:
        "web wraps the title in a plain <button> with a pencil; native's FadeHeader takes the same button as its titleEdit, and the wide summary panel's title shares it",
    },
  },
  {
    native: "src/features/bill/bill-rename-dialog.tsx",
    web: ["apps/web-app/src/features/bill/bill-rename-dialog.tsx"],
    status: "matched",
    allowedDifferences: {
      DialogClose: "the native dialog has no close part; Cancel calls onClose",
    },
  },
  {
    native: "src/features/bill/bill-scan-view.tsx",
    web: ["apps/web-app/src/features/bill/bill-scan-view.tsx"],
    status: "matched",
    allowedDifferences: {
      Card: "the page passes its own item brick, a Card in the bill grid, as lastScanned, so its quantity controls are the grid's",
    },
  },
  {
    native: "src/features/bill/create-catalog-item-dialog.tsx",
    web: ["apps/web-app/src/features/bill/create-catalog-item-dialog.tsx"],
    status: "matched",
  },
  {
    native: "src/features/bill/brick-face.tsx",
    web: [],
    note: "A part of bill-page.tsx's item brick: its picture, name and price, which the bill's grid and the favorites' editor draw alike.",
    status: "matched",
  },
  {
    native: "src/features/bill/favorite-item-dialog.tsx",
    web: [],
    note: "Finito only: what a long press on a brick opens, the item added to or taken off the favorites and its form (catalog/0023, navigation/0025); the web app has no favorites.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the item's sheet",
      DialogContent: "the item's sheet",
      DialogTitle: "the item's name beside its picture",
      DialogDescription: "the item's category and price",
      VerticalNav: "Add to or Remove from favorites, and Edit item",
    },
  },
  {
    native: "src/features/bill/favorite-picker-dialog.tsx",
    web: [],
    note: "Finito only: the catalog the favorites are picked from (catalog/0023); the web app has no favorites.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the picker",
      DialogContent:
        "the picker, 640 wide on a wide window, its header, search and Done pinned",
      DialogDescription: "where a new favorite goes, and how many are picked",
      DialogFooter: "Done",
      DialogHeader: "the picker's title over its description and count",
      DialogListScroll: "scrolls the virtualized list of items in the dialog",
      DialogTitle: "Choose favorites",
      SearchInput: "finds an item as the bill's own search does",
      Button: "Done",
    },
  },
  {
    native: "src/features/bill/favorites-editor.tsx",
    web: [],
    note: "Finito only: the favorites reordered and taken off (catalog/0023); the web app has no favorites.",
    status: "matched",
    allowedDifferences: {
      Button: "Done, and the button taking a favorite off",
      Card: "a favorite is drawn as the bill's own item brick, a Card",
    },
  },
  {
    native: "src/features/bill/sale-dialog.tsx",
    web: ["apps/web-app/src/features/bill/sale-dialog.tsx"],
    status: "matched",
    allowedDifferences: {
      DialogClose:
        "the kit has no DialogClose; Cancel is a plain outline Button that closes through onOpenChange",
    },
  },
  {
    native: "src/features/bill/scan-code-collision-dialog.tsx",
    web: ["apps/web-app/src/features/bill/scan-code-collision-dialog.tsx"],
    status: "matched",
  },
  {
    native: "src/features/bill/split-bill-dialog.tsx",
    web: ["apps/web-app/src/features/bill/split-bill-dialog.tsx"],
    status: "matched",
    allowedDifferences: {
      DialogClose: "the native dialog has no close part; Cancel calls onClose",
    },
  },
  {
    native: "src/features/onboarding/install-page.tsx",
    web: [],
    status: "matched",
    note: "Android has the app installed already, so the PWA's install guide leads home.",
  },
  {
    native: "src/features/onboarding/install-page.web.tsx",
    web: [],
    status: "matched",
    note: "Finito only: the PWA's install guide, which its landing opens (landing/0032).",
    allowedDifferences: {
      Alert: "Warns that an account made in the browser stays there.",
      AlertTitle: "The warning's title.",
      AlertDescription: "The warning's detail.",
      Button:
        "Installs, opens Safari or the store, copies the link, or goes on in the browser.",
      FadeHeader: "The language picker's bar, as onboarding has it.",
    },
  },
  {
    native: "src/features/onboarding/welcome-step.tsx",
    web: ["apps/web-app/src/features/shared/account/account-type-choice.tsx"],
    status: "matched",
    note: "fazole.fit's welcome: the logo, the name and the tagline over two buttons, new and restore (the transfer from another device is offered on the restore page), where web lists the three choices as rows.",
    allowedDifferences: {
      VerticalNav:
        "web lists the account choices as rows; native draws fazole.fit's welcome, two buttons under the logo and the tagline",
      Button:
        "fazole.fit's welcome: a primary button for a new business and a secondary one for an existing one",
    },
  },
  {
    native: "src/features/onboarding/language-select.tsx",
    web: ["apps/web-app/src/features/onboarding/language-select.tsx"],
    status: "matched",
    note: "fazole.fit's language picker: a round icon button in the welcome screen's top bar that opens a sheet of the languages, the current one marked, where web shows a select.",
    allowedDifferences: {
      Select: "web's select; native opens a dialog from an icon button",
      SelectContent: "web's select; native opens a dialog from an icon button",
      SelectGroup: "web's select; native opens a dialog from an icon button",
      SelectItem: "web's select; native lists the languages as nav rows",
      SelectTrigger: "web's select; native opens it from a kit icon button",
      SelectValue:
        "web's select; the native button shows an icon, not the value",
      Button: "fazole.fit's icon button in the top bar",
      Dialog: "the native sheet the languages open in",
      DialogContent: "the native sheet the languages open in",
      DialogHeader: "the native sheet's title",
      DialogTitle: "the native sheet's title",
      VerticalNav: "the languages as rows, the current one marked",
    },
  },
  {
    native: "src/features/onboarding/onboarding-page.tsx",
    web: ["apps/web-app/src/features/onboarding/onboarding-page.tsx"],
    status: "matched",
    note: "fazole.fit's onboarding: a welcome screen, then a headed setup page, or the chooser of onboarding/0011 and the way picked there, under a top bar. Web's welcome step is AccountTypeChoice with the same two ways in.",
    allowedDifferences: {
      FadeHeader:
        "fazole.fit's top bar: the back button, or the language picker on the welcome screen, where web draws a ghost back button in the column",
    },
  },
  {
    native: "src/features/onboarding/payments-step.tsx",
    web: [
      "apps/web-app/src/features/onboarding/onboarding-steps/payments-step.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/onboarding/selling-step.tsx",
    web: [
      "apps/web-app/src/features/onboarding/onboarding-steps/selling-step.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Field:
        "the tips switch is native's SwitchRow with its hint under it, as the settings switches",
      FieldContent:
        "the tips switch is native's SwitchRow with its hint under it, as the settings switches",
      FieldDescription:
        "the tips switch is native's SwitchRow with its hint under it, as the settings switches",
      FieldLabel:
        "the tips switch is native's SwitchRow with its hint under it, as the settings switches",
      Switch:
        "the tips switch is native's SwitchRow with its hint under it, as the settings switches",
      SwitchRow: "web's Field with a Switch, label and description",
    },
  },
  {
    native: "src/features/onboarding/starter-pack-section.tsx",
    web: [],
    note: "The starter packs under onboarding's \"Bills\" choice: the product library's packs, then the picked pack's price list (features/shared/starter-pack-prices.tsx) and how many items finishing adds. Starter packs land in Finito first.",
    status: "matched",
    allowedDifferences: {
      Card: "starter packs land in Finito first",
      CardContent: "starter packs land in Finito first",
      ToggleGroup: "starter packs land in Finito first",
      ToggleGroupItem: "starter packs land in Finito first",
    },
  },
  {
    native: "src/features/shared/starter-pack-prices.tsx",
    web: [],
    note: "Finito only: a starter pack's products grouped by library category, each with its picture and a price field, those already in the catalog dimmed without one (onboarding/0017). Shared by onboarding's last step and the catalog editor. Starter packs land in Finito first.",
    status: "matched",
    allowedDifferences: {
      Input: "starter packs land in Finito first",
      VerticalNavTitle: "starter packs land in Finito first",
    },
  },
  {
    native: "src/features/shared/selling-mode-illustrations.tsx",
    web: [
      "apps/web-app/src/features/onboarding/onboarding-steps/selling-mode-illustrations.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/onboarding/restore-sync-page.tsx",
    web: ["apps/web-app/src/features/onboarding/restore-sync-page.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "the relays are a SettingsTileList, a card of its own, headed from above by a Section (design/0005); web titles a card around them",
      CardTitle:
        "the relays are a SettingsTileList, a card of its own, headed from above by a Section (design/0005); web titles a card around them",
      ActivityIndicator:
        "the native page uses React Native's platform spinner while sync is in progress",
    },
  },
  {
    native: "src/features/payment-tip/payment-custom-tip-page.tsx",
    web: ["apps/web-app/src/features/payment-tip/payment-custom-tip-page.tsx"],
    status: "matched",
    allowedDifferences: {
      RouteMessage:
        "web answers an invalid tip link in its route file (_terminal.payment.custom-tip.tsx); native's route renders this page, which does it",
    },
  },
  {
    native: "src/features/payment-tip/payment-tip-page.tsx",
    web: ["apps/web-app/src/features/payment-tip/payment-tip-page.tsx"],
    status: "matched",
    allowedDifferences: {
      ToggleGroup:
        "the presets, custom tip and no tip are drawn by features/shared/tip-choices.tsx, which the tips settings preview too",
      ToggleGroupItem:
        "the presets, custom tip and no tip are drawn by features/shared/tip-choices.tsx, which the tips settings preview too",
      RouteMessage:
        "web answers an invalid tip link in its route file (_terminal.payment.tip.tsx); native's route renders this page, which does it",
    },
  },
  {
    native: "src/features/shared/tip-choices.tsx",
    web: ["apps/web-app/src/features/payment-tip/payment-tip-page.tsx"],
    status: "matched",
    note: "The customer's tip step under its header, out of payment-tip-page.tsx so the tips settings preview draws the same (payment/0036).",
    allowedDifferences: {
      FadeHeader: "the page draws its header; this is what sits under it",
    },
  },
  {
    native: "src/features/payment-tip/payment-staff-tip.tsx",
    web: [],
    status: "matched",
    note: "Finito only for now: the tip step where the staff type the total the customer pays (payment/0036); web still offers only the customer's tip step.",
    allowedDifferences: {
      ToggleGroup:
        "the rounded totals, one tap each, as the customer's presets are",
      ToggleGroupItem: "one rounded total",
    },
  },
  {
    native: "src/features/payment-tip/payment-change-tip-page.tsx",
    web: [],
    status: "matched",
    note: "Finito only: changes the tip of a payment that waits for money (payment/0049); web keeps the field for the cash received.",
    allowedDifferences: {
      FadeHeader: "the screen's header",
      RouteMessage: "an invalid link or a payment that is gone",
    },
  },
  {
    native: "src/features/payment-wait/payment-wait-bolt-card.tsx",
    web: ["apps/web-app/src/features/payment-wait/payment-wait-bolt-card.tsx"],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/payment-wait-qerko-payment-tab.tsx",
    web: [
      "apps/web-app/src/features/payment-wait/payment-wait-qerko-payment-tab.tsx",
      "apps/web-app/src/features/payment-wait/payment-wait-qr-request.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/payment-wait-qerko-tab.tsx",
    web: ["apps/web-app/src/features/payment-wait/payment-wait-qerko-tab.tsx"],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/payment-wait-card-tab.tsx",
    web: ["apps/web-app/src/features/payment-wait/payment-wait-card-tab.tsx"],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/payment-wait-cashu-tab.tsx",
    web: [
      "apps/web-app/src/features/payment-wait/payment-wait-cashu-tab.tsx",
      "apps/web-app/src/features/payment-wait/payment-wait-qr-request.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/payment-wait-lightning-address-tab.tsx",
    web: [
      "apps/web-app/src/features/payment-wait/payment-wait-lightning-address-tab.tsx",
      "apps/web-app/src/features/payment-wait/payment-wait-qr-request.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/payment-wait/payment-wait-iban-tab.tsx",
    web: [
      "apps/web-app/src/features/payment-wait/payment-wait-iban-tab.tsx",
      "apps/web-app/src/features/payment-wait/payment-wait-qr-request.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      ToggleGroup:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
      ToggleGroupItem:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
      Dialog:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
      DialogContent:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
      DialogHeader:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
      DialogTitle:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
      DetailRow:
        'Finito shows the bank QR in the account\'s default format only, with the variable symbol, account and recipient as plain rows and the cancel in a dialog behind "⋯"; web keeps the format switch and the inline copy rows',
    },
  },
  {
    native: "src/features/payment-wait/payment-wait-page.tsx",
    web: [
      "apps/web-app/src/features/payment-wait/payment-wait-page.tsx",
      "apps/web-app/src/features/payment-wait/payment-wait-cash-tab.tsx",
      "apps/web-app/src/features/payment-wait/payment-wait-qr-request.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      TabsContent:
        "web renders a TabsContent per method only as a screen-reader line; native draws the active method's content directly and states it in the prompt",
      SlidingPillTrack:
        "web animates the method pill with motion's layout animation; Finito draws the methods as Activity's tabs, whose kit pill slides to the active one, with its icon and name",
      SlidingPillSegmentContent:
        "web animates the method pill with motion's layout animation; Finito draws the methods as Activity's tabs, whose kit pill slides to the active one, with its icon and name",
      SuccessPanel:
        "Finito's Paid screen is its own file, paid-screen.tsx, which leads with the amount paid (design/0020)",
      Field: noCashReceivedField,
      FieldDescription: noCashReceivedField,
      FieldError: noCashReceivedField,
      FieldLabel: noCashReceivedField,
      Input: noCashReceivedField,
    },
  },
  {
    native: "src/features/payment-wait/paid-screen.tsx",
    web: [],
    note: "Finito's Paid screen (design/0020): web's payment-wait page shows its SuccessPanel, Finito the amount, how it came and the tip, with Back to terminal pinned at the bottom",
    status: "matched",
    allowedDifferences: {
      Button:
        "Back to terminal and the payment detail, which web's SuccessPanel holds as its actions",
    },
  },
  {
    native: "src/features/settings/about/about-page.tsx",
    web: ["apps/web-app/src/features/settings/about/about-page.tsx"],
    status: "matched",
    note: "Native retains Expo-provided version metadata and currently has no bundled animated app icon.",
    allowedDifferences: {
      Image:
        "The animated web app icon is not bundled in the native app; the app name and version remain visible.",
    },
  },
  {
    native: "src/features/settings/about/ota-updates-page.tsx",
    web: [],
    status: "matched",
    note: "Only the APK takes signed OTA updates (ota/0004).",
    allowedDifferences: {
      Alert:
        "Says updates are off in this build, or that the last update did not start.",
      AlertTitle: "The notice's title.",
      AlertDescription: "The notice's detail.",
      Badge: "The running channel.",
      Button: "Check for an update, or install the downloaded one.",
      Card: "The running version.",
      CardContent: "The running version's rows.",
      FadeHeader: "The screen's header; web has no such screen.",
      DetailRow: "The running bundle's identity.",
      OptionToggleGroup: "Select production or edge.",
      VerticalNav: "Share the update report.",
    },
  },
  {
    native: "src/features/settings/about/ota-updates-page.web.tsx",
    web: [],
    status: "matched",
    note: "The PWA updates through its service worker (ota/0004).",
    allowedDifferences: {
      Alert: "Says updates are off in this build.",
      AlertTitle: "The notice's title.",
      FadeHeader: "The screen's header; web has no such screen.",
    },
  },
  {
    native: "src/features/settings/about/terms-page.tsx",
    web: ["apps/web-app/src/features/settings/about/terms-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/settings/access/access-settings-page.tsx",
    web: ["apps/web-app/src/features/settings/access/access-settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Button:
        "Finito adds a device from the last row of the other devices' list, where web has an Add a device button under its device cards",
      Card: "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      CardContent:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      CardDescription:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      CardFooter:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      CardHeader:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      CardTitle:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      Dialog:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      DialogContent:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      DialogDescription:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      DialogFooter:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      DialogHeader:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      DialogTitle:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      Field:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      FieldDescription:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      FieldError:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      FieldGroup:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      FieldLabel:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      Input:
        "Finito's device list (access/0015) is rows that open each device's screen, where web edits devices in cards and dialogs on this page",
      Switch:
        "the PIN lock is a switch row below the list; turning it on opens the wizard's own screen",
      VerticalNav:
        "Finito lists devices and the PIN lock as Settings rows (VerticalNav), each device row opening device-detail-page.tsx",
    },
  },
  {
    native: "src/features/settings/access/account-transfer-source-page.tsx",
    web: [
      "apps/web-app/src/features/settings/account-transfer-source-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      FieldContent:
        "Finito asks for the new device's role as choice cards (access/0015); web keeps its preset and permission checkboxes",
      FieldTitle:
        "Finito asks for the new device's role as choice cards (access/0015); web keeps its preset and permission checkboxes",
      RadioGroup:
        "Finito asks for the new device's role as choice cards (access/0015); web keeps its preset and permission checkboxes",
      RadioGroupItem:
        "Finito asks for the new device's role as choice cards (access/0015); web keeps its preset and permission checkboxes",
    },
  },
  {
    native: "src/features/settings/access/device-role.tsx",
    web: ["apps/web-app/src/features/settings/access/permissions-fields.tsx"],
    status: "matched",
    allowedDifferences: {
      Checkbox:
        "this file holds only the role select (web's preset select); the permissions themselves are edited on the device's screen (device-detail-page.tsx)",
      Field:
        "this file holds only the role select (web's preset select); the permissions themselves are edited on the device's screen (device-detail-page.tsx)",
      FieldDescription:
        "this file holds only the role select (web's preset select); the permissions themselves are edited on the device's screen (device-detail-page.tsx)",
      FieldGroup:
        "this file holds only the role select (web's preset select); the permissions themselves are edited on the device's screen (device-detail-page.tsx)",
      FieldLabel:
        "this file holds only the role select (web's preset select); the permissions themselves are edited on the device's screen (device-detail-page.tsx)",
    },
  },
  {
    native: "src/features/settings/access/device-parts.tsx",
    web: ["apps/web-app/src/features/settings/access/access-settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      Card: "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      CardContent:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      CardDescription:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      CardFooter:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      CardHeader:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      CardTitle:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      Dialog:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      DialogContent:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      DialogDescription:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      DialogHeader:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      DialogTitle:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      FadeHeader:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      FieldDescription:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      FieldError:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      FieldGroup:
        "native-only helpers of the Devices screens: the role tile, the blocked-device alert and the rename form; web draws the page around them in this file",
      Alert:
        "web shows a blocked device by its badge only; Finito names it in an alert with its unblock at the top of the list and on its screen",
      AlertAction:
        "web shows a blocked device by its badge only; Finito names it in an alert with its unblock at the top of the list and on its screen",
      AlertDescription:
        "web shows a blocked device by its badge only; Finito names it in an alert with its unblock at the top of the list and on its screen",
      AlertTitle:
        "web shows a blocked device by its badge only; Finito names it in an alert with its unblock at the top of the list and on its screen",
    },
  },
  {
    native: "src/features/settings/access/device-detail-page.tsx",
    web: [
      "apps/web-app/src/features/settings/access/access-settings-page.tsx",
      "apps/web-app/src/features/settings/access/permissions-fields.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardDescription:
        "design/0005: the role and the permissions are blocks under section headings, the permissions' description their footnote, not card headers",
      CardHeader:
        "design/0005: the role and the permissions are blocks under section headings, the permissions' description their footnote, not card headers",
      CardTitle:
        "design/0005: the role and the permissions are blocks under section headings, the permissions' description their footnote, not card headers",
      CardFooter:
        "native-only screen: web edits a device in dialogs on its list, Finito on the device's own screen (access/0015), which saves each change at once and has no save footer",
      DialogDescription:
        "native-only screen: web edits a device in dialogs on its list, Finito on the device's own screen (access/0015), which saves each change at once and has no save footer",
      FieldError:
        "native-only screen: web edits a device in dialogs on its list, Finito on the device's own screen (access/0015), which saves each change at once and has no save footer",
      FieldGroup:
        "native-only screen: web edits a device in dialogs on its list, Finito on the device's own screen (access/0015), which saves each change at once and has no save footer",
      DialogFooter:
        "the rename dialog's field and footer are RenameForm in device-parts.tsx",
      Input:
        "the rename dialog's field and footer are RenameForm in device-parts.tsx",
      Checkbox:
        "each permission is a SwitchRow saved at once, where web ticks checkboxes in a dialog and saves them together",
      Select:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      SelectContent:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      SelectItem:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      SelectTrigger:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      SelectValue:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      RadioGroup:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      RadioGroupItem:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      FieldContent:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      FieldTitle:
        "the role is picked from choice cards with their descriptions (access/0015), where web picks a preset from a select",
      Alert:
        "the Owner warning is the kit's destructive Alert, where web draws a local Warning box",
      AlertDescription:
        "the Owner warning is the kit's destructive Alert, where web draws a local Warning box",
      NotFoundCard:
        "a device removed meanwhile leaves its screen showing that it is gone; web has no device screen",
    },
  },
  {
    native: "src/features/settings/access/change-pin-page.tsx",
    web: ["apps/web-app/src/features/settings/access/access-settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "the web file contains the full access page; native draws device badges on the device list",
      CardTitle:
        "the screen's header names the PIN change, so its one card needs no title",
      Dialog:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogContent:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogDescription:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogFooter:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogHeader:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogTitle:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      Field:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldDescription:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldError:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldGroup:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldLabel:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      Input:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
    },
  },
  {
    native: "src/features/settings/access/turn-on-page.tsx",
    web: ["apps/web-app/src/features/settings/access/access-settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Dialog:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogContent:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogDescription:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogFooter:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogHeader:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      DialogTitle:
        "the web file contains the full access page; native keeps device editors in device-detail-page.tsx",
      Field:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldDescription:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldError:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldGroup:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      FieldLabel:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      Input:
        "the web file contains the full access page; native extracts the PIN fields to new-pin-fields.tsx",
      Alert:
        "Finito's wizard says in a note why a device may be missing (access/0015); web says it in the step's description",
      AlertDescription:
        "Finito's wizard says in a note why a device may be missing (access/0015); web says it in the step's description",
      Stepper:
        "Finito's wizard is its own screen and counts its two steps with a Stepper (access/0015); web's is inline cards",
      StepperIndicator:
        "Finito's wizard is its own screen and counts its two steps with a Stepper (access/0015); web's is inline cards",
      StepperItem:
        "Finito's wizard is its own screen and counts its two steps with a Stepper (access/0015); web's is inline cards",
      StepperNav:
        "Finito's wizard is its own screen and counts its two steps with a Stepper (access/0015); web's is inline cards",
      StepperSeparator:
        "Finito's wizard is its own screen and counts its two steps with a Stepper (access/0015); web's is inline cards",
    },
  },
  {
    native: "src/features/settings/access/new-pin-fields.tsx",
    web: ["apps/web-app/src/features/settings/access/access-settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "the web file contains the full access page; native keeps device badges in device-parts.tsx",
      Button:
        "the web file contains the full access page; native keeps PIN actions in parent cards",
      Card: "the web file contains the full access page; native keeps PIN fields inside parent cards",
      CardContent:
        "the web file contains the full access page; native keeps PIN fields inside parent cards",
      CardDescription:
        "the web file contains the full access page; native keeps PIN fields inside parent cards",
      CardFooter:
        "the web file contains the full access page; native keeps PIN fields inside parent cards",
      CardHeader:
        "the web file contains the full access page; native keeps PIN fields inside parent cards",
      CardTitle:
        "the web file contains the full access page; native keeps PIN fields inside parent cards",
      Checkbox:
        "the web file contains the full access page; native keeps permission checkboxes in device-item.tsx",
      Dialog:
        "the web file contains the full access page; native keeps device dialogs in device-item.tsx",
      DialogContent:
        "the web file contains the full access page; native keeps device dialogs in device-item.tsx",
      DialogDescription:
        "the web file contains the full access page; native keeps device dialogs in device-item.tsx",
      DialogFooter:
        "the web file contains the full access page; native keeps device dialogs in device-item.tsx",
      DialogHeader:
        "the web file contains the full access page; native keeps device dialogs in device-item.tsx",
      DialogTitle:
        "the web file contains the full access page; native keeps device dialogs in device-item.tsx",
      FadeHeader:
        "the web page owns its route header; this native child renders only PIN fields",
      Select:
        "the web file contains the full access page; native keeps device presets in device-parts.tsx",
      SelectContent:
        "the web file contains the full access page; native keeps device presets in device-parts.tsx",
      SelectItem:
        "the web file contains the full access page; native keeps device presets in device-parts.tsx",
      SelectTrigger:
        "the web file contains the full access page; native keeps device presets in device-parts.tsx",
      SelectValue:
        "the web file contains the full access page; native keeps device presets in device-parts.tsx",
    },
  },
  {
    native: "src/features/settings/account-avatar.tsx",
    web: ["apps/web-app/src/features/settings/profile/profile-avatar.tsx"],
    status: "matched",
    note: "Web's ProfileAvatar under profile/; native's sits at the settings root because the profile card, the profile editor and the accounts list all draw it.",
  },
  {
    native: "src/features/settings/accounts/open-account-page.tsx",
    web: ["apps/web-app/src/features/settings/accounts/open-account-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/settings/accounts/accounts-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/accounts/accounts-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      VerticalNav:
        "web draws the account rows as a real list (e2e reads its items) with the add row as a VerticalNavRow below; native draws them all as one VerticalNav",
      VerticalNavRow:
        "web draws the account rows as a real list (e2e reads its items) with the add row as a VerticalNavRow below; native draws them all as one VerticalNav",
    },
    note: "Both apps name and picture each account row by the business's Nostr profile: the active account's from its profile query, the others' from what their device row last remembered. Both add an account by opening onboarding's welcome in a new, empty account (account/0011).",
  },
  {
    native: "src/features/settings/assistant/assistant-chat-page.tsx",
    web: [
      "apps/web-app/src/features/settings/assistant/assistant-chat-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "The web ChatLayout renders the same page header internally; native places FadeHeader directly in Screen.",
    },
    note: "Web ChatScrollArea's follow-while-reading and jump-to-latest behavior is Screen's followKey mode on native.",
  },
  {
    native: "src/features/settings/debug-console/cashu-shard-debug-card.tsx",
    web: [
      "apps/web-app/src/features/settings/debug-console/cashu-shard-debug-card.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Skeleton:
        "the snapshot's lines while the shard store starts and the snapshot loads, where web renders nothing",
      CardHeader:
        "Finito heads the block with a Section above its card (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card (design/0005)",
    },
  },
  {
    native: "src/features/settings/debug-console/debug-console-filters.tsx",
    web: [
      "apps/web-app/src/features/settings/debug-console/debug-console-filters.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Toggle:
        "the source chips: the kit has no Toggle, so each chip is a small outline Button",
      Button:
        "the source chips, which web draws as Toggles; a pressed chip takes a selected ToggleGroupItem's fill",
    },
  },
  {
    native: "src/features/settings/debug-console/debug-console-page.tsx",
    web: [
      "apps/web-app/src/features/settings/debug-console/debug-console-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Label:
        "the payload switch's caption: the kit's Switch takes its name as aria-label, so the caption is plain Text",
      CardHeader:
        "Finito heads the block with a Section above its card (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card (design/0005)",
      CardAction:
        "the line counter is the action on the Section heading's line (design/0005)",
    },
  },
  {
    native: "src/features/settings/demo-data/demo-data-page.tsx",
    web: ["apps/web-app/src/features/settings/demo-data/demo-data-page.tsx"],
    status: "matched",
    note: "Creating the demo account deletes nothing, so its confirm and button are plain where web's are destructive.",
  },
  {
    native:
      "src/features/settings/document-numbering/document-numbering-page.tsx",
    web: [],
    note: "Finito only: the next number this device gives, its parts, the account's one format and the series of the account's devices (device/0001, tax-document/0026, settings/0011); the web app numbers under a code too, with no screen for it.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "a screen of its own, reached from Receipts",
      VerticalNav: "the series of the account's devices",
      Card: "the next number, and the document number format",
      CardContent: "the next number, and the document number format",
      FieldGroup: "the document number format",
      FieldDescription: "how many documents the digits allow",
      Field: "when a new series starts, and the year in the number",
      FieldLabel: "when a new series starts, and the year in the number",
      FieldTitle: "the digits of the serial",
      ToggleGroup: "when a new series starts, and the year in the number",
      ToggleGroupItem: "when a new series starts, and the year in the number",
      Button:
        "the digits' stepper, and saving or discarding the drafted format",
      Badge: "the next number of a drafted format not saved yet",
    },
  },
  {
    native: "src/features/settings/donations/donation-history.tsx",
    web: ["apps/web-app/src/features/settings/donations/donation-history.tsx"],
    status: "matched",
    note: "Native keeps its explicit load-more control; web loads pages as the history scrolls. The empty history is the shared EmptyState.",
    allowedDifferences: {
      Alert:
        "a failed load is a destructive Alert with a retry in Finito's settings; web draws the message and the retry button bare",
      AlertAction:
        "a failed load is a destructive Alert with a retry in Finito's settings; web draws the message and the retry button bare",
      AlertDescription:
        "a failed load is a destructive Alert with a retry in Finito's settings; web draws the message and the retry button bare",
    },
  },
  {
    native:
      "src/features/settings/donations/donations-invoice-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/donations/donations-invoice-settings-page.tsx",
    ],
    status: "matched",
    note: "The screen is titled Donations, so the card's Lightning invoice title does not repeat it.",
    allowedDifferences: {
      CopyableQrCode:
        "Native retains the donation-specific copy button and toast messages below the QR, while web copies by tapping the QR itself.",
      Alert:
        "a failed verification is a destructive Alert in Finito's settings; web draws it as text",
      AlertDescription:
        "a failed verification is a destructive Alert in Finito's settings; web draws it as text",
      CardFooter:
        "Open in wallet is the screen's main action, a full-width lg button below the card in Finito's settings",
    },
  },
  {
    native: "src/features/settings/donations/donations-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/donations/donations-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Alert:
        "a failed load or invoice is a destructive Alert in Finito's settings; web draws it as destructive text",
      AlertDescription:
        "a failed load or invoice is a destructive Alert in Finito's settings; web draws it as destructive text",
      CardFooter:
        "Create invoice is the card's action, in its footer in Finito's settings; web puts it at the end of the form",
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/settings/eet/eet-certificate-transfer-page.tsx",
    web: [],
    note: "Finito only: EET is set up on one page from what is stored, with the certificate, its transfer from another device and the guidance through the tax administration's portal on screens of their own; web keeps its settings page, which sets the same rows.",
    allowedDifferences: {
      FadeHeader: "the transfer's screen, titled From another device",
      Alert: "the one block a stopped transfer shows, with its reason",
      AlertTitle: "that block's title, Sending stopped",
      AlertDescription: "the reason the transfer stopped",
      AlertAction: "Start over",
      Button: "Scan QR code, Cancel and Start over",
      ScanCodeScanner: "the camera reading the other device's QR",
    },
    status: "matched",
  },
  {
    native: "src/features/settings/eet/eet-help-guides.tsx",
    web: [],
    note: "Finito only: EET is set up on one page from what is stored, with the certificate, its transfer from another device and the guidance through the tax administration's portal on screens of their own; web keeps its settings page, which sets the same rows.",
    allowedDifferences: {
      Alert:
        "the portal's notes: the wait for activation, a missing button, the e-mail that cannot be added later, the download for later, that only the phone gets the certificate",
      AlertDescription: "those notes' text",
      AlertTitle: "the missing button's note",
      Button: "Open the portal, Copy a value, the details on eet.gov.cz",
      Card: "the portal's row, a click path's steps and what the setup takes",
      CardContent:
        "the portal's row, a click path's steps and what the setup takes",
    },
    status: "matched",
  },
  {
    native: "src/features/settings/eet/eet-help-page.tsx",
    web: [],
    note: "Finito only: EET is set up on one page from what is stored, with the certificate, its transfer from another device and the guidance through the tax administration's portal on screens of their own; web keeps its settings page, which sets the same rows.",
    allowedDifferences: {
      FadeHeader: "the help's and each article's title",
      VerticalNav: "the help's topics, the steps to start with numbered",
      Button:
        "the way to the transfer and the trial, at the end of their articles",
    },
    status: "matched",
  },
  {
    native: "src/features/settings/eet/eet-certificate-page.tsx",
    web: [],
    note: "Finito only: EET is set up on one page from what is stored, with the certificate, its transfer from another device and the guidance through the tax administration's portal on screens of their own; web keeps its settings page, which sets the same rows.",
    allowedDifferences: {
      FadeHeader: "the certificate's screen, titled Certificate",
      Button:
        "this device or another, the quiet help and trial links, Change and Paste, Load, Save and Choose a different file",
      Field: "the picked file and its password",
      FieldGroup: "the picked file and its password",
      FieldLabel: "the picked file and its password",
      FieldError: "a failure at the file or at the password it is about",
      FieldDescription: "that a pasted password is cleared once stored",
      Input: "the certificate's password",
      VerticalNav:
        "what the certificate read says about itself, under the one it replaces",
    },
    status: "matched",
  },
  {
    native: "src/features/settings/eet/eet-official-test-certificates.tsx",
    web: ["apps/web-app/src/features/settings/eet/eet-certificate-card.tsx"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "Certificate file/password fields and the test-certificate badge are siblings within the native parent card, not part of this official-certificate list.",
      Card: "The native certificate card wraps this official-certificate list in the parent EET settings page.",
      Skeleton:
        "native holds one certificate tile's place while the list is fetched; web says it is loading in text",
      CardContent:
        "The native certificate card wraps this official-certificate list in the parent EET settings page.",
      CardDescription:
        "The native certificate card header is rendered by the parent EET settings page.",
      CardHeader:
        "The native certificate card header is rendered by the parent EET settings page.",
      CardTitle:
        "The native certificate card header is rendered by the parent EET settings page.",
      Field:
        "The native certificate file/password fields are in the sibling EetCertificateImport component.",
      FieldDescription:
        "The native certificate file/password fields are in the sibling EetCertificateImport component.",
      FieldError:
        "The native certificate file/password fields are in the sibling EetCertificateImport component.",
      FieldGroup:
        "The native certificate file/password fields are in the sibling EetCertificateImport component.",
      FieldLabel:
        "The native certificate file/password fields are in the sibling EetCertificateImport component.",
      Input:
        "The native certificate file/password fields are in the sibling EetCertificateImport component.",
    },
  },
  {
    native: "src/features/settings/eet/eet-advanced-page.tsx",
    web: [
      "apps/web-app/src/features/settings/eet/eet-settings-page.tsx",
      "apps/web-app/src/features/shared/forms/inline-edit-toggle-group.tsx",
    ],
    note: "Finito only as a screen: web shows the environment and the test messages on its EET settings page; Finito opens which payments are reported, the environment with the trial's tools and the log behind a row (eet/0034), since a merchant rarely needs them once reporting runs.",
    status: "matched",
    allowedDifferences: {
      Button:
        "the way to Receipts from a method whose payments get no document",
      VerticalNav: "the EET log's row (eet/0017), which web does not have",
      CardHeader:
        "Finito heads each block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads each block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads each block with a Section above its card, the description its footnote (design/0005)",
      FieldGroup:
        "web's group is its reporting card, which stays on Finito's overview",
      FieldLabel:
        "Web's environment label is visually hidden; the native environment choices already announce each option and do not repeat the section title.",
      FieldDescription:
        "the environment's description is the section's footnote",
      OptionToggleGroup:
        "Finito chooses the environment on a segmented control, what the chosen one means in the section's footnote",
      Tabs: "the environment's segmented control, live or the trial",
      TabsList: "the environment's segmented control, live or the trial",
      TabsTrigger: "the environment's segmented control, live or the trial",
    },
  },
  {
    native: "src/features/settings/eet/eet-attempt-page.tsx",
    web: [],
    note: "Finito only: the EET request log (eet/0017) has its screens in this app alone; the web app writes the log but has no screen for it.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the request's title with Back",
      ListSkeleton: "the request while it loads",
      NotFoundCard: "a request this device does not keep, or an invalid id",
      Card: "the state card, and the cards of the progress, the sale sent, the request and the response, each headed by a Section above it (design/0005)",
      CardContent: "those cards' rows",
      DetailRow: "the POK, the progress's and the sale's rows",
      Alert: "the note that a request with no answer read may have reached EET",
      AlertDescription: "that note's text",
      VerticalNav:
        "the payment, the refund, and the attempts before and after it",
    },
  },
  {
    native: "src/features/shared/eet-xml-section.tsx",
    web: [],
    note: "Finito only: an EET request's or response's XML, on the log's detail (eet/0017) and a sale's (eet/0033).",
    status: "matched",
    allowedDifferences: {
      Card: "the message's card under its Section heading (design/0005)",
      CardContent: "that card's body",
      Collapsible: "the XML, folded until opened",
      CollapsibleTrigger: "the XML's size, which opens it",
      CollapsibleContent: "the XML laid out for reading",
      Button: "Copy and Share of the exact XML",
    },
  },
  {
    native: "src/features/activity/eet-report-detail-page.tsx",
    web: [],
    note: "Finito only: what one sale or reversal sent to EET and got back, beside the list of them (eet/0033).",
    status: "matched",
    allowedDifferences: {
      ListSkeleton: "the sale, and its last request, while they load",
      NotFoundCard: "a sale this device does not hold, or an invalid id",
      Card: "the card of the reported data under its Section heading (design/0005)",
      CardContent: "that card's rows",
      DetailRow: "the reported data's rows",
      VerticalNav: "the payment, and the requests that carried the sale",
    },
  },
  {
    native: "src/features/settings/eet/eet-log-export-dialog.tsx",
    web: [],
    note: "Finito only: the EET request log (eet/0017) has its screens in this app alone; the web app writes the log but has no screen for it.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the CSV export's sheet",
      DialogContent: "the period, the count, the XML switch and the file name",
      DialogHeader: "the sheet's title",
      DialogTitle: "Export to CSV",
      FieldGroup: "the export's rows",
      DetailRow: "the period, the count and the file name",
      DialogFooter: "Cancel and Export",
      Button: "Cancel and Export",
    },
  },
  {
    native: "src/features/settings/eet/eet-log-page.tsx",
    web: [],
    note: "Finito only: the EET request log (eet/0017) has its screens in this app alone; the web app writes the log but has no screen for it.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the log's title with Back and the CSV export",
      Button: "the CSV export and the payment filter's chip",
      VerticalNav:
        "a day's requests, headed by the day above the card (design/0005), or the empty period",
      ListSkeleton: "the next page while it loads",
    },
  },
  {
    native: "src/features/shared/method-policy-section.tsx",
    web: [],
    note: "Finito only: the document and EET policies per payment-method group that Receipts and EET show (settings/0013); web has neither policy.",
    allowedDifferences: {
      Field: "Finito only, no web counterpart (see note).",
      FieldContent: "Finito only, no web counterpart (see note).",
      FieldDescription: "Finito only, no web counterpart (see note).",
      FieldLabel: "Finito only, no web counterpart (see note).",
      FieldTitle: "Finito only, no web counterpart (see note).",
      RadioGroup: "Finito only, no web counterpart (see note).",
      RadioGroupItem: "Finito only, no web counterpart (see note).",
      RadioGroupItemCardPanel: "Finito only, no web counterpart (see note).",
      Separator: "Finito only, no web counterpart (see note).",
    },
    status: "matched",
  },
  {
    native: "src/features/settings/eet/eet-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/eet/eet-settings-page.tsx",
      "apps/web-app/src/features/settings/eet/eet-certificate-card.tsx",
      "apps/web-app/src/features/shared/forms/inline-edit-switch.tsx",
      "apps/web-app/src/features/shared/forms/inline-edit-toggle-group.tsx",
    ],
    note: "Finito's EET settings are one page that is the setup and the overview at once (eet/0034), with one status block (eet/0028); web keeps its cards and lists the unconfirmed sales in one of them.",
    status: "matched",
    allowedDifferences: {
      Badge:
        "Finito writes a test certificate as the row's value, as its validity",
      AlertTitle: "Finito's titled alert is its status (eet-status-block.tsx)",
      Button:
        "Finito's header and the heading over the number and the certificate open the EET help; web's certificate card imports in place.",
      AlertAction:
        "Finito's status block carries the one action it asks for: a new certificate, the number to fix, the merchant's own certificate after a trial, the sales still waiting for EET (eet/0033).",
      Card: "Finito draws the settings as one list of rows (SettingsTileList), headed by no card (design/0005).",
      CardContent:
        "Finito draws the settings as one list of rows (SettingsTileList), headed by no card (design/0005).",
      FieldGroup:
        "Finito's switch, number and certificate are rows of one SettingsTileList rather than a field group.",
      Separator:
        "Finito's rows are split by the list's own rules (SettingsTileList).",
      VerticalNav:
        "Finito moves which payments are reported, the environment, the trial's tools and the log to an Advanced screen of their own (eet-advanced-page.tsx, eet/0034) and the sales for EET to theirs (eet/0033), behind rows of one list.",
      VerticalNavRow:
        "Finito's certificate row opens the certificate's screen (eet-certificate-page.tsx), web's certificate card imports in place; another row says that not every payment is reported (eet/0034).",
      CardHeader:
        "Finito heads each block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads each block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads each block with a Section above its card, the description its footnote (design/0005)",
      Field:
        "Finito chooses the environment on its Advanced screen (eet-advanced-page.tsx), off the overview.",
      OptionToggleGroup:
        "Finito chooses the environment on its Advanced screen (eet-advanced-page.tsx), off the overview.",
      FieldDescription:
        "The tip choice's explanation is drawn by EetTipOwnerChoice.",
      FieldLabel:
        "The native InlineEditField child renders its label internally; the environment's hidden label went with the environment to eet-advanced-page.tsx.",
      Switch:
        "The reporting switch is native's SwitchRow (label, its description under it, the switch trailing), as every settings switch; web draws a horizontal Field around a Switch.",
      FieldContent:
        "The reporting switch is native's SwitchRow, which lays out its own label and description; web wraps them in FieldContent.",
      FieldError:
        "The native InlineEditField child renders its validation error internally; the web source inlines that part of the field.",
      Input:
        "The native InlineEditField child renders its input internally; the web source inlines that part of the field.",
    },
  },
  {
    native: "src/features/settings/eet/eet-status-block.tsx",
    web: [],
    note: "Finito only: how EET is doing, at the head of the EET page's first card (eet/0034); web has no status.",
    status: "matched",
    allowedDifferences: {
      Alert: "the state's tinted block with its icon",
      AlertTitle: "the state",
      AlertDescription: "what it means",
      AlertAction: "its one action at most",
      Button: "that action",
    },
  },
  {
    native: "src/features/settings/eet/eet-connection-row.tsx",
    web: ["apps/web-app/src/features/settings/eet/eet-test-card.tsx"],
    note: "Finito's connection test is a row of the EET page (eet/0034), its raw messages in the EET log; the test sale is eet-test-sale.tsx.",
    status: "matched",
    allowedDifferences: {
      Card: "Finito's test is a row of a SettingsTileList, which draws the card",
      CardHeader:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      CardTitle:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      CardDescription:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      CardContent:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      Collapsible:
        "Finito links the message in its EET log instead of showing it raw",
      CollapsibleTrigger:
        "Finito links the message in its EET log instead of showing it raw",
      CollapsibleContent:
        "Finito links the message in its EET log instead of showing it raw",
    },
  },
  {
    native: "src/features/settings/eet/eet-test-sale.tsx",
    web: ["apps/web-app/src/features/settings/eet/eet-test-card.tsx"],
    note: "Finito's test sale is a row of the trial's tools under Advanced (eet/0034); the connection test is eet-connection-row.tsx.",
    status: "matched",
    allowedDifferences: {
      Card: "Finito's test is a row of a SettingsTileList, which draws the card",
      CardHeader:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      CardTitle:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      CardDescription:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      CardContent:
        "Finito's test is a row of a SettingsTileList, which draws the card",
      Collapsible:
        "Finito links the message in its EET log instead of showing it raw",
      CollapsibleTrigger:
        "Finito links the message in its EET log instead of showing it raw",
      CollapsibleContent:
        "Finito links the message in its EET log instead of showing it raw",
    },
  },
  {
    native: "src/features/settings/eet/eet-tip-owner-choice.tsx",
    web: [
      "apps/web-app/src/features/shared/forms/inline-edit-toggle-group.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Field:
        "Finito heads the choice with a Section, the explanation its footnote (design/0005)",
      FieldLabel:
        "Finito heads the choice with a Section, the explanation its footnote (design/0005)",
      FieldDescription:
        "Finito shows what the choice does as the Section's footnote, the rest under the (i)",
      OptionToggleGroup:
        "Finito picks whose the tips are on a segmented control (eet/0034), what it does under it",
      Tabs: "the tip owner's segmented control, the business or the employees",
      TabsList:
        "the tip owner's segmented control, the business or the employees",
      TabsTrigger:
        "the tip owner's segmented control, the business or the employees",
      Button: "the (i) beside the heading that adds what the law says",
    },
  },
  {
    native: "src/features/settings/evolu-export/evolu-export-page.tsx",
    web: [
      "apps/web-app/src/features/settings/evolu-export/evolu-export-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Alert:
        "the sensitive-data warning, which web draws as a card with a red icon, and the outcome in the export card, which web reports as a toast plus a status card",
      AlertTitle: "the warning's title and the failed export's message",
      AlertDescription:
        "the warning's description and bullets, and the share-sheet hand-off note",
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/settings/fio-plugin/fio-plugin-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/fio-plugin/fio-plugin-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      Alert:
        "the wrong-bank warning when the fiat bank account is not at Fio banka, as MONETA's screen warns for its bank; web shows it only in the IBAN screen's plugin row",
      AlertDescription: "the wrong-bank warning's text",
      Badge:
        "web's per-token Active badge, drawn by web's token list; native's fio-token-list.tsx drops it because every saved token is active",
      Button:
        "rendered by the sibling fio-token-form.tsx and fio-token-list.tsx",
      Field:
        "the active toggle is native's SwitchRow (label, description, the switch trailing), as every settings switch; web saves the same flag through InlineEditCheckbox in a Field. The token field is in the sibling fio-token-form.tsx",
      FieldDescription:
        "the active toggle's description is drawn by SwitchRow; the token field's is in the sibling fio-token-form.tsx",
      FieldLabel:
        "the active toggle's label is drawn by SwitchRow; the token field's is in the sibling fio-token-form.tsx",
      FieldError: "rendered by the sibling fio-token-form.tsx",
      PasswordTextarea: "rendered by the sibling fio-token-form.tsx",
    },
  },
  {
    native:
      "src/features/settings/moneta-plugin/moneta-plugin-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/moneta-plugin/moneta-plugin-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "web's connect card gets its description through SettingsFormCard, a web wrapper the kit has no counterpart of; native draws the same card from Card parts, as fio-token-form.tsx does",
      DetailRow:
        "the connected account and token are DetailRows, as every native label/value pair; web lays them out with its own rows",
    },
  },
  {
    native: "src/features/settings/fio-plugin/fio-token-form.tsx",
    web: [
      "apps/web-app/src/features/settings/fio-plugin/fio-plugin-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      Badge:
        "web's per-token Active badge; native's fio-token-list.tsx drops it because every saved token is active",
      CardFooter:
        "a card's action sits right-aligned in its footer on every native settings card; web's SettingsFormCard places the Add token submit itself",
      FadeHeader: "rendered by the parent fio-plugin-settings-page.tsx",
    },
  },
  {
    native: "src/features/settings/fio-plugin/fio-token-list.tsx",
    web: [
      "apps/web-app/src/features/settings/fio-plugin/fio-plugin-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      Badge:
        "web marks every token Active, the same on every row, so it says nothing; native's token rows are SettingsTiles (not a kit component) with only the labelled remove, and an empty list is EmptyState",
      FadeHeader: "rendered by the parent fio-plugin-settings-page.tsx",
      Field: "rendered by the sibling fio-token-form.tsx",
      FieldDescription: "rendered by the sibling fio-token-form.tsx",
      FieldError: "rendered by the sibling fio-token-form.tsx",
      FieldGroup: "rendered by the sibling fio-token-form.tsx",
      FieldLabel: "rendered by the sibling fio-token-form.tsx",
      PasswordTextarea: "rendered by the sibling fio-token-form.tsx",
    },
  },
  {
    native: "src/features/catalog/items/edit-item-page.tsx",
    web: ["apps/web-app/src/features/catalog/items/item-form-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Card: "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      CardContent:
        "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      CardDescription:
        "the sections need no Details card description: the dialog's title and the section headings say what the fields are",
      CardHeader:
        "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      CardTitle:
        "no Details card: the staff and codes sections are headed by a Section above their cards (ItemFormSection, design/0005)",
      FieldGroup:
        "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      FieldError:
        "native auto-saving InlineEditField components own the validation messages; the web source also includes create-form FieldError parts",
      FieldContent:
        "the web source also includes the create form, whose Discount switch's label sits in FieldContent; an existing item's sign is not edited (catalog/0002)",
      Input:
        "native auto-saving InlineEditField components own their inputs; the web source also includes create-form Input parts",
      ScanCodeScanner:
        "native renders the camera inline after the scan-code field instead of inside a modal",
      ScanCodeScannerDialog:
        "web wraps the scanner in a dialog; native renders it inline after the scan-code field",
      Switch:
        "the web source also includes the create form's Discount switch; an existing item's sign is not edited (catalog/0002)",
    },
  },
  {
    native: "src/features/catalog/items/catalog-editor-page.tsx",
    web: ["apps/web-app/src/features/catalog/items/items-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Button:
        "the header's ⋯ opening the editor's menu, in place of web's Add item (catalog/0010)",
      DropdownMenu:
        "the header's menu: Add a discount, Item with all fields (catalog/0010) and Starter pack (catalog/0011)",
      DropdownMenuContent: "the header's menu (catalog/0010)",
      DropdownMenuItem:
        "Add a discount, Item with all fields (catalog/0010) and Starter pack (catalog/0011), each with a second line saying what it is for",
      DropdownMenuSeparator:
        "sets Starter pack apart from the full form's two entries in the header's menu",
      DropdownMenuTrigger: "the header's ⋯ (catalog/0010)",
      FadeHeader:
        "web's CatalogListPage draws the header around the list; the editor draws its own with its menu",
      Card: "an empty catalog's starter packs (catalog/0011) and Your own categories card with New category (catalog/0010)",
      CardHeader: "an empty catalog's Your own categories card (catalog/0010)",
      CardTitle: "an empty catalog's Your own categories card (catalog/0010)",
      CardDescription:
        "an empty catalog's explanation and the hint at the header's menu (catalog/0010)",
      CardContent: "an empty catalog's New category field (catalog/0010)",
      FieldSeparator:
        "an empty catalog's or between the starter packs and Your own categories",
      VerticalNav:
        "the card holding the editor's sections, virtualized in a SectionList as web's CatalogEntityList holds its rows",
      Separator: "the rule above New category at the end of the card",
    },
  },
  {
    native: "src/features/catalog/items/catalog-item-row.tsx",
    web: [],
    note: "Finito only: the catalog editor's rows (catalog/0010), a phone row opening the item's form or a wide window's table row edited in place; the web app keeps its list of items.",
    status: "matched",
    allowedDifferences: {
      VerticalNavRow: "an item on a phone, opening its form",
      Badge:
        "On the keypad, on a keypad tile (payment/0041), and Added, on an item its create row just saved",
      Button:
        "a table row's expand button (maximize-2) opening the item's form over the table",
      Select: "a table cell's and a create row's VAT rate",
      SelectTrigger: "a table cell's and a create row's VAT rate",
      SelectValue: "a table cell's and a create row's VAT rate",
      SelectContent: "the VAT rates",
      SelectGroup: "the VAT rates",
      SelectItem: "each VAT rate",
    },
  },
  {
    native: "src/features/catalog/items/category-section.tsx",
    web: [],
    note: "Finito only: a category's heading in the catalog editor, renamed in place with its menu, and New category (catalog/0010); the web app keeps its categories screen.",
    status: "matched",
    allowedDifferences: {
      Button: "a category's pencil and ⋯",
      DropdownMenu:
        "a category's menu: Rename, Move up, Move down, Delete category",
      DropdownMenuContent: "a category's menu",
      DropdownMenuItem: "Rename, Move up, Move down and Delete category",
      DropdownMenuSeparator: "between the moves and Delete category",
      DropdownMenuTrigger: "a category's ⋯",
      Field: "New category's name",
      FieldError: "an empty name or one over 255 characters",
      Input: "New category's name",
      Separator: "the rule above every section but the first",
      Badge:
        "New, on a category queued library products wait to make (catalog/0011)",
    },
  },
  {
    native: "src/features/catalog/items/new-item-row.tsx",
    web: [],
    note: "Finito only: a section's create row in the catalog editor, a name with library suggestions, a price and a VAT rate (catalog/0010); the web app adds an item in its form.",
    status: "matched",
    allowedDifferences: {
      Input: "the new item's price",
      FieldDescription: "a name the section already has, warned about",
      FieldError:
        "a name over 255 characters, or a price the full form would refuse",
    },
  },
  {
    native: "src/features/catalog/items/library-panel.tsx",
    web: [],
    note: "Finito only: the product library beside the catalog editor on a wide window, its packs, search and products to queue for a price (catalog/0011); the web app has no catalog editor and no library panel.",
    status: "matched",
    allowedDifferences: {
      Button:
        "Discard, while rows wait for a price, each starter pack, and Add the whole category on a library category's heading",
      SearchInput: "the library search",
      VerticalNav:
        "a library category's products, headed by Add the whole category",
    },
  },
  {
    native: "src/features/catalog/items/pending-item-row.tsx",
    web: [],
    note: "Finito only: a library product queued in the catalog editor, waiting for its price (catalog/0011); the web app has no catalog editor.",
    status: "matched",
    allowedDifferences: {
      Badge: "Waiting for a price, beside the product's name",
      Input: "the queued product's price",
      Button: "× dropping the queued product",
      FieldError: "a price the create row would refuse",
    },
  },
  {
    native: "src/features/catalog/items/starter-pack-dialog.tsx",
    web: [],
    note: "Finito only: the catalog editor's price list for a starter pack or a whole library category (catalog/0011, onboarding/0017); starter packs land in Finito first.",
    status: "matched",
    allowedDifferences: {
      Dialog:
        "the price list, a sheet on a phone and a card on a wide window (navigation/0012)",
      DialogContent:
        "the price list, 640 wide on a wide window, its header and footer pinned",
      DialogBody: "the price list's products, the one part that scrolls",
      DialogHeader: "the title and what a price does",
      DialogTitle: "Starter pack, or Add the whole category",
      DialogDescription: "what a typed price does (onboarding/0017)",
      ToggleGroup: "the pack switch",
      ToggleGroupItem: "each starter pack",
      DialogFooter: "Cancel and Add items",
      Button: "Cancel and Add items",
    },
  },
  {
    native: "src/features/catalog/items/item-form-layout.tsx",
    web: [],
    note: "Finito only: the sections and two-field rows its item forms are laid out in, a card each on a phone and flat in the dialog over the catalog editor (navigation/0014); web draws the same fields in one Details card.",
    status: "matched",
    allowedDifferences: {
      Card: "a section of the item form",
      CardContent: "a section's fields",
      FieldGroup: "a section's fields",
    },
  },
  {
    native: "src/features/catalog/items/item-sale-fields.tsx",
    web: ["apps/web-app/src/features/catalog/items/item-sale-fields.tsx"],
    status: "matched",
  },
  {
    native: "src/features/catalog/items/new-item-page.tsx",
    web: ["apps/web-app/src/features/catalog/items/item-form-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Card: "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      CardContent:
        "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      CardDescription:
        "the sections need no Details card description: the dialog's title and the section headings say what the fields are",
      CardHeader:
        "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      CardTitle:
        "no Details card: the staff and codes sections are headed by a Section above their cards (ItemFormSection, design/0005)",
      FieldGroup:
        "Finito lays the form out in sections (ItemFormSection, item-form-layout.tsx): a card each on a phone, drawn flat in the dialog over the catalog editor (navigation/0014), the staff and codes sections headed by a Section above their cards (design/0005); web keeps one Details card",
      ScanCodeScanner:
        "native renders the camera inline after the scan-code field instead of inside a modal",
      ScanCodeScannerDialog:
        "web wraps the scanner in a dialog; native renders it inline after the scan-code field",
    },
  },
  {
    native: "src/features/catalog/items/related-chips.tsx",
    web: [],
    note: "Finito only: Add also, the related products of a library item saved in the catalog editor, as chips under its section's create row that queue them for a price (catalog/0012); the web app has no catalog editor.",
    status: "matched",
    allowedDifferences: {
      Button: "a chip per related product, and × dismissing them",
    },
  },
  {
    native: "src/features/catalog/items/scan-code-button.tsx",
    web: ["apps/web-app/src/features/catalog/items/item-form-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Card: "The mapped web source is the full item form; this native row covers only its scan button.",
      CardContent:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      CardDescription:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      CardHeader:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      CardTitle:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      FadeHeader:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      Field:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      FieldDescription:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      FieldError:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      FieldGroup:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      FieldLabel:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      Input:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      ScanCodeScannerDialog:
        "Scanner layout belongs to the item-form rows, which document the web dialog and native inline scanner difference.",
      Select:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      SelectContent:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      SelectGroup:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      SelectItem:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      SelectTrigger:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      SelectValue:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      FieldContent:
        "The mapped web source is the full item form; this native row covers only its scan button.",
      Switch:
        "The mapped web source is the full item form; this native row covers only its scan button.",
    },
  },
  {
    native: "src/features/settings/language/language-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/language/language-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/settings/card-closure/card-closure-detail-page.tsx",
    web: [],
    note: "Finito only: one recorded closure of the SwitchioPay batch, which web does not close (payment/0008, access/0011).",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Closure detail",
      NotFoundCard: "an id that matches no closure",
      Card: "the closure's totals",
      CardHeader: "the card's title and when the closure was recorded",
      CardTitle: "the card's title",
      CardDescription: "when the closure was recorded",
      CardContent: "the card's body",
      DetailRow:
        "the counts and amounts of payments, refunds and adjustments, then the terminal, batch, shift and terminal time",
      Separator: "the totals apart from where and when the batch was closed",
    },
  },
  {
    native: "src/features/settings/card-closure/card-closure-page.tsx",
    web: [],
    note: "Finito only: closing the SwitchioPay batch needs the Expo module's closure intent, which web's Capacitor bridge does not have (payment/0008, access/0011).",
    status: "matched",
    allowedDifferences: {
      VerticalNavShell:
        "the terminals' last closures are rows of a VerticalNavShell, a card of its own under the Section heading (design/0005)",
      FadeHeader: "the screen's title, Terminal closures",
      Card: "one card each for this terminal, the result, the business's terminals and the history",
      CardHeader: "each card's title and description",
      CardTitle: "each card's title",
      CardDescription:
        "what the closure does, when the shown result was recorded, and that another phone's terminal cannot be closed from here",
      CardContent: "each card's body",
      Alert:
        "SwitchioPay missing on this device, and an unknown outcome that stays on screen until staff checks SwitchioPay",
      AlertDescription:
        "the missing-SwitchioPay warning and the unknown outcome's message",
      Button: "the one action, Close the batch",
      CardFooter: "this terminal's card action, Close the batch",
      Skeleton: "the history's next page while it loads",
      Badge: "whether each terminal was closed today",
      VerticalNavTitle:
        "the history card's heading, drawn above its rows in the one virtualized list",
      VerticalNavRow:
        "the last closure and each history row, which open the closure's detail, each terminal's last closure, and the lists' empty rows",
    },
  },
  {
    native:
      "src/features/settings/receipt-printer/receipt-printer-settings-page.tsx",
    web: [],
    note: "Finito only (receipt-printer/0001, 0005, 0007): the web app has no printer page, and Finito's PWA chooses the printer in the browser's picker over Bluetooth LE or Web Serial.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Printer",
      Card: "one card each for the printer, its characters and the Goojprt switch",
      CardHeader: "each card's title and description",
      CardTitle: "each card's title",
      CardDescription: "what each card sets",
      CardContent:
        "the terminal's own printer, the paired devices or the printer chosen in the browser, and the characters with a failed print",
      CardFooter:
        "removing the printer, printing a test page (on the terminal's own printer under it), switching a Goojprt",
      Skeleton: "the paired devices loading",
      OptionToggleGroup:
        "the terminal's own printer, the paired devices to choose from or the printer chosen in the browser, and the three characters",
      Alert:
        "no paired printer, a chosen printer no longer paired, a failure to list the paired devices, choose in the browser or print, or the hint to let Chrome remember a Bluetooth LE printer",
      AlertTitle: "the hint's title",
      AlertDescription: "what the alert says",
      AlertAction: "opening Bluetooth or the app's settings, and trying again",
      Button: "every action on the page",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/card-switchio-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/card-switchio-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads each block with a Section above its card (design/0005): the descriptions are footnotes, the requirements' lead-in the first line of its card, and the manual confirmation a SettingsTileList of one switch",
      CardTitle:
        "Finito heads each block with a Section above its card (design/0005): the descriptions are footnotes, the requirements' lead-in the first line of its card, and the manual confirmation a SettingsTileList of one switch",
      CardDescription:
        "Finito heads each block with a Section above its card (design/0005): the descriptions are footnotes, the requirements' lead-in the first line of its card, and the manual confirmation a SettingsTileList of one switch",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/lightning-address-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/lightning-address-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Button:
        "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
      Card: "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
      CardContent:
        "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
      CardDescription:
        "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
      CardFooter:
        "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
      CardHeader:
        "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
      CardTitle:
        "the web SettingsFormCard feature helper composes the card and its submit Button; native composes them directly",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/advanced-settings-label.tsx",
    web: [],
    note: "The content of the Advanced CollapsibleTrigger on the IBAN, Spark and Qerko screens and the Qerko pairing wizard, which web writes inline in each screen's trigger (text-sm font-medium with a rotating ChevronDown); native shares it as one component.",
    status: "matched",
  },
  {
    native: "src/features/settings/payment-accounts/qerko-pairing-wizard.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/qerko-pairing-wizard.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      SelectGroup:
        "Web groups a select's items for its popup; native's SelectContent lists its items in a sheet and has no group part.",
    },
  },
  {
    native: "src/features/settings/payment-accounts/qerko-location-chooser.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/qerko-location-chooser.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Alert:
        "A failed load or pairing is a destructive Alert with TriangleAlert and its retry in the AlertAction, where web writes a line of destructive text (native settings rule R12).",
      AlertAction:
        "A failed load or pairing is a destructive Alert with TriangleAlert and its retry in the AlertAction, where web writes a line of destructive text (native settings rule R12).",
      AlertDescription:
        "A failed load or pairing is a destructive Alert with TriangleAlert and its retry in the AlertAction, where web writes a line of destructive text (native settings rule R12).",
      Skeleton:
        "The locations load behind skeleton rows where web spins a LoaderCircle (native settings rule R10: no raw spinner).",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/qerko-payment-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/qerko-payment-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardFooter:
        "Unpairing removes the screen's subject, so it is a full-width destructive button under the card instead of the card's footer (native settings rule R7).",
      Field:
        "The wizard's 'this device' switch is a SwitchRow with its description, where web lays out a horizontal Field around a Switch (native settings rule R4).",
      FieldContent:
        "The wizard's 'this device' switch is a SwitchRow with its description, where web lays out a horizontal Field around a Switch (native settings rule R4).",
      FieldDescription:
        "The wizard's 'this device' switch is a SwitchRow with its description, where web lays out a horizontal Field around a Switch (native settings rule R4).",
      FieldLabel:
        "The wizard's 'this device' switch is a SwitchRow with its description, where web lays out a horizontal Field around a Switch (native settings rule R4).",
      DetailRow:
        "The company, terminal, key name and environment are DetailRows, where web writes a local label-and-value row.",
    },
  },
  {
    native: "src/features/settings/payment-accounts/qerko-terminal-chooser.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/qerko-terminal-chooser.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Card: "no terminal at all is an EmptyState in a card: the chooser's blocks are cards of their own, drawn beside the screen's cards, never in one (design/0005)",
      CardContent:
        "no terminal at all is an EmptyState in a card: the chooser's blocks are cards of their own, drawn beside the screen's cards, never in one (design/0005)",
      Alert:
        "A failed load or pairing is a destructive Alert with TriangleAlert and its retry in the AlertAction, where web writes a line of destructive text (native settings rule R12).",
      AlertAction:
        "A failed load or pairing is a destructive Alert with TriangleAlert and its retry in the AlertAction, where web writes a line of destructive text (native settings rule R12).",
      AlertDescription:
        "A failed load or pairing is a destructive Alert with TriangleAlert and its retry in the AlertAction, where web writes a line of destructive text (native settings rule R12).",
      ListSkeleton:
        "The terminals load behind ListSkeleton rows where web spins a LoaderCircle (native settings rule R10: no raw spinner).",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/qerko-terminal-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/qerko-terminal-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Badge:
        "A sandbox key shows the Sandbox badge in the card's header, as Qerko payments' screen does on both apps; web's terminal screen shows the environment only under Advanced.",
      DetailRow:
        "The company, terminal, key name and environment are DetailRows, where web writes a local label-and-value row.",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/cashu-account-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/cashu/cashu-account-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Alert:
        "Native adds an inline retry alert on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      AlertAction:
        "Native adds an inline retry alert on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      AlertDescription:
        "Native adds an inline retry alert on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      Button:
        "Native's retry button on wallet-query errors and Finito's Withdraw funds button under the balance (Fazole's wallet screen); web offers withdrawing as a list row.",
      Card: "Finito shows the balance alone, as Fazole does; web wraps the wallet in a card.",
      VerticalNav:
        "the wallet's rows are drawn by the shared WalletBody (features/shared/wallet-body.tsx)",
      CardContent:
        "Finito shows the balance alone, as Fazole does; web wraps the wallet in a card.",
      CardDescription:
        "Finito shows the balance alone, as Fazole does; web wraps the wallet in a card.",
      CardHeader:
        "Finito shows the balance alone, as Fazole does; web wraps the wallet in a card.",
      CardTitle:
        "Finito shows the balance alone, as Fazole does; web wraps the wallet in a card.",
    },
  },
  {
    native: "src/features/settings/payment-accounts/cashu-mint-detail-page.tsx",
    web: [
      "apps/web-app/src/features/settings/cashu/cashu-mint-detail-page.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/settings/payment-accounts/cashu-mint-new-page.tsx",
    web: ["apps/web-app/src/features/settings/cashu/cashu-mint-new-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/settings/payment-accounts/cashu-payment-qr-page.tsx",
    web: [],
    status: "matched",
    note: "What the Cashu wallet's payment QR carries (settings/0003), a choice web does not offer: one option list, as the theme screen's.",
    allowedDifferences: {
      FadeHeader: "the screen's title, Payment QR",
      OptionToggleGroup:
        "the three choices as one option list, as the theme screen's",
    },
  },
  {
    native: "src/features/settings/payment-accounts/cashu-mints-page.tsx",
    web: ["apps/web-app/src/features/settings/cashu/cashu-mints-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Alert:
        "Native adds an inline retry alert on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      AlertAction:
        "Native adds an inline retry alert on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      AlertDescription:
        "Native adds an inline retry alert on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      Button:
        "Native adds an inline retry action on wallet-query errors; the web keeps its existing snapshot/default rendering.",
      ListSkeleton:
        "the known mints' list while the wallet and its mints load, under the screen's header (settings rule R10); web renders nothing until then",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/fiat-bank-account-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/fiat-bank-account-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      Select:
        "native bottom-sheet selector replaces web's feature-level InlineEditSelect",
      SelectContent:
        "native bottom-sheet selector replaces web's feature-level InlineEditSelect",
      SelectItem:
        "native bottom-sheet selector replaces web's feature-level InlineEditSelect",
      SelectTrigger:
        "native bottom-sheet selector replaces web's feature-level InlineEditSelect",
      SelectValue:
        "native bottom-sheet selector replaces web's feature-level InlineEditSelect",
      ToggleGroup:
        "native toggle group replaces web's shared BankAccountFormatToggle helper",
      ToggleGroupItem:
        "native toggle group replaces web's shared BankAccountFormatToggle helper",
      Badge:
        "MONETA's on/off state in its plugin row is a badge, as every read-only status on native; web writes it as a medium-weight text line",
      Field:
        "the currency and QR format selects are labelled with Field and FieldLabel; web's InlineEditSelect draws the same label itself",
      FieldLabel:
        "the currency and QR format selects' labels; web's InlineEditSelect draws them itself",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/payment-accounts-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/payment-accounts-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Button:
        "web's grip is a ghost icon Button; native's DragHandle is an Animated.View with a pan responder and TalkBack move actions",
      Switch:
        "native renders each method's enable toggle with ui/switch directly; web routes the same immediate save through InlineEditSwitch, which wraps ui/switch",
      VerticalNavShell:
        "web styles its list with verticalNavShellClassName; native renders the exported shell component itself",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/spark-account-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/payment-accounts/spark-account-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      Switch:
        "known control-type gap: native draws privacy mode as a SwitchRow (settings rule R4) where web saves the same choice through InlineEditCheckbox, which wraps ui/checkbox",
      VerticalNav:
        "the wallet's rows are drawn by the shared WalletBody (features/shared/wallet-body.tsx)",
      Alert:
        "the wallet-switch warnings as a warning Alert with muted lines (settings rule R15), and a privacy-mode read that fails as a destructive Alert with a retry (R12); web lists the warnings as plain text and says the failure in the checkbox's description",
      AlertDescription:
        "the wallet-switch warnings and the privacy-mode read failure, each inside its Alert",
      AlertAction: "the retry of a privacy-mode read that failed",
    },
  },
  {
    native: "src/features/activity/transactions-page.tsx",
    web: [],
    note: "Finito only: Activity's Transactions tab (navigation/0020), every account's movements a day to a card, filtered to one account or to the unpaired incoming money; web keeps its read-only list of the Spark account's (spark-transactions-page.tsx).",
    status: "matched",
    allowedDifferences: {
      ToggleGroup:
        "the two filters in the header: all or the unpaired money, and all accounts or one",
      ToggleGroupItem: "each filter's option",
      VerticalNav:
        "the accounts' rail beside a wide table (navigation/0020), the chips' choice where the window holds both",
    },
  },
  {
    native: "src/features/activity/transaction-detail-page.tsx",
    web: [],
    note: "Finito only: one account transaction (navigation/0020), its kind's details, the payment or withdrawal it belongs to and its identifiers; web's Spark list opens no detail.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Transaction, over the account's name",
      NotFoundCard: "an id that matches no transaction",
      Card: "the transaction's amount, date and the details its kind records",
      CardHeader: "the amount over the date",
      CardTitle: "the signed amount",
      CardDescription: "when the money moved",
      CardContent: "the transaction's details",
      DetailRow: "each detail, and each identifier under Technical details",
      VerticalNav:
        "the payments the transaction pays and the withdrawal it made",
      Collapsible: "Technical details, collapsed as on the payment detail",
      CollapsibleTrigger: "the Technical details trigger",
      CollapsibleContent: "the identifiers and who recorded the transaction",
      Separator: "between the records of who recorded it",
    },
  },
  {
    native: "src/features/activity/transaction-pairing.tsx",
    web: [],
    note: "Finito only: the payments unpaired incoming money may pay, paired by hand (navigation/0020).",
    status: "matched",
    allowedDifferences: {
      VerticalNav:
        "the candidate payments, each pairing on a confirm, or the empty state",
      Button:
        "pairing with the payment of the same amount at once, and marking the money as no sale or taking the mark back (account/0014)",
    },
  },
  {
    native: "src/features/activity/documents-page.tsx",
    web: [],
    note: "Finito only: Activity's Documents tab (navigation/0020), a month's documents with their VAT and series, each opening its own screen.",
    status: "matched",
    allowedDifferences: {
      Button:
        "the month's arrows, the payments still waiting for a document, opening the payments filtered to them, and the export for the accountant (navigation/0020)",
      ToggleGroup:
        "all documents, only the corrective ones, or the export's summary by day (closing/0020)",
      ToggleGroupItem:
        "all documents, only the corrective ones, or the export's summary by day (closing/0020)",
    },
  },
  {
    native: "src/features/activity/documents-day-summary.tsx",
    web: [],
    note: "Finito only: Documents' summary by day (closing/0020), the accountant export's summary of the month split by day of supply.",
    status: "matched",
    allowedDifferences: {
      Collapsible: "a phone's summary row opens its amounts by rate",
      CollapsibleTrigger: "a phone's summary row opens its amounts by rate",
      CollapsibleContent: "a phone's summary row opens its amounts by rate",
    },
  },
  {
    native: "src/features/activity/payment-links.tsx",
    web: [],
    note: "Finito only: what a payment is tied to, at the top of its detail (navigation/0020): the bill's card over an indented group of link cards.",
    status: "matched",
  },
  {
    native: "src/features/activity/document-detail-page.tsx",
    web: [],
    note: "Finito only: one issued document (navigation/0020) as the printer prints it, and the payment, refund and documents it is tied to.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Document, over its number",
      NotFoundCard: "an id that matches no readable document",
      Button:
        "Print on the receipt printer, and the PDF share or browser print",
      VerticalNav:
        "the payment, the refund and the documents it corrects or replaces, or that correct or replace it",
    },
  },
  {
    native:
      "src/features/settings/payment-accounts/account-transactions-link.tsx",
    web: [],
    note: "Finito only: the row each payment account's screen opens its transactions with.",
    status: "matched",
    allowedDifferences: {
      VerticalNav: "the one Account transactions row",
    },
  },
  {
    native: "src/features/settings/privacy/ai-assistant-card.tsx",
    web: ["apps/web-app/src/features/settings/privacy/ai-assistant-card.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/settings/privacy/service-proxy-required-alert.tsx",
    web: [
      "apps/web-app/src/features/settings/privacy/service-proxy-required-alert.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/settings/privacy/privacy-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/privacy/privacy-settings-page.tsx",
      "apps/web-app/src/features/settings/privacy/error-reporting-card.tsx",
      "apps/web-app/src/features/settings/privacy/product-lookup-card.tsx",
      "apps/web-app/src/features/settings/privacy/service-proxy-card.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Badge:
        "each consent is a SwitchRow, so the switch shows its state and no status badge repeats it",
      Button:
        "each consent is a SwitchRow; web flips it with an Enable/Disable button",
      CardHeader:
        "the consents are one SettingsTileList whose SwitchRow labels are their titles, and the privacy policy is headed by a Section above its card (design/0005)",
      CardTitle:
        "the consents are one SettingsTileList whose SwitchRow labels are their titles, and the privacy policy is headed by a Section above its card (design/0005)",
    },
  },
  {
    native: "src/features/settings/profile/profile-card.tsx",
    web: ["apps/web-app/src/features/settings/profile/profile-card.tsx"],
    status: "matched",
    allowedDifferences: {
      VerticalNavShell:
        "web styles its Link with verticalNavShellClassName; native renders the exported shell component itself",
    },
  },
  {
    native: "src/features/settings/profile/ares-company-lookup.tsx",
    web: [],
    note: "Finito only: Business finds the company in ARES by its IČO or its name (business-identity/0006); web enters the IČO in its documents section.",
    status: "matched",
    allowedDifferences: {
      Card: "the field and its buttons in a card of their own",
      CardContent: "the field and its buttons in a card of their own",
      Field: "the one field taking an IČO or a company name",
      FieldLabel: "the one field taking an IČO or a company name",
      Input: "the one field taking an IČO or a company name",
      FieldDescription:
        "what ARES fills in, the search's state and what leaves the device",
      FieldError: "an IČO failing its check or a name too short to search",
      FieldGroup: "the field, its buttons and its lines",
      Button: "Search ARES and Fill in by hand",
      VerticalNav: "the businesses the search found, each picked by a press",
    },
  },
  {
    native: "src/features/settings/profile/company-summary.tsx",
    web: [],
    note: "Finito only: Business shows a Czech company read only once it holds an IČO (business-identity/0006); web edits each value in place.",
    status: "matched",
    allowedDifferences: {
      DetailRow: "each value of the company under its label",
    },
  },
  {
    native: "src/features/settings/profile/company-identity-page.tsx",
    web: [
      "apps/web-app/src/features/settings/legal-entity/documents-section.tsx",
    ],
    status: "matched",
    note: "The identity values of web's documents section, as one form with one Save behind Business's Edit (business-identity/0006).",
    allowedDifferences: {
      FadeHeader: "a screen of its own behind Business's Edit",
      CardDescription:
        "Finito heads each block with a Section above its card (design/0005)",
      CardHeader:
        "Finito heads each block with a Section above its card (design/0005)",
      CardTitle:
        "Finito heads each block with a Section above its card (design/0005)",
      Field: "plain fields under one Save, where web saves each inline",
      FieldLabel: "plain fields under one Save, where web saves each inline",
      Input: "plain fields under one Save, where web saves each inline",
      FieldError: "plain fields under one Save, where web saves each inline",
    },
  },
  {
    native: "src/features/settings/receipts/document-image-field.tsx",
    web: [
      "apps/web-app/src/features/settings/legal-entity/document-image-field.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/settings/receipts/receipts-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/legal-entity/documents-section.tsx",
      "apps/web-app/src/features/settings/legal-entity/establishment-section.tsx",
    ],
    status: "matched",
    note: "Finito's Receipts (settings/0011): a summary of web's documents switch, image and establishment, without the identity Business holds: whether documents are on, the next receipt's preview, a row per part of it on a screen of its own, and switching off at the bottom.",
    allowedDifferences: {
      CardDescription:
        "Finito heads each block with a Section above its card (design/0005)",
      CardHeader:
        "Finito heads each block with a Section above its card (design/0005)",
      CardTitle:
        "Finito heads each block with a Section above its card (design/0005)",
      FadeHeader:
        "a screen of its own, where web's sections sit on the legal-entity screen",
      Alert:
        "the note where documents are not offered, and the way to the wizard while the identity is incomplete",
      AlertAction:
        "the way to the wizard while the identity is incomplete (settings/0011)",
      AlertDescription:
        "the note where documents are not offered, and the way to the wizard while the identity is incomplete",
      AlertTitle:
        "the warning that EET reports nothing while documents are off (eet/0021), Finito only",
      Field:
        "web's fields sit on the screens of the parts here (settings/0011)",
      FieldLabel:
        "web's fields sit on the screens of the parts here (settings/0011)",
      FieldError:
        "web's fields sit on the screens of the parts here (settings/0011)",
      FieldGroup:
        "web's fields sit on the screens of the parts here (settings/0011)",
      FieldDescription:
        "web's fields sit on the screens of the parts here (settings/0011)",
      Input:
        "web's fields sit on the screens of the parts here (settings/0011)",
      Switch:
        "documents go on with a button and off at the bottom, confirmed (settings/0011)",
      VerticalNav:
        "the business, a row per part of the receipt, and the printer (settings/0011)",
    },
  },
  {
    native: "src/features/settings/receipts/receipt-footer-page.tsx",
    web: [],
    note: "Finito only: the footer on a screen of its own (settings/0011), with its counters, lines to start from, and the end of the next receipt as it would print the draft (tax-document/0025); web has no footer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "a screen of its own, reached from Receipts",
      Card: "the footer typed over several lines",
      CardContent: "the footer typed over several lines",
      Field: "the footer typed over several lines",
      FieldLabel: "the footer typed over several lines",
      FieldDescription: "the counters of lines and characters",
      FieldError: "a footer over the limits",
      Textarea: "the footer typed over several lines",
      Button: "the lines to start from, Cancel and Save",
    },
  },
  {
    native: "src/features/settings/receipts/receipt-image-page.tsx",
    web: [],
    note: "Finito only: the receipt's logo on a screen of its own (settings/0011); web edits the image in its documents section.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "a screen of its own, reached from Receipts",
      Card: "the image field",
      CardContent: "the image field",
    },
  },
  {
    native: "src/features/settings/receipts/receipt-premises-page.tsx",
    web: [],
    note: "Finito only: the premises printed under the registered office, picked on a screen of their own and saved at once (settings/0011, business-identity/0007); web types them in its establishment section.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "a screen of its own, reached from Receipts",
      Card: "the premises to pick, and the seller as it prints",
      CardContent: "the premises to pick, and the seller as it prints",
      RadioGroup: "the premises to print, one of them",
      FieldGroup: "another address typed in",
      Field: "another address typed in",
      FieldLabel: "another address typed in",
      FieldDescription: "what a pick does",
      FieldError: "another address with a part missing",
      Input: "another address typed in",
      Button: "saving another address",
    },
  },
  {
    native: "src/features/settings/receipts/premises-option.tsx",
    web: [],
    note: "Finito only: one premises to pick, shared by the wizard and the premises screen.",
    status: "matched",
    allowedDifferences: {
      Field: "one premises to pick",
      FieldLabel: "one premises to pick",
      FieldContent: "one premises to pick",
      FieldTitle: "one premises to pick",
      FieldDescription: "the premises' note",
      RadioGroupItem: "one premises to pick",
    },
  },
  {
    native: "src/features/shared/receipt-preview.tsx",
    web: [],
    note: "Finito only: Receipts previews the next document as it prints (tax-document/0025); web has no preview.",
    status: "matched",
  },
  {
    native: "src/features/settings/receipts/receipts-setup-page.tsx",
    web: [],
    note: "Finito only: the wizard switching documents on while the identity is incomplete (settings/0011); web's switch waits for the identity typed in its documents section.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the wizard is a screen of its own",
      Card: "the company read only, and the premises to pick",
      CardContent: "the company read only, and the premises to pick",
      CardFooter: "Edit and Not my company under the company",
      Button: "Edit, Not my company, and switching documents on in the footer",
      Field: "each premises to pick, and another address typed in",
      FieldLabel: "each premises to pick, and another address typed in",
      FieldContent: "each premises to pick",
      FieldTitle: "each premises to pick",
      FieldDescription:
        "what ARES did, what is missing, each premises' note, and what switching on does",
      FieldError: "another address with a part missing",
      FieldGroup: "the company's lines, and the premises with their fields",
      Input: "another address typed in",
      RadioGroup: "the premises to print, one of them",
      RadioGroupItem: "the premises to print, one of them",
    },
  },
  {
    native: "src/features/settings/profile/profile-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/profile/profile-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Select:
        "the business's country and currency sit on the profile screen, in a card of their own, where web has a legal-entity screen",
      SelectTrigger:
        "the business's country and currency sit on the profile screen, in a card of their own, where web has a legal-entity screen",
      SelectValue:
        "the business's country and currency sit on the profile screen, in a card of their own, where web has a legal-entity screen",
      SelectContent:
        "the business's country and currency sit on the profile screen, in a card of their own, where web has a legal-entity screen",
      SelectItem:
        "the business's country and currency sit on the profile screen, in a card of their own, where web has a legal-entity screen",
      Switch:
        "the VAT-payer row is a switch on the profile screen, where web's legal-entity screen has a checkbox",
      FieldDescription:
        "Finito's company section: what ARES did, where the IČO came from and what is still missing, under the company read only (business-identity/0006)",
      CardFooter:
        "Finito's company section: Edit and Read ARES again under the company read only (business-identity/0006)",
      Alert:
        "a profile that fails to load is a destructive Alert with its retry, where web shows destructive text over a button",
      AlertDescription:
        "a profile that fails to load is a destructive Alert with its retry, where web shows destructive text over a button",
      AlertAction:
        "a profile that fails to load is a destructive Alert with its retry, where web shows destructive text over a button",
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/settings/security/recovery-backup-page.tsx",
    web: [
      "apps/web-app/src/features/settings/security/security-settings-page.tsx",
      "apps/web-app/src/features/settings/security/recovery-backup-card.tsx",
      "apps/web-app/src/features/settings/security/recovery-backup-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Alert:
        "the backup is one screen in Finito (account/0015): that it is done is a success Alert on top, where web's card says it in a line",
      AlertTitle:
        "the backup is one screen in Finito (account/0015): that it is done is a success Alert on top, where web's card says it in a line",
      Separator:
        "the backup is one screen in Finito (account/0015): a rule sets the control that shows the words off the words",
    },
  },
  {
    native: "src/features/settings/security/recovery-check-dialog.tsx",
    web: [
      "apps/web-app/src/features/settings/security/recovery-verify-step.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Dialog:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
      DialogContent:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
      DialogDescription:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
      DialogHeader:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
      DialogTitle:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
      FieldError:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
      Input:
        "the check is tapped in a dialog over the words (account/0015), where web types the words in a step of its own",
    },
  },
  {
    native: "src/features/settings/security/recovery-words-grid.tsx",
    web: [
      "apps/web-app/src/features/settings/security/recovery-words-grid.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Input:
        "Web shows the words in read-only inputs; native draws them as unselectable Text, so the phrase cannot be selected (account/0015).",
    },
  },
  {
    native: "src/features/settings/backends/backends-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/backends/backends-settings-page.tsx",
      "apps/web-app/src/features/settings/backends/evolu-transport-card.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardFooter:
        "the transports list is a card of its own under a Section, so the footer note joins the description in the Section's footnote (design/0005)",
    },
  },
  {
    native: "src/features/shared/quantity-field.tsx",
    web: ["apps/web-app/src/features/shared/quantity-field.tsx"],
    status: "matched",
  },
  {
    native: "src/features/shared/amount-keypad.tsx",
    web: ["apps/web-app/src/features/shared/amount-keypad.tsx"],
    status: "matched",
  },
  {
    native: "src/features/shared/evolu-transports/transport-add-form.tsx",
    web: [
      "apps/web-app/src/features/shared/evolu-transports/transport-add-form.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/shared/evolu-transports/transport-toggle-list.tsx",
    web: [
      "apps/web-app/src/features/shared/evolu-transports/transport-toggle-list.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/shared/evolu-transports/transport-sync-status.tsx",
    web: [
      "apps/web-app/src/features/shared/evolu-transports/transport-sync-status.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/catalog/catalog-form-empty-state.tsx",
    web: ["apps/web-app/src/features/catalog/catalog-form-empty-state.tsx"],
    status: "matched",
    allowedDifferences: {
      NotFoundCard:
        "a missing row is a NotFoundCard in Finito's settings; web draws the message as bare text",
    },
  },
  {
    native: "src/features/catalog/catalog-list-parts.tsx",
    web: [
      "apps/web-app/src/features/catalog/catalog-list-page.tsx",
      "apps/web-app/src/features/catalog/catalog-entity-list.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      VerticalNavRow:
        "Native uses a row helper to preserve FlatList virtualization inside the VerticalNav shell.",
    },
  },
  {
    native: "src/features/settings/settings-page.tsx",
    web: ["apps/web-app/src/features/settings/settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Building2:
        "lucide-react-native 1.57.0 has no building-2 module; native uses its available building icon.",
      MenuBarSpacer:
        "the room under the bottom bar, which native draws over its stack (MenuBar); web's _terminal layout draws the bar beside the page",
      Skeleton:
        "native holds each row's value behind its own Suspense so the list shows before the database answers; web reads them with the page",
    },
  },
  {
    native: "src/features/settings/support/dm-inbox-warning.tsx",
    web: ["apps/web-app/src/features/settings/support/support-chat-page.tsx"],
    status: "matched",
    allowedDifferences: {
      Badge:
        "The native support page draws its timeline day Badge in the parent support-chat-page component, not in this warning child.",
      Skeleton:
        "The native support page draws its loading Skeletons in the parent support-chat-page component, not in this warning child.",
    },
  },
  {
    native: "src/features/settings/support/support-chat-page.tsx",
    web: ["apps/web-app/src/features/settings/support/support-chat-page.tsx"],
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "The web ChatLayout renders the same page header internally; native places FadeHeader directly in Screen.",
    },
    note: "Web ChatScrollArea's follow-while-reading and jump-to-latest behavior is Screen's followKey mode on native.",
  },
  {
    native: "src/features/catalog/tables/edit-table-page.tsx",
    web: ["apps/web-app/src/features/catalog/tables/table-form-page.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardTitle:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardDescription:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      FieldError:
        "native auto-saving InlineEditField components own validation messages; the web source also includes create-form FieldError parts",
      VerticalNav:
        "Finito only: the row opening the table's place on its area's plan (catalog/0014), under a Plan heading; web has no areas",
    },
  },
  {
    native: "src/features/catalog/tables/new-table-page.tsx",
    web: ["apps/web-app/src/features/catalog/tables/table-form-page.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardTitle:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardDescription:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardFooter:
        "the web SettingsFormCard feature helper composes CardFooter; native composes the same footer directly",
      FieldDescription:
        "the web source's code-field description exists only after a table has been created",
    },
  },
  {
    native: "src/features/catalog/tables/tables-page.tsx",
    web: ["apps/web-app/src/features/catalog/tables/tables-page.tsx"],
    status: "matched",
    note: "Finito groups the tables into areas (catalog/0013); with no area it is web's flat list, a hint under it.",
    allowedDifferences: {
      FadeHeader:
        "web's CatalogListPage draws the header around the list; Finito's page draws its own, titled Tables and areas",
      Button:
        "Add table and Add area under the header, each area's Plan, and the ⋯ of an area or a table",
      VerticalNavShell:
        "a card per area holding its tables and its Add table row, as web's CatalogEntityList holds its rows",
      VerticalNavRow: "each table, opening its form, and an area's Add table",
      DropdownMenu:
        "the menu of an area or a table: Move up and Move down, as a category's in the catalog editor (catalog/0010)",
      DropdownMenuTrigger: "the ⋯ of an area or a table",
      DropdownMenuContent: "the menu of an area or a table",
      DropdownMenuItem: "Move up and Move down",
    },
  },
  {
    native: "src/features/catalog/tables/new-area-page.tsx",
    web: [],
    note: "Finito only: adds an area tables are grouped into, its name and its room (catalog/0013, catalog/0014); the web app has no areas.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Add area",
      Card: "the area's details, headed by a Section above it (design/0005)",
      CardContent: "the name and the room's width and depth",
      CardFooter: "Add area, as the new table form's footer",
      FieldGroup: "the name and the room's width and depth",
      Field: "the area's name",
      FieldLabel: "the area's name",
      Input: "the area's name",
      FieldError: "an empty name or one over 255 characters",
      Button: "Add area",
    },
  },
  {
    native: "src/features/catalog/tables/edit-area-page.tsx",
    web: [],
    note: "Finito only: one area, its name and room saved as changed, its plan drawn small with the way to the editor, and Delete keeping its tables (catalog/0013, catalog/0014); the web app has no areas.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the area's name as the screen's title",
      Card: "the area's details, its room and its plan, each headed by a Section above it (design/0005)",
      CardContent:
        "the name, the room's width and depth, and the plan with its figures",
      Button: "Edit plan and Delete area",
    },
  },
  {
    native: "src/features/catalog/tables/form-fields.tsx",
    web: [],
    note: "Finito only: the blocks the table and area forms share, a table's area and shape and an area's room size (catalog/0013, catalog/0014); the web app has no areas or shapes.",
    status: "matched",
    allowedDifferences: {
      Field: "a table's area and shape, and each shape's choice card",
      FieldLabel: "Area and Shape, and the label a choice card is",
      FieldTitle: "each shape's name, and Width and Depth",
      Select: "a table's area, or none",
      SelectTrigger: "a table's area",
      SelectValue: "a table's area",
      SelectContent: "the areas and No area",
      SelectGroup: "the areas and No area",
      SelectItem: "each area, and No area",
      RadioGroup: "a table's shape: square, round, rectangular",
      RadioGroupItem: "each shape's choice card",
      Button: "the room's width and depth, each stepped down and up",
    },
  },
  {
    native: "src/features/catalog/tables/plan-drawing.tsx",
    web: [],
    note: "Finito only: the icon of each table shape, a table with its chairs and an area's plan drawn small (catalog/0014); the web app has no floor plan.",
    status: "matched",
  },
  {
    native: "src/features/catalog/table-plan/table-plan-page.tsx",
    web: [],
    note: "Finito only: an area's floor plan editor (catalog/0014, catalog/0015), over the whole window beside the rail on a wide one (navigation/0015); the web app has no floor plan.",
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "the area's name over Floor plan, with undo, redo and the menu at its end",
      Button:
        "undo, redo, the menu's trigger, the empty plan's Arrange automatically, and the phone's Unplaced and Add to the plan",
      DropdownMenu: "the editor's further actions behind its menu button",
      DropdownMenuTrigger: "the menu button at the header's end",
      DropdownMenuContent:
        "Arrange automatically, Number tables, Room size and Clear plan",
      DropdownMenuItem:
        "Arrange automatically, Number tables, Room size and Clear plan",
      DropdownMenuSeparator: "sets Clear plan apart from the rest",
      Dialog: "the phone's Add to the plan sheet",
      DialogContent: "what can be added to the plan",
      DialogHeader: "Add to the plan",
      DialogTitle: "Add to the plan",
    },
  },
  {
    native: "src/features/catalog/table-plan/plan-canvas.tsx",
    web: [],
    note: "Finito only: the plan itself, its room, zones and tables drawn to scale and edited by touch (catalog/0014), from the pieces of features/shared/floor-plan.tsx; the web app has no floor plan.",
    status: "matched",
  },
  {
    native: "src/features/shared/floor-plan.tsx",
    web: [],
    note: "Finito only: the floor plan's pieces in views, the room on its grid, a zone, a table's chairs and surface and the zoom, which the plan editor's canvas and home's plan of an area draw (catalog/0014, navigation/0018); the web app has no floor plan.",
    status: "matched",
    allowedDifferences: {
      Button: "zoom out, zoom in and fit, over a plan's corner",
    },
  },
  {
    native: "src/features/catalog/table-plan/plan-panels.tsx",
    web: [],
    note: "Finito only: the plan editor's panels, the selection's inspector or docked sheet, what can be added, the checks and numbering (catalog/0014, catalog/0015); the web app has no floor plan.",
    status: "matched",
    allowedDifferences: {
      Button:
        "the steppers' − and +, turn, duplicate, place or take off the plan, delete, the table's form, the alignments and distributions, the presets, the zone, the unplaced tables, the checks' status and Show, and numbering's Left to right, Cancel and Apply",
      ToggleGroup: "a table's shape: square, round, rectangular",
      ToggleGroupItem: "each shape, by its icon",
      Separator: "sets Delete table apart in the inspector",
      Dialog: "the plan's issues",
      DialogContent: "each issue with what it means and Show",
      DialogHeader: "Plan check and the counts",
      DialogTitle: "Plan check",
      DialogDescription: "how many errors and warnings",
      Input: "numbering's prefix",
    },
  },
  {
    native: "src/features/settings/tax-rates/tax-rates-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/tax-rates/tax-rates-settings-page.tsx",
      "apps/web-app/src/features/shared/forms/inline-edit-select.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads each block with a Section above it, the rates a SettingsTileList, a card of its own (design/0005)",
      Star: "the default-rate button uses the native secondary variant but the lucide-react-native star remains unfilled; the web fills its star icon",
      CardDescription:
        "every native card is headed by CardTitle and CardDescription; web renders the list's and the keypad rate's copy as paragraphs",
      CardTitle:
        "every native card is headed by a CardTitle (the active and archived lists, the keypad rate, the add form); web renders those headings as paragraphs or field labels",
    },
  },
  {
    native: "src/features/settings/keypad-tiles/keypad-tiles-settings-page.tsx",
    web: [],
    note: "Finito only: the keypad's tiles (payment/0041), one list of rows to drag, the built-in set until the first edit copies it, each opening the shared tile sheet; web keeps its general items as a comma-separated field per rate on its tax rates page, by product decision.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "a screen of its own, reached from Settings › Sales",
      VerticalNavShell: "the tiles, rows with a grip",
      Button: "Add tile, and the header's more button",
      DropdownMenu: "the header's menu, Restore default tiles",
      DropdownMenuTrigger: "the header's menu, Restore default tiles",
      DropdownMenuContent: "the header's menu, Restore default tiles",
      DropdownMenuItem: "Restore default tiles",
    },
  },
  {
    native: "src/features/settings/day-end/day-end-settings-page.tsx",
    web: [],
    note: "Finito only: the hour the business day ends at (settings/0014); web's days end at midnight.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "a screen of its own, reached from Settings › Sales",
      Card: "holds the hour's select",
      CardContent: "holds the hour's select",
      Select: "the hour",
      SelectTrigger: "the hour",
      SelectValue: "the hour",
      SelectContent: "the hour",
      SelectGroup: "the hour",
      SelectItem: "the hour",
    },
  },
  {
    native: "src/features/settings/theme/theme-settings-page.tsx",
    web: ["apps/web-app/src/features/settings/theme/theme-settings-page.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/website/website-page.tsx",
    web: [],
    note: "Finito only: the business sites the account is connected to, the Website tab once switched on (business-site/0009, navigation/0007), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "the tab's title, Website, with no Back, and its Connect a site button",
      MenuBarSpacer: "the room the bar takes under a tab's root screen",
      VerticalNav:
        "the connected sites, each opening its form, with its address under its name",
      Badge:
        "each site's status: live, waiting to publish, disconnected and so on",
      Button:
        "Connect a site, in the header and in the empty state, and the dialog's Cancel and Connect",
      Dialog: "the pairing link's sheet",
      DialogContent: "the pairing link field and its actions",
      DialogHeader: "the sheet's title and what to paste",
      DialogTitle: "the sheet's title, Connect a site",
      DialogDescription: "that the pairing link works once",
      DialogFooter: "Cancel and Connect",
      Field: "the pairing link",
      FieldLabel: "the pairing link's label",
      FieldError: "why the link could not connect",
      Input: "the pairing link",
    },
  },
  {
    native: "src/features/website/site-page.tsx",
    web: [],
    note: "Finito only: one connected business site's form, built from its template's manifest, beside the Website tab's list on a wide window (business-site/0010, navigation/0002), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the site's name as the title, with Back",
      NotFoundCard: "a site disconnected or never connected",
      Alert:
        "a template field this version skips, or a manifest it cannot read",
      AlertDescription: "that a newer version of the app is needed",
      Card: "one card for the site's address and status, one for its form",
      CardHeader: "the address with its status",
      CardTitle: "the site's address",
      Badge: "the site's status",
      CardDescription: "what the status means",
      CardContent: "the form's fields",
      CardFooter: "Open the site, and the form's Save",
      FieldGroup: "the template's fields and the Published switch",
      Field: "each text, select, offer and opening hours field",
      FieldLabel: "each field's label, from the template's manifest",
      FieldDescription:
        "that menus or opening hours are switched off where a field reads them",
      FieldError: "a required field left empty or a value the template refuses",
      Input: "a template's text, link, email or phone field",
      Textarea: "a template's long text field",
      Select: "a template's select field, or the offer it shows",
      SelectTrigger: "each select's trigger",
      SelectValue: "the chosen option or offer",
      SelectContent: "each select's sheet",
      SelectGroup: "the options or the offers",
      SelectItem: "each option, each offer, and None",
      Button:
        "Open the site, Save, Disconnect and the way to the opening hours",
    },
  },
  {
    native: "src/features/opening-hours/opening-hours-page.tsx",
    web: [],
    note: "Finito only: the business's opening hours under Settings once switched on (opening-hours/0004), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Opening hours, with Back",
      Card: "one card each for the week, public holidays and the next 14 days, each headed by a Section above it (design/0005)",
      CardContent: "the week editor, the holidays select and the next 14 days",
      CardFooter: "the week's Save",
      Button: "the week's Save",
      Select: "the country whose public holidays close the business",
      SelectTrigger: "the holidays select's trigger",
      SelectValue: "the chosen country, or Do not close",
      SelectContent: "the holidays select's sheet",
      SelectGroup: "the three choices",
      SelectItem: "Do not close, Czechia and Slovakia",
      VerticalNav:
        "the seasons and the exceptions still to come, each opening its screen, ending in Add season or Add exception",
    },
  },
  {
    native: "src/features/opening-hours/opening-hours-season-page.tsx",
    web: [],
    note: "Finito only: adds, edits or deletes an opening hours season (opening-hours/0004), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, New season or Season, with Back",
      NotFoundCard: "a season id that matches no season",
      Card: "one card for the name and dates, one for the season's week, headed by a Section above it (design/0005)",
      CardContent: "each card's body",
      CardFooter: "the Save button",
      FieldGroup: "the name and the dates",
      Field: "the name",
      FieldLabel: "the name's label",
      FieldDescription: "that the name is public",
      FieldError: "a name over 255 characters",
      Input: "the name",
      Button: "Save and Delete",
    },
  },
  {
    native: "src/features/opening-hours/opening-hours-exception-page.tsx",
    web: [],
    note: "Finito only: adds, edits or deletes an opening hours exception (opening-hours/0004), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, New exception or Exception, with Back",
      NotFoundCard: "an exception id that matches no exception",
      Card: "the exception's form",
      CardContent: "the form's body",
      CardFooter: "the Save button",
      FieldGroup: "the dates, Closed or Other hours, the hours and the note",
      ToggleGroup: "Closed or Other hours",
      ToggleGroupItem: "Closed and Other hours",
      Field: "the note",
      FieldLabel: "the note's label",
      FieldDescription: "that the note is public",
      FieldError: "a note over 255 characters",
      Input: "the note",
      Button: "Save and Delete",
    },
  },
  {
    native: "src/features/opening-hours/week-editor.tsx",
    web: [],
    note: "Finito only: the week, day and date range editors the opening hours screens share (opening-hours/0004), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FieldGroup: "the seven days",
      Field: "each day, and each end of a date range",
      FieldLabel: "the weekday's name, From and To",
      FieldDescription: "that a closing 00:00 means midnight",
      FieldError: "what is wrong with a day's hours or a range",
      Button: "add and remove a day's hours",
    },
  },
  {
    native: "src/features/offers/offers-page.tsx",
    web: [],
    note: "Finito only: the business's menus (offers), shown on the connected sites whose form picks one, the Offers tab once switched on (settings/0009), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "the tab's title, Menu, with no Back, and its New menu button",
      MenuBarSpacer: "the room the bar takes under a tab's root screen",
      VerticalNav:
        "a card per group of offers (live now, scheduled, drafts; offer/0011), each offer opening its own screen with its validity under its name, and the new menu's three choices",
      VerticalNavShell:
        "the past offers' card, folded under its heading with their count, which sits above it as a Section's does (design/0005)",
      VerticalNavRow: "each past offer, opening its own screen",
      Collapsible: "the past offers, folded away until opened",
      CollapsibleTrigger: "the past offers' heading, which opens them",
      CollapsibleContent: "the past offers' rows",
      Badge: "a past offer's status: draft or published",
      Dialog:
        "New menu's choices: empty, today's daily menu, or from the catalog's categories",
      DialogContent: "New menu's choices",
      DialogHeader: "New menu's title",
      DialogTitle: "New menu",
      Button: "New menu, in the header and in the empty state",
    },
  },
  {
    native: "src/features/offers/offer-page.tsx",
    web: [],
    note: "Finito only: one offer of the Offers tab, over the rest of a wide window beside a narrow list of offers (navigation/0013), with the catalog beside its sections once wide enough, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "the title over an offer deleted or never there; an offer's own bar is OfferHeader, pinned above its sections",
      NotFoundCard: "an offer deleted or never there",
      Card: "the offer's sections, all in one card",
      CardContent: "the new section's name at the card's end",
      Separator: "the rule between two sections",
      Button: "the catalog's Add by category",
    },
  },
  {
    native: "src/features/offers/offer-header.tsx",
    web: [],
    note: "Finito only: an offer's pinned top bar, its menu of further actions and its validity dialog, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      InlineEditField: "the offer's name, edited in the bar",
      Button:
        "Back, Publish or Unpublish, the validity chip, the menu's trigger, the validity presets and Done",
      DropdownMenu: "the offer's further actions behind its menu button",
      DropdownMenuTrigger: "the menu button at the bar's end",
      DropdownMenuContent:
        "Duplicate, Repeat, the links of the sites showing it and Delete, a popover on a wide window and a sheet on a phone",
      DropdownMenuItem:
        "Duplicate, Repeat on the next day, Copy link and Open on website for each site showing it, and Delete",
      DropdownMenuSeparator: "sets Delete apart from the rest",
      Dialog: "the validity's sheet",
      DialogContent: "the presets and the two ends",
      DialogHeader: "the sheet's title and what the validity does",
      DialogTitle: "Validity",
      DialogDescription:
        "that the offer shows on the website only within its validity, or while published without one",
      DialogFooter: "Done",
      FieldSet: "the validity's two ends, under Custom",
      FieldLegend: "Custom, between the presets and the two ends",
      Field: "each end of the validity",
      FieldLabel: "Valid from and Valid to",
      FieldError: "an end before the start, or a time picked with no date",
    },
  },
  {
    native: "src/features/offers/offer-section.tsx",
    web: [],
    note: "Finito only: a section of an offer with its lines, rows edited in place on a wide window, and the new section's name, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      InlineEditField:
        "the section's name, and a row's name, description and price",
      Badge: "a line that is sold out or hidden",
      CardHeader:
        "the section's name with its up, down and delete, a part of the offer's one card",
      CardContent:
        "a section's lines as rows, and its new line with Add from the catalog below the width the catalog stands beside",
      VerticalNavRow: "each line, opening its dialog, below the table's width",
      Select: "a row's availability",
      SelectTrigger: "a row's availability",
      SelectValue: "a row's availability",
      SelectContent: "the availabilities",
      SelectGroup: "the availabilities",
      SelectItem: "each availability",
      Button:
        "a section's Add here, the moves and delete of a section and of a row, a row's picture opening its dialog, Add from the catalog, and Add section",
      Field: "the new section's name",
      Input: "the new section's name",
      FieldError: "an empty name or one over 255 characters",
    },
  },
  {
    native: "src/features/offers/catalog-panel.tsx",
    web: [],
    note: "Finito only: the catalog an offer is built from, beside it on a wide window or in a sheet, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      SearchInput: "the search over the items' names",
      ListSkeleton: "the items while they load",
      EmptyState: "a catalog with no items, or no item matching",
      VerticalNav:
        "a category's items, each added by a tap, after its whole-category row",
    },
  },
  {
    native: "src/features/offers/offer-line-dialog.tsx",
    web: [],
    note: "Finito only: one line of an offer, edited in a sheet from the offer's screen, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the line's sheet",
      DialogContent: "the line's fields and actions",
      DialogHeader: "the sheet's title",
      DialogTitle: "the sheet's title, Item",
      DialogFooter: "Done, the moves and the removal",
      FieldGroup: "the line's fields",
      Field: "the availability",
      FieldLabel: "the availability's label",
      FieldDescription: "what sold out and hidden do on the website",
      ToggleGroup: "available, sold out or hidden",
      ToggleGroupItem: "each availability",
      Button: "Done, up, down and remove",
    },
  },
  {
    native: "src/features/offers/new-line-input.tsx",
    web: [],
    note: "Finito only: a section's new line, a dish's name and price typed at the end of its lines with the catalog's items suggested under the name (offer/0012), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      Field: "the new dish's name and its price",
      Input: "the new dish's name and its price",
      FieldError: "a name over 255 characters, or a price that is no amount",
      Icon: "a suggestion already in the menu is checked, the others take a plus",
      VerticalNavRow:
        "each catalog item suggested for the name, the one the arrow keys reach marked by a stripe",
    },
  },
  {
    native: "src/features/offers/catalog-item-picker.tsx",
    web: [],
    note: "Finito only: the sheet that copies catalog items into an offer's section below the width the catalog stands beside it, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the picker's sheet",
      DialogContent: "the catalog panel",
      DialogHeader: "the sheet's title",
      DialogTitle: "the sheet's title, Add from the catalog",
      DialogFooter: "Done",
      Button: "Done",
    },
  },
  {
    native: "src/features/reservations/reservations-page.tsx",
    web: [],
    note: "Finito only: one day's table bookings, the Reservations tab once switched on (reservation/0003, navigation/0009), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the tab's title, Reservations, with no Back",
      MenuBarSpacer: "the room the bar takes under a tab's root screen",
      Button:
        "the day's back, forth and Today, New reservation and Block, and each booking's quick steps",
      ListSkeleton: "the day's reservations while they load",
      VerticalNav:
        "what needs a look on the day, each line opening its reservation",
      VerticalNavShell:
        "the waiting bookings and the day's reservations, each row with its quick steps under it, headed by a Section above the card (design/0005)",
      VerticalNavRow: "each reservation, opening its screen",
      Badge: "where a booking stands, or that it is a block",
    },
  },
  {
    native: "src/features/reservations/reservation-page.tsx",
    web: [],
    note: "Finito only: a new or an existing reservation of the Reservations tab, beside the day on a wide window (navigation/0002), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      FadeHeader:
        "the reservation's name, or New reservation or New block, with Back",
      NotFoundCard: "a reservation deleted or not synced yet",
      Alert: "what needs a look about the reservation",
      AlertTitle: "the warnings' title",
      AlertDescription: "one line per warning",
      Card: "one card for the details, one for a booking's status, headed Status by a Section above it (design/0005)",
      CardContent: "the details, and the approval and visit",
      CardFooter: "the details' Save",
      FieldGroup: "the details' fields, and the status's",
      Field: "each detail and status field",
      FieldLabel: "each field's label",
      FieldError:
        "a value too long, an invalid e-mail or party size, or a block with no table",
      Input: "the name or label, guests, phone, e-mail and note",
      ToggleGroup: "the source, the duration, the approval and the visit",
      ToggleGroupItem: "each option of those",
      Button: "the table picker's trigger, Save and Delete",
    },
  },
  {
    native: "src/features/reservations/reject-dialog.tsx",
    web: [],
    note: "Finito only: the reason a booking waiting for approval is rejected with, asked from the day list, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the rejection's sheet",
      DialogContent: "the reason and the actions",
      DialogHeader: "the sheet's title",
      DialogTitle: "Reject and the guest's name",
      DialogFooter: "Back and Reject",
      Field: "the reason",
      FieldLabel: "the reason's label",
      FieldError: "a reason over 255 characters",
      Input: "the reason",
      Button: "Back and Reject",
    },
  },
  {
    native: "src/features/reservations/reservation-table-dialog.tsx",
    web: [],
    note: "Finito only: the reservation's table picked from tiles, as the bill's table picker, which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the table picker's sheet",
      DialogContent: "the tables' tiles",
      DialogHeader: "the sheet's title",
      DialogTitle: "Table",
      Card: "the No table tile, as the bill's table picker draws it",
      ListSkeleton:
        "the tiles while the reservations at the form's times load (reservation/0007)",
    },
  },
  {
    native: "src/features/reservations/reservation-timeline.tsx",
    web: [],
    note: "Finito only: the day's reservations across its hours, one row per table, on a wide window of the Reservations tab (reservation/0003), which the web app does not offer.",
    status: "matched",
    allowedDifferences: {
      VerticalNavShell:
        "the timeline's card, headed By table by a Section above it, as the day's lists are (design/0005)",
    },
  },
  {
    native: "src/features/settings/features/feature-toggles-page.tsx",
    web: [],
    note: "The web app offers no feature switches yet; only the native app sets up a business site (business-site/0009) and its menus, the features switched here (settings/0009).",
    status: "matched",
    allowedDifferences: {
      FadeHeader: "the screen's title, Experimental features",
    },
  },
  {
    native: "src/features/settings/tips/tips-settings-page.tsx",
    web: [
      "apps/web-app/src/features/shared/forms/form-card.tsx",
      "apps/web-app/src/features/settings/tips/tips-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      SavedMessage:
        "every change saves itself (fazole-ui-minimal-copy); there is no Save and nothing to confirm",
      Card: "the tips switch sits in a card, as the settings mockup draws it (payment/0036); no header, description or footer",
      CardHeader:
        "no card on a mobile detail screen; the controls sit on the page",
      CardTitle:
        "no card on a mobile detail screen; the controls sit on the page",
      CardDescription: "no second-line explanations (fazole-ui-minimal-copy)",
      CardContent: "the tips switch's card content",
      CardFooter: "no Save button: every change saves itself",
      FieldGroup: "the page's own spacing stands in for the group",
      Checkbox: "the enabled row is a switch, as the other settings rows",
      Switch: "the enabled row is a switch, as the other settings rows",
      FieldContent: "the enabled row is one line, label and switch",
      FieldDescription: "no second-line explanations (fazole-ui-minimal-copy)",
      Skeleton:
        "holds the tips switch's place until the settings are read; web renders nothing until then",
    },
  },
  {
    native: "src/features/settings/tips/tip-entry-settings.tsx",
    web: [],
    status: "matched",
    note: "Finito only for now: who types the tip and how the staff do (payment/0036); web's tips settings have no such choice yet.",
    allowedDifferences: {
      Field: "who enters the tip, and the confirm share, each a labelled field",
      FieldLabel: "the field's label",
      RadioGroup:
        "who enters the tip: two choice cards side by side, customer or staff",
      RadioGroupItem: "the choice card's circle",
      FieldContent: "a choice card's icon, title and line",
      FieldTitle: "a choice card's title, and the confirm row's",
      FieldDescription: "a choice card's line, and the confirm row's",
      Card: "how it works on an example, the staff's settings, and the customer's preview",
      CardContent: "the cards' content",
      Separator: "between the staff's two settings in their card",
      ToggleGroup: "the confirm share: 20, 30, 50 % or never, joined",
      ToggleGroupItem: "one share",
    },
  },
  {
    native: "src/features/shared/numbering-collision-alert.tsx",
    web: [],
    note: "Finito only: the warning on home and on Document numbering while two devices number under one code (device/0001), with a new code for this one.",
    status: "matched",
    allowedDifferences: {
      Alert: "the warning that two devices number under one code",
      AlertTitle: "the code both devices number under",
      AlertDescription: "the devices that share it",
      AlertAction: "Take a new code",
      Button: "Take a new code",
    },
  },
  {
    native: "src/features/shared/open-account-choice.tsx",
    web: ["apps/web-app/src/features/shared/account/open-account-choice.tsx"],
    status: "matched",
    note: "The chooser of onboarding/0011. Native adds the row for the web app's Android shell (me.payky) on the same phone when it takes the request (account/0008); web has no app-to-app source.",
  },
  {
    native: "src/features/shared/open-account-flow.tsx",
    web: ["apps/web-app/src/features/shared/account/open-account-flow.tsx"],
    status: "matched",
    note: "Native also renders the request to the web app's Android shell (account/0008), which web never offers.",
  },
  {
    native: "src/features/shared/account-from-payky.tsx",
    web: [],
    status: "matched",
    note: "Native only (account/0008): web has no app-to-app source. The other side of the request is apps/web-app/src/features/settings/account-share-page.tsx, a different screen. The code is drawn like account-transfer-target's.",
    allowedDifferences: {
      Alert: "native only: why the request ended without an account",
      AlertDescription: "native only: why the request ended without an account",
      AlertTitle: "native only: why the request ended without an account",
      Button: "native only: open the other app, and try again",
    },
  },
  {
    native: "src/features/shared/account-transfer-target.tsx",
    web: [
      "apps/web-app/src/features/shared/account/account-transfer-target.tsx",
    ],
    status: "matched",
    note: "Native keeps the validated QR scan filter. The code text uses the native Inter typeface because the configured native fonts have no mono family.",
  },
  {
    native: "src/features/shared/bill-cancellation-collision-actions.tsx",
    web: [
      "apps/web-app/src/features/activity/bill-cancellation-collision-panel.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      CollisionAlert:
        "native activity callers wrap the shared action block; the whole-screen bill cancellation page supplies its own warning and summary",
    },
  },
  {
    native: "src/features/shared/category-filter-bar.tsx",
    web: ["apps/web-app/src/features/shared/category-filter-bar.tsx"],
    status: "matched",
    note: 'The native rail uses horizontal swipe scrolling without the web edge fade or desktop scrollbar; filters, order, and touch sizing match. `leadingOptions` before "all" hold Finito\'s favorites chip (navigation/0025), which web has none of.',
  },
  {
    native: "src/features/shared/chat-composer.tsx",
    web: ["apps/web-app/src/features/settings/chat/chat-layout.tsx"],
    status: "matched",
    note: "This native entry mirrors ChatComposer only; the mapped web module also exports FadeHeader and ChatScrollArea. Native follow/jump-to-latest is Screen's followKey mode.",
    allowedDifferences: {
      FadeHeader:
        "sibling layout export in the web chat module; not part of the ChatComposer block",
    },
  },
  {
    native: "src/features/shared/discount-switch-field.tsx",
    web: ["apps/web-app/src/features/shared/forms/discount-switch-field.tsx"],
    status: "matched",
  },
  {
    native: "src/features/shared/eet-attempt-display.tsx",
    web: [],
    note: "Finito only: how the EET request log (eet/0017) and the payment detail draw one request, as Finito alone has the log's screens.",
    status: "matched",
  },
  {
    native: "src/features/shared/eet-sale-status.tsx",
    web: ["apps/web-app/src/features/shared/eet-sale-status.tsx"],
    status: "matched",
  },
  {
    native: "src/features/shared/eet-sandbox-banner.tsx",
    web: ["apps/web-app/src/features/shared/eet-sandbox-banner.tsx"],
    status: "matched",
    note: "Web overlays the banner and pads the viewport by its height; native lays it out above the navigator from the root layout.",
  },
  {
    native: "src/features/shared/refund-badge.tsx",
    web: ["apps/web-app/src/features/shared/refund-badge.tsx"],
    status: "matched",
  },
  {
    native: "src/features/shared/restore-account-step.tsx",
    web: [
      "apps/web-app/src/features/shared/account/restore-account-form.tsx",
      "apps/web-app/src/features/shared/account/restore-words-grid.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      Badge:
        "native badges are never pressable, so the word suggestions are small outline Buttons",
      Label:
        "web wraps the switch in a Label; native has no label-for, so the switch carries an aria-label and a Text sits beside it",
    },
    note: "Native reads the clipboard through expo-clipboard and draws the word-grid inside the step. Its word suggestions sit right above the keyboard on Android (`ScreenKeyboardBar`), under the grid on the web export. The submit button matches the onboarding full-width/min-height-44 wrapper and the Settings default-size/end-aligned layout; native hitSlop retains the touch target.",
  },
  {
    native: "src/features/shared/tax-recap.tsx",
    web: ["apps/web-app/src/features/shared/tax-recap.tsx"],
    status: "matched",
    allowedDifferences: {
      Separator:
        "native uses the kit Separator between recap rows where web uses divide-y CSS",
    },
  },
  {
    native: "src/features/stats/device-breakdown.tsx",
    web: ["apps/web-app/src/features/stats/device-breakdown.tsx"],
    status: "matched",
  },
  {
    native: "src/features/stats/kpi-tiles.tsx",
    web: ["apps/web-app/src/features/stats/kpi-tiles.tsx"],
    status: "matched",
  },
  {
    native: "src/features/stats/method-breakdown.tsx",
    web: ["apps/web-app/src/features/stats/method-breakdown.tsx"],
    status: "matched",
    allowedDifferences: {
      ChartContainer:
        "native draws the donut with react-native-svg and selects a segment on tap",
      ChartTooltip:
        "native shows selected segment details on tap instead of a hover tooltip",
    },
  },
  {
    native: "src/features/stats/open-bills-summary.tsx",
    web: ["apps/web-app/src/features/stats/open-bills-summary.tsx"],
    status: "matched",
  },
  {
    native: "src/features/shared/period-selector.tsx",
    web: ["apps/web-app/src/features/stats/period-selector.tsx"],
    status: "matched",
    allowedDifferences: {
      Input:
        "native uses an editable yyyy-mm-dd text field instead of the browser date picker",
    },
  },
  {
    native: "src/features/stats/revenue-chart.tsx",
    web: ["apps/web-app/src/features/stats/revenue-chart.tsx"],
    status: "matched",
    allowedDifferences: {
      ChartContainer:
        "native draws bars and axes with react-native-svg to support touch layout",
      ChartTooltip:
        "native shows selected bar details on tap instead of a hover tooltip",
    },
  },
  {
    native: "src/features/stats/sales-heatmap.tsx",
    web: ["apps/web-app/src/features/stats/sales-heatmap.tsx"],
    status: "matched",
    allowedDifferences: {
      HeatmapCellSize:
        "native cells are 22px tall as tap targets; web cells are 16px",
    },
  },
  {
    native: "src/features/stats/signals.tsx",
    web: ["apps/web-app/src/features/stats/signals.tsx"],
    status: "matched",
  },
  {
    native: "src/features/stats/stats-page.tsx",
    web: ["apps/web-app/src/features/stats/stats-page.tsx"],
    status: "matched",
    allowedDifferences: {
      StickyPeriodToolbar:
        "native Screen scrolls the period controls with content and has no sticky-header facility",
      OpenBillsLoading:
        "native keeps open bills in the existing PeriodStats loading branch; web loads it under a separate Suspense fallback",
      LiveIndicator: "native keeps a static success dot; web animates a ping",
    },
  },
  {
    native: "src/features/stats/stats-section.tsx",
    web: ["apps/web-app/src/features/stats/stats-section.tsx"],
    status: "matched",
  },
  {
    native: "src/features/stats/top-sales.tsx",
    web: [
      "apps/web-app/src/features/stats/top-sales.tsx",
      "apps/web-app/src/features/stats/top-items.tsx",
      "apps/web-app/src/features/stats/top-categories.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/stats/vat-recap.tsx",
    web: ["apps/web-app/src/features/stats/vat-recap.tsx"],
    status: "matched",
  },
  {
    native: "src/features/terminal-home/keypad-tile-keys.tsx",
    web: [],
    note: "Finito only (payment/0041): a keypad of two or more tiles sells lines of them from keys under it; the web app keeps its one question at Charge.",
    status: "matched",
  },
  {
    native: "src/features/terminal-home/open-bill-list.tsx",
    web: [],
    note: "Finito only (navigation/0016): the open bills as rows, on no table and in a table's sheet and panel; web's pos overview keeps them as chips in its tiles and its no-table strip.",
    status: "matched",
    allowedDifferences: {
      VerticalNav: "the bills as one block of rows",
      Badge: "a payment under way on a bill's row",
    },
  },
  {
    native: "src/features/terminal-home/pos-overview-page.tsx",
    web: ["apps/web-app/src/features/terminal-home/pos-overview-page.tsx"],
    note: "Finito's Sales home is its own layout (navigation/0016): area chips instead of the free/occupied filter, sections per area, the bills on no table as rows, a summary bar with New bill (in the header with a side panel on a wide window). Web keeps its floor stats, filter and no-table strip; both read the shared derivations of packages/app-shared/src/pos-overview.ts.",
    status: "matched",
    allowedDifferences: {
      Button:
        "web draws its new-bill links as a Link styled with buttonVariants; native's New bill, in the bottom bar or a wide window's header, is ui/button (navigation/0016)",
    },
  },
  {
    native: "src/features/terminal-home/sales-plan.tsx",
    web: [],
    note: "Finito only (navigation/0018): an area's plan in place of its grid on the Sales home, its tables drawn from table-display.ts as the tiles are, the unplaced ones as tiles under it, and the grid/plan switch; the web app has no floor plan.",
    status: "matched",
    allowedDifferences: {
      Badge: "a plan table's count of bills or its payment under way",
      Tabs: "the grid/plan switch, the kit's segmented Tabs as home's mode switch",
      TabsList:
        "the grid/plan switch, the kit's segmented Tabs as home's mode switch",
      TabsTrigger:
        "the grid/plan switch, the kit's segmented Tabs as home's mode switch",
    },
  },
  {
    native: "src/features/terminal-home/table-details.tsx",
    web: [],
    note: "Finito only (navigation/0016): a table's sheet on a phone and its side panel on a wide window; web's tiles list their bills as chips and have no sheet or panel.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the phone's table sheet",
      DialogContent: "the phone's table sheet",
      DialogHeader: "the sheet's table name and what it holds",
      DialogTitle: "the sheet's table name",
      DialogDescription: "what the table holds, under its name",
      Card: "the wide window's side panel, and a single bill's lines in it",
      Button: "Open bill and New bill at this table",
    },
  },
  {
    native: "src/features/terminal-home/table-tile.tsx",
    web: [],
    note: "Finito only (navigation/0016): the home grid's tile, drawn from table-display.ts so an area's plan can draw the same; web's grid keeps its TableTileShell, which native's bill and reservation table pickers still mirror (src/components/table-tile-shell.tsx).",
    status: "matched",
    allowedDifferences: {
      Badge: "a tile's count of bills or its payment under way",
    },
  },
  {
    native: "src/features/terminal-home/terminal-home-page.tsx",
    web: ["apps/web-app/src/features/terminal-home/terminal-home-page.tsx"],
    status: "matched",
    allowedDifferences: {
      SlidingPillTrack:
        "the mode switch is the kit's Tabs, whose pill slides on the native driver (navigation/0004)",
      ToggleGroup:
        "the mode switch is the kit's Tabs, whose pill slides on the native driver (navigation/0004)",
      ToggleGroupItem:
        "the mode switch is the kit's Tabs, whose pill slides on the native driver (navigation/0004)",
      SlidingPillSegmentContent:
        "the mode switch is the kit's Tabs, whose pill slides on the native driver (navigation/0004)",
      Tabs: "the mode switch, web's sliding-pill ToggleGroup (navigation/0004)",
      TabsList:
        "the mode switch, web's sliding-pill ToggleGroup (navigation/0004)",
      TabsTrigger:
        "the mode switch, web's sliding-pill ToggleGroup (navigation/0004)",
    },
  },
  {
    native: "src/features/withdraw/cashu-withdraw-form-step.tsx",
    web: ["apps/web-app/src/features/withdraw/cashu-withdraw-form-step.tsx"],
    status: "matched",
    allowedDifferences: {
      Card: "The common native form renders this shared shell in WithdrawFormFields, while the web Cashu screen owns its Card.",
      CardContent:
        "The common native form renders this shared shell in WithdrawFormFields, while the web Cashu screen owns its CardContent.",
      CardDescription:
        "The common native form renders this shared shell in WithdrawFormFields, while the web Cashu screen owns its CardDescription.",
      CardFooter:
        "The common native form renders this shared shell in WithdrawFormFields, while the web Cashu screen owns its CardFooter.",
      CardHeader:
        "The common native form renders this shared shell in WithdrawFormFields, while the web Cashu screen owns its CardHeader.",
      CardTitle:
        "The common native form renders this shared shell in WithdrawFormFields, while the web Cashu screen owns its CardTitle.",
      FieldError:
        "Quote errors render in the shared native WithdrawFormFields component.",
      FieldGroup:
        "The shared native WithdrawFormFields component groups the common form fields.",
    },
  },
  {
    native: "src/features/withdraw/cashu-withdraw-page.tsx",
    web: ["apps/web-app/src/features/withdraw/cashu-withdraw-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/withdraw/cashu-withdraw-review-step.tsx",
    web: ["apps/web-app/src/features/withdraw/cashu-withdraw-review-step.tsx"],
    status: "matched",
  },
  {
    native: "src/features/withdraw/cashu-send-review-step.tsx",
    web: [],
    status: "matched",
    note: "Finito's review of ecash to a Linky contact (withdraw/0015), which web cannot make; the same review card as the melt's.",
    allowedDifferences: {
      DetailRow: "the recipient, mint, amount, fee and total rows",
      Mono: "an npub recipient, as the melt review shows an invoice",
      SatsWithFiat: "the amounts with their fiat estimate",
      WithdrawReviewCard: "the shared review card with its confirm controls",
    },
  },
  {
    native: "src/features/withdraw/withdraw-detail-page.tsx",
    web: ["apps/web-app/src/features/withdraw/withdraw-detail-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/withdraw/withdraw-form-step.tsx",
    web: [
      "apps/web-app/src/features/withdraw/withdraw-form-step.tsx",
      "apps/web-app/src/features/withdraw/withdraw-amount-field.tsx",
      "apps/web-app/src/features/withdraw/withdraw-all-field.tsx",
    ],
    status: "matched",
    note: "Native has Paste but no 'Use from clipboard' suggestion: web reads the clipboard on open only when the browser grants it without asking, and Android announces every read (iOS and the web build prompt), so native reads it on Paste only.",
    allowedDifferences: {
      CardHeader:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardTitle:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      CardDescription:
        "Finito heads the card from above with a Section, its description the Section's footnote (design/0005); web keeps both inside the card",
      ScanCodeScanner:
        "Native adds QR scanning to fill the same destination field before review.",
    },
  },
  {
    native: "src/features/withdraw/withdraw-history-page.tsx",
    web: ["apps/web-app/src/features/withdraw/withdraw-history-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/withdraw/withdraw-no-account-card.tsx",
    web: ["apps/web-app/src/features/withdraw/withdraw-account.tsx"],
    status: "matched",
  },
  {
    native: "src/features/withdraw/withdraw-page.tsx",
    web: ["apps/web-app/src/features/withdraw/withdraw-page.tsx"],
    status: "matched",
  },
  {
    native: "src/features/withdraw/withdraw-parts.tsx",
    web: [
      "apps/web-app/src/features/withdraw/withdraw-collapsible.tsx",
      "apps/web-app/src/features/withdraw/withdraw-lightning-address.tsx",
      "apps/web-app/src/features/withdraw/withdraw-sats.tsx",
      "apps/web-app/src/features/withdraw/withdraw-status-badge.tsx",
    ],
    status: "matched",
  },
  {
    native: "src/features/withdraw/withdraw-review-step.tsx",
    web: ["apps/web-app/src/features/withdraw/withdraw-review-step.tsx"],
    status: "matched",
    allowedDifferences: {
      CardHeader:
        "Finito heads the card from above with a Section (design/0005); web keeps the title inside it",
      CardTitle:
        "Finito heads the card from above with a Section (design/0005); web keeps the title inside it",
    },
  },
  {
    native: "src/features/shared/library-name-field.tsx",
    web: [],
    note: "Finito only: product library suggestions land in Finito first; the create forms' name field with the product library's suggestions under it.",
    status: "matched",
    allowedDifferences: {
      Combobox: "product library suggestions land in Finito first",
      ComboboxItem: "product library suggestions land in Finito first",
      ComboboxList: "product library suggestions land in Finito first",
      Input: "product library suggestions land in Finito first",
    },
  },
  {
    native: "src/features/shared/item-library-picture.tsx",
    web: [],
    note: "Finito only: product library suggestions land in Finito first; an item form's library product, its picture and name, with Unlink from library.",
    status: "matched",
    allowedDifferences: {
      Button: "product library suggestions land in Finito first",
    },
  },
  {
    native: "src/features/shared/category-combobox.tsx",
    web: ["apps/web-app/src/features/shared/category-combobox.tsx"],
    status: "matched",
    note: "Both apps pick an item's category from a combobox that adds a typed name (catalog/0004); Finito's rows also open a category to rename or delete it, having no categories screen.",
    allowedDifferences: {
      Button:
        "web's trigger is a Button; here the kit's ComboboxTrigger is the filled field, and Button is each row's pencil (catalog/0004)",
    },
  },
  {
    native: "src/features/catalog/items/category-edit-dialog.tsx",
    web: [
      "apps/web-app/src/features/catalog/categories/category-form-page.tsx",
    ],
    status: "matched",
    note: "Finito renames or deletes a category from the item it is chosen on (catalog/0004), in a dialog, where web's category screen edits it inline and deletes it below.",
    allowedDifferences: {
      Card: "web's details card around the name, which the dialog is here",
      CardHeader:
        "web's details card around the name, which the dialog is here",
      CardTitle: "web's details card around the name, which the dialog is here",
      CardDescription:
        "web's details card around the name, which the dialog is here",
      CardContent:
        "web's details card around the name, which the dialog is here",
      FadeHeader: "web's screen title, the dialog's title here",
      FieldGroup:
        "web's form groups its one name field; the dialog has only it",
      Dialog: "the category opened from the item's form rather than a screen",
      DialogContent:
        "the category opened from the item's form rather than a screen",
      DialogHeader: "the dialog's title, web's screen title",
      DialogTitle: "the dialog's title, web's screen title",
      DialogFooter:
        "Save, Cancel and the delete, where web's inline field saves itself, Back leaves and the delete sits below the card",
    },
  },
  {
    native: "src/features/shared/keypad-tile-sheet.tsx",
    web: [],
    note: "Finito only (payment/0041): one keypad tile's sheet, its name, VAT rate and business activity, from the tiles' settings and a long press on home's key; web has no keypad tiles.",
    status: "matched",
    allowedDifferences: {
      Dialog: "the tile's sheet",
      DialogContent: "the tile's sheet",
      DialogHeader: "the sheet's title",
      DialogTitle: "New tile or Edit tile",
      DialogFooter: "Save and Delete tile",
      FieldGroup: "the tile's fields",
      Field: "the name and the VAT rate",
      FieldLabel: "the name and the VAT rate",
      FieldError: "a missing name or rate",
      Input: "the tile's name",
      ToggleGroup: "the VAT rates",
      ToggleGroupItem: "a VAT rate",
      Button: "Save and Delete tile",
    },
  },
  {
    native: "src/features/shared/business-activity-field.tsx",
    web: [],
    status: "matched",
    note: "Finito only: an item's business activity (catalog/0017), behind the account's switch; web has no business activities.",
    allowedDifferences: {
      Field:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      FieldLabel:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      Combobox:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      ComboboxTrigger:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      ComboboxValue:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      ComboboxContent:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      ComboboxInput:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      ComboboxList:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      ComboboxItem:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      Button:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
      FieldDescription:
        "Finito only: web has no business activity field to mirror (catalog/0017)",
    },
  },
  {
    native: "src/features/shared/business-activity-edit-dialog.tsx",
    web: [],
    status: "matched",
    note: "Finito only: renames or deletes a business activity from the item it is chosen on (catalog/0017); web has no business activities.",
    allowedDifferences: {
      Dialog:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      DialogContent:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      DialogHeader:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      DialogTitle:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      DialogDescription:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      Field:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      FieldLabel:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      Input:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      FieldError:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      DialogFooter:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
      Button:
        "Finito only: web has no business activities to rename or delete (catalog/0017)",
    },
  },
  {
    native: "src/features/settings/payment-accounts/bitcoin-settings-page.tsx",
    web: [],
    status: "matched",
    note: "Finito's one Bitcoin method (settings/0003): the Cashu, Lightning address and Spark bodies as tabs to look at, which web lists as three methods, and a switch making the shown wallet the main one.",
    allowedDifferences: {
      FadeHeader: "the screen's title, Bitcoin",
      Tabs: "the wallet to look at, Cashu, the Lightning address or Spark, as Activity's tabs",
      TabsList:
        "the wallet to look at, Cashu, the Lightning address or Spark, as Activity's tabs",
      TabsTrigger:
        "the wallet to look at, Cashu, the Lightning address or Spark, as Activity's tabs",
      Switch:
        "the main-method switch (settings/0003), which web has as a switch per method row",
    },
  },
  {
    native: "src/features/notifications/notification-renderers.tsx",
    web: ["apps/web-app/src/features/notifications/notification-renderers.tsx"],
    status: "matched",
  },
  {
    native: "src/features/notifications/notifications-page.tsx",
    web: ["apps/web-app/src/features/notifications/notifications-page.tsx"],
    status: "matched",
    allowedDifferences: {
      MenuBarSpacer:
        "the room under the bottom bar, which native draws over its stack (MenuBar); web's _terminal layout draws the bar beside the page",
    },
  },
  {
    native: "src/features/settings/home-screen/home-screen-settings-page.tsx",
    web: [
      "apps/web-app/src/features/settings/home-screen/home-screen-settings-page.tsx",
    ],
    status: "matched",
    allowedDifferences: {
      VerticalNav:
        "Finito links the keypad's tiles under the modes, greyed out while the Amount mode is off; web's keypad has no tiles (payment/0041)",
      FieldGroup:
        "each mode is the pictured HomeModeCard onboarding offers, side by side, rather than a group of switch rows",
      InlineEditSwitch:
        "each mode is the pictured HomeModeCard onboarding offers, turned on or off by a tap, over useInlineChoice",
      CardHeader:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardTitle:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
      CardDescription:
        "Finito heads the block with a Section above its card, the description its footnote (design/0005)",
    },
  },
  {
    native: "src/features/shared/home-mode-card.tsx",
    web: [],
    status: "matched",
    note: "One of home's modes as a pictured choice, shared by onboarding's selling step (one mode, as a radio) and the home screen settings (each mode on or off, as a checkbox); web draws the onboarding card inside its selling step and the settings as switches.",
  },
  {
    native: "src/features/shared/wallet-body.tsx",
    web: [],
    status: "matched",
    note: "Fazole's wallet screen shared by the Cashu and Spark wallets: the balance, Withdraw funds while funded, the wallet's rows; web draws each wallet's card on its own.",
    allowedDifferences: {
      Button: "Withdraw funds under the balance",
      VerticalNav: "the wallet's rows",
      Skeleton:
        "the balance's place while it loads, so neither wallet shows a 0 it has not read (settings rule R10)",
    },
  },
  {
    native: "src/features/shared/bitcoin-amount.tsx",
    web: [],
    status: "matched",
    note: "Finito reads every bitcoin amount in one unit at a time, the shop's money or sats, switched by a tap (`bitcoinUnitAtom`); web's SatsWithFiat shows both.",
  },
  {
    native: "src/features/shared/activity-tabs.tsx",
    web: ["apps/web-app/src/features/shared/activity-tabs.tsx"],
    status: "matched",
    allowedDifferences: {
      TabsTriggerText:
        "Finito's Transactions tab draws its name beside the amber count of unpaired money (navigation/0020)",
    },
  },
]

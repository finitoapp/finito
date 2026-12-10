import {
  type BitcoinWallet,
  bitcoinWallets,
  defaultBitcoinWallet,
} from "@payky/app-shared/bitcoin-payment-method"
import { setClosingBitcoinOwner } from "@payky/core/modules/closing/closing-actions"
import { closingSettingsQuery } from "@payky/core/modules/closing/closing-queries"
import { useState } from "react"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { CashuAccountSettingsBody } from "./cashu-account-settings-page.tsx"
import { LightningAddressSettingsBody } from "./lightning-address-settings-page.tsx"
import { SparkAccountSettingsBody } from "./spark-account-settings-page.tsx"
import {
  bitcoinWalletQueries,
  useBitcoinWallet,
  walletLabelKeys,
} from "./use-bitcoin-wallet.ts"

/**
 * Finito's Bitcoin method (settings/0003): the three wallets as Activity's
 * tabs, each tab showing that wallet's settings. The tabs only look; the
 * "Main method" switch on each wallet is what makes it the one the
 * payment screen offers, and turns the previous one off in the same run.
 * The screen opens on the main wallet, or the default while none is. Above
 * the wallets, whether the bitcoin received is the owner's (closing/0006),
 * whichever wallet takes it.
 */
export function BitcoinSettingsPage() {
  usePreloadEvoluQueries([...bitcoinWalletQueries, closingSettingsQuery])
  const { t } = useTranslation()
  const wallet = useBitcoinWallet()
  const [view, setView] = useState<BitcoinWallet>(
    wallet.enabled ?? defaultBitcoinWallet
  )

  return (
    <Screen>
      <FadeHeader title={t("settings.paymentAccounts.method.bitcoin")} />
      <BitcoinOwnerRow />
      <Tabs<BitcoinWallet> value={view} onValueChange={setView}>
        <TabsList>
          {bitcoinWallets.map((value) => (
            <TabsTrigger key={value} value={value}>
              {t(walletLabelKeys[value])}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <MainMethodRow
        wallet={wallet}
        view={view}
        // The Lightning address can only be the main method once one is
        // saved; its form below saves it.
        canSelect={
          view !== "lightningAddress" || wallet.lightningAddress !== undefined
        }
      />
      {view === "cashu" ? (
        <CashuAccountSettingsBody />
      ) : view === "lightningAddress" ? (
        <LightningAddressSettingsBody />
      ) : (
        <SparkAccountSettingsBody />
      )}
    </Screen>
  )
}

/**
 * One row with a switch: on makes `view` the main bitcoin method, off
 * turns bitcoin off altogether, as the Bitcoin switch in the methods list.
 */
function MainMethodRow({
  wallet,
  view,
  canSelect,
}: {
  readonly wallet: ReturnType<typeof useBitcoinWallet>
  readonly view: BitcoinWallet
  readonly canSelect: boolean
}) {
  const { t } = useTranslation()
  const choice = useInlineChoice(wallet.enabled === view, (next) =>
    wallet.select(next ? view : null)
  )

  return (
    <SettingsTileList>
      <SwitchRow
        label={t("settings.bitcoin.mainMethod")}
        checked={choice.value}
        disabled={!canSelect || choice.saving}
        onCheckedChange={(next) => {
          void choice.choose(next)
        }}
      />
    </SettingsTileList>
  )
}

/**
 * Whose the bitcoin received is from the next closing on (closing/0006):
 * the owner's, who pays its money into the till at each closing, or, off,
 * the business's.
 */
function BitcoinOwnerRow() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [settings] = useEvoluQuery(closingSettingsQuery).data
  const choice = useInlineChoice(settings?.bitcoinOwner === "owner", (next) =>
    runToast(async (run) => {
      await run.ok(setClosingBitcoinOwner(next ? "owner" : "business"))
    })
  )

  return (
    <SettingsTileList>
      <SwitchRow
        label={t("settings.bitcoin.ownerKeeps")}
        description={t("settings.bitcoin.ownerKeeps.description")}
        checked={choice.value}
        disabled={choice.saving}
        onCheckedChange={(next) => {
          void choice.choose(next)
        }}
      />
    </SettingsTileList>
  )
}

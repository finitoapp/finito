import { appLabels, appTexts, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")
const csText = appTexts("cs")
const skText = appTexts("sk")
const enText = appTexts("en")

/** Bitcoin over Lightning: the three wallets, taking a payment, withdrawing. */
export const platbyBitcoinem: HelpGuide = {
  category: "payments",
  updated: "2026-12-09",
  related: ["zaloha-uctu", "vraceni-penez"],
  content: {
    cs: {
      title: "Platby bitcoinem a výběry",
      description:
        "Jak přijímat bitcoin přes Lightning, kterou ze tří peněženek zvolit a jak peníze vybrat do jiné peněženky.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                "Zákazník platí přes Lightning: naskenuje QR kód peněženkou v telefonu. Částku aplikace přepočítá na satoshi podle aktuálního kurzu.",
                "Nový podnik má bitcoin zapnutý s vestavěnou peněženkou Spark.",
                "Platby může přijímat Spark, peněženka Cashu, nebo vaše vlastní Lightning adresa.",
                "Ze Sparku a z Cashu peníze vyberete do jiné peněženky.",
              ],
            },
          ],
        },
        {
          id: "penezenky",
          title: "Výběr peněženky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete ${cs("nav.settings")} › ${cs("settings.payments")} › ${cs("settings.paymentAccounts.title")}. Přepínač u řádku ${cs("settings.paymentAccounts.method.bitcoin")} bitcoin zapne nebo vypne, klepnutí na řádek otevře jeho nastavení.`,
                },
                {
                  text: `Vyberte peněženku. Na její kartě zapněte ${cs("settings.bitcoin.mainMethod")}; ostatní dvě se tím vypnou. Lightning adresu jde zapnout, až když je uložená.`,
                },
                {
                  text: `Zkontrolujte zůstatek. Spark i Cashu ukazují zůstatek, tlačítko ${cs("settings.cashuAccount.withdraw")}, ${cs("settings.withdrawals.title")} a ${cs("settings.accountTransactions.title")}.`,
                  shot: {
                    name: "bitcoin-settings",
                    alt: "Peněženka Spark se zůstatkem a tlačítkem Vybrat prostředky",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `${cs("settings.bitcoin.wallet.spark")}: vestavěná peněženka odvozená z obnovovací fráze účtu, takže ji obnoví [záloha účtu](zaloha-uctu). Klíče držíte sami, převody ale závisí na provozovatelích sítě Spark. Podmínky používání doporučují držet v ní jen částky, o které si můžete dovolit přijít.`,
                `${cs("settings.paymentAccounts.method.lightningAddress")}: platby jdou rovnou do vaší vlastní peněženky a aplikace nedrží klíče ani peníze. Adresu uložíte tlačítkem ${cs("settings.lightningAddress.submit")}, po kterém ji aplikace vyzkouší. Peněženka musí umět potvrdit zaplacení, jinak ji aplikace odmítne.`,
                `${cs("settings.paymentAccounts.method.cashu")}: ${cs("settings.cashuAccount.title")}, ecash u mintu, který bitcoin drží za vás. Je to tatáž peněženka, kterou majiteli ukazuje aplikace Linky.`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Zůstatek a výběr ze Sparku jsou vidět, jen když je Spark hlavní metodou. Po přepnutí na jinou peněženku peníze ve Sparku zůstanou a ukážou se zase po přepnutí zpět.",
            },
          ],
        },
        {
          id: "platba",
          title: "Přijetí platby",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Naúčtujte jako obvykle. Klepněte na ${cs("home.pay")} a na obrazovce platby zvolte ${cs("paymentWait.method.bitcoin")}.`,
                },
                {
                  text: "Nechte zákazníka naskenovat QR kód. Klepnutím na částku přepnete mezi korunami a satoshi. Se Sparkem jde na telefonu s NFC zaplatit i přiložením Bolt Card.",
                  shot: {
                    name: "bitcoin-payment",
                    alt: "Platba s QR kódem Lightning faktury",
                  },
                },
                {
                  text: `Počkejte na potvrzení. Jakmile peníze dorazí, ukáže se ${cs("paymentWait.paid")}; se Sparkem zpravidla do vteřiny.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Kurz se určí ve chvíli, kdy vznikne faktura. Pak už peněženka drží satoshi a jejich hodnota v korunách se mění s kurzem.",
                `Faktura Sparku platí 15 minut, faktura z Lightning adresy podle vaší peněženky. U Cashu vytvoříte po vypršení novou tlačítkem ${cs("paymentWait.cashu.newQuote")}.`,
                "Peníze, které dorazí po vypršení faktury, se přesto započítají jako zaplacené.",
                "Lightning faktura má pevnou částku, zaplatit jen část nejde.",
                `U Lightning adresy může přijít varování: „${csText("paymentWait.lightningAddress.unverified")}“`,
                "Připravit bitcoinovou platbu jde jen s připojením k internetu.",
              ],
            },
          ],
        },
        {
          id: "vyber",
          title: "Výběr peněz",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otevřete peněženku. Na kartě Spark nebo Cashu klepněte na ${cs("settings.cashuAccount.withdraw")}.`,
                },
                {
                  text: `Zadejte, kam poslat. Do pole ${cs("withdraw.destination.label")} vložte nebo naskenujte Lightning adresu, Lightning fakturu nebo bitcoinovou adresu.`,
                },
                {
                  text: `Zadejte částku. Celý zůstatek pošlete volbou ${cs("withdraw.all.label")}, u faktury s částkou se částka vyplní sama.`,
                },
                {
                  text: `Zkontrolujte a potvrďte. ${cs("withdraw.review.title")} ukáže poplatek; co poplatek nevyčerpá, zůstane v peněžence. Se zapnutým zámkem PINem ${cs("withdraw.review.confirm")} pokaždé chce PIN majitele.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Ze Sparku: na Lightning adresu, na Lightning fakturu, nebo na bitcoinovou adresu od 10 000 satoshi s volbou rychlosti a poplatku.",
                "Z Cashu: jen přes Lightning, na fakturu s částkou nebo Lightning adresu, případně kontaktu z Linky. Na bitcoinovou adresu ne.",
                "Adresy začínající spark1 a poslání zpět do téže peněženky aplikace odmítne.",
                `Výběr nejde vrátit. Neúspěšný výběr se sám neopakuje: zkontrolujte ${cs("settings.withdrawals.title")} a založte nový.`,
              ],
            },
          ],
        },
        {
          id: "vraceni-a-zaloha",
          title: "Vrácení platby a záloha",
          blocks: [
            {
              kind: "paragraph",
              text: `Bitcoinovou platbu vrátíte ${cs("refund.dialog.method.cashRegister")}, nebo peníze pošlete sami a vrácení jen zaznamenáte. Víc v návodu [Vrácení peněz a zrušení platby](vraceni-penez).`,
            },
            {
              kind: "note",
              tone: "warning",
              text: `Obnovovací fráze účtu obnoví i peněženky Spark a Cashu. Bez ní jsou peníze v nich se ztraceným telefonem pryč, proto [zálohujte účet](zaloha-uctu). Vlastní peněženku Spark (${cs("settings.sparkAccount.wallet.change")}) si zálohujte zvlášť.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Časté otázky",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Proč aplikace odmítla moji Lightning adresu?",
                  answer:
                    "Peněženka za adresou neumí potvrdit, že je faktura zaplacená. Taková peněženka s aplikací fungovat nemůže; použijte jinou, nebo vestavěný Spark.",
                },
                {
                  question: "Můžu bitcoin úplně vypnout?",
                  answer: `Ano, přepínačem u řádku ${cs("settings.paymentAccounts.method.bitcoin")} v ${cs("settings.paymentAccounts.title")}. Peníze v peněženkách zůstanou.`,
                },
                {
                  question: "Jak se bitcoinová platba eviduje v EET?",
                  answer:
                    "Jako každá jiná tržba, v hodnotě, která dorazila. Víc v návodu [Nastavení EET](nastaveni-eet).",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Platby bitcoinom a výbery",
      description:
        "Ako prijímať bitcoin cez Lightning, ktorú z troch peňaženiek zvoliť a ako peniaze vybrať do inej peňaženky.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                "Zákazník platí cez Lightning: naskenuje QR kód peňaženkou v telefóne. Sumu aplikácia prepočíta na satoshi podľa aktuálneho kurzu.",
                "Nový podnik má bitcoin zapnutý so vstavanou peňaženkou Spark.",
                "Platby môže prijímať Spark, peňaženka Cashu alebo vaša vlastná Lightning adresa.",
                "Zo Sparku a z Cashu peniaze vyberiete do inej peňaženky.",
              ],
            },
          ],
        },
        {
          id: "penezenky",
          title: "Výber peňaženky",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte ${sk("nav.settings")} › ${sk("settings.payments")} › ${sk("settings.paymentAccounts.title")}. Prepínač pri riadku ${sk("settings.paymentAccounts.method.bitcoin")} bitcoin zapne alebo vypne, ťuknutie na riadok otvorí jeho nastavenia.`,
                },
                {
                  text: `Vyberte peňaženku. Na jej karte zapnite ${sk("settings.bitcoin.mainMethod")}; ostatné dve sa tým vypnú. Lightning adresu sa dá zapnúť, až keď je uložená.`,
                },
                {
                  text: `Skontrolujte zostatok. Spark aj Cashu ukazujú zostatok, tlačidlo ${sk("settings.cashuAccount.withdraw")}, ${sk("settings.withdrawals.title")} a ${sk("settings.accountTransactions.title")}.`,
                  shot: {
                    name: "bitcoin-settings",
                    alt: "Peňaženka Spark so zostatkom a tlačidlom Vybrať prostriedky",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `${sk("settings.bitcoin.wallet.spark")}: vstavaná peňaženka odvodená z obnovovacej frázy účtu, takže ju obnoví [záloha účtu](zaloha-uctu). Kľúče držíte sami, prevody však závisia od prevádzkovateľov siete Spark. Podmienky používania odporúčajú držať v nej len sumy, o ktoré si môžete dovoliť prísť.`,
                `${sk("settings.paymentAccounts.method.lightningAddress")}: platby idú rovno do vašej vlastnej peňaženky a aplikácia nedrží kľúče ani peniaze. Adresu uložíte tlačidlom ${sk("settings.lightningAddress.submit")}, po ktorom ju aplikácia vyskúša. Peňaženka musí vedieť potvrdiť zaplatenie, inak ju aplikácia odmietne.`,
                `${sk("settings.paymentAccounts.method.cashu")}: ${sk("settings.cashuAccount.title")}, ecash u mintu, ktorý bitcoin drží za vás. Je to tá istá peňaženka, ktorú majiteľovi ukazuje aplikácia Linky.`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Zostatok a výber zo Sparku sú vidieť, len keď je Spark hlavnou metódou. Po prepnutí na inú peňaženku peniaze v Sparku zostanú a ukážu sa znova po prepnutí späť.",
            },
          ],
        },
        {
          id: "platba",
          title: "Prijatie platby",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Naúčtujte ako zvyčajne. Ťuknite na ${sk("home.pay")} a na obrazovke platby zvoľte ${sk("paymentWait.method.bitcoin")}.`,
                },
                {
                  text: "Nechajte zákazníka naskenovať QR kód. Ťuknutím na sumu prepnete medzi menou a satoshi. So Sparkom sa dá na telefóne s NFC zaplatiť aj priložením Bolt Card.",
                  shot: {
                    name: "bitcoin-payment",
                    alt: "Platba s QR kódom Lightning faktúry",
                  },
                },
                {
                  text: `Počkajte na potvrdenie. Hneď ako peniaze prídu, ukáže sa ${sk("paymentWait.paid")}; so Sparkom spravidla do sekundy.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Kurz sa určí vo chvíli, keď vznikne faktúra. Potom už peňaženka drží satoshi a ich hodnota sa mení s kurzom.",
                `Faktúra Sparku platí 15 minút, faktúra z Lightning adresy podľa vašej peňaženky. Pri Cashu vytvoríte po vypršaní novú tlačidlom ${sk("paymentWait.cashu.newQuote")}.`,
                "Peniaze, ktoré prídu po vypršaní faktúry, sa aj tak započítajú ako zaplatené.",
                "Lightning faktúra má pevnú sumu, zaplatiť len časť nejde.",
                `Pri Lightning adrese môže prísť varovanie: „${skText("paymentWait.lightningAddress.unverified")}“`,
                "Pripraviť bitcoinovú platbu sa dá len s pripojením na internet.",
              ],
            },
          ],
        },
        {
          id: "vyber",
          title: "Výber peňazí",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Otvorte peňaženku. Na karte Spark alebo Cashu ťuknite na ${sk("settings.cashuAccount.withdraw")}.`,
                },
                {
                  text: `Zadajte, kam poslať. Do poľa ${sk("withdraw.destination.label")} vložte alebo naskenujte Lightning adresu, Lightning faktúru alebo bitcoinovú adresu.`,
                },
                {
                  text: `Zadajte sumu. Celý zostatok pošlete voľbou ${sk("withdraw.all.label")}, pri faktúre so sumou sa suma vyplní sama.`,
                },
                {
                  text: `Skontrolujte a potvrďte. ${sk("withdraw.review.title")} ukáže poplatok; čo poplatok nevyčerpá, zostane v peňaženke. So zapnutým zámkom PINom ${sk("withdraw.review.confirm")} zakaždým chce PIN majiteľa.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "Zo Sparku: na Lightning adresu, na Lightning faktúru alebo na bitcoinovú adresu od 10 000 satoshi s voľbou rýchlosti a poplatku.",
                "Z Cashu: len cez Lightning, na faktúru so sumou alebo Lightning adresu, prípadne kontaktu z Linky. Na bitcoinovú adresu nie.",
                "Adresy začínajúce spark1 a poslanie späť do tej istej peňaženky aplikácia odmietne.",
                `Výber nejde vrátiť. Neúspešný výber sa sám neopakuje: skontrolujte ${sk("settings.withdrawals.title")} a založte nový.`,
              ],
            },
          ],
        },
        {
          id: "vraceni-a-zaloha",
          title: "Vrátenie platby a záloha",
          blocks: [
            {
              kind: "paragraph",
              text: `Bitcoinovú platbu vrátite ${sk("refund.dialog.method.cashRegister")}, alebo peniaze pošlete sami a vrátenie len zaznamenáte. Viac v návode [Vrátenie peňazí a zrušenie platby](vraceni-penez).`,
            },
            {
              kind: "note",
              tone: "warning",
              text: `Obnovovacia fráza účtu obnoví aj peňaženky Spark a Cashu. Bez nej sú peniaze v nich so strateným telefónom preč, preto [zálohujte účet](zaloha-uctu). Vlastnú peňaženku Spark (${sk("settings.sparkAccount.wallet.change")}) si zálohujte zvlášť.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Časté otázky",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Prečo aplikácia odmietla moju Lightning adresu?",
                  answer:
                    "Peňaženka za adresou nevie potvrdiť, že je faktúra zaplatená. Taká peňaženka s aplikáciou fungovať nemôže; použite inú alebo vstavaný Spark.",
                },
                {
                  question: "Môžem bitcoin úplne vypnúť?",
                  answer: `Áno, prepínačom pri riadku ${sk("settings.paymentAccounts.method.bitcoin")} v ${sk("settings.paymentAccounts.title")}. Peniaze v peňaženkách zostanú.`,
                },
                {
                  question: "Ako sa bitcoinová platba eviduje v EET?",
                  answer:
                    "Ako každá iná tržba, v hodnote, ktorá prišla. Viac v návode [Nastavenie EET](nastaveni-eet).",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "Bitcoin payments and withdrawals",
      description:
        "How to accept bitcoin over Lightning, which of the three wallets to choose, and how to withdraw to another wallet.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                "The customer pays over Lightning by scanning a QR code with the wallet on their phone. The app converts the amount to satoshis at the current rate.",
                "A new business has bitcoin on, with the built-in Spark wallet.",
                "Payments can go to Spark, to a Cashu wallet, or to your own Lightning address.",
                "You can withdraw from Spark and Cashu to another wallet.",
              ],
            },
          ],
        },
        {
          id: "penezenky",
          title: "Choosing a wallet",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open ${en("nav.settings")} › ${en("settings.payments")} › ${en("settings.paymentAccounts.title")}. The switch on the ${en("settings.paymentAccounts.method.bitcoin")} row turns bitcoin on or off, and tapping the row opens its settings.`,
                },
                {
                  text: `Choose a wallet. On its tab, turn on ${en("settings.bitcoin.mainMethod")}; that turns the other two off. A Lightning address can be turned on only once it is saved.`,
                },
                {
                  text: `Check the balance. Spark and Cashu show the balance, ${en("settings.cashuAccount.withdraw")}, ${en("settings.withdrawals.title")} and ${en("settings.accountTransactions.title")}.`,
                  shot: {
                    name: "bitcoin-settings",
                    alt: "The Spark wallet with its balance and the Withdraw funds button",
                  },
                },
              ],
            },
            {
              kind: "list",
              items: [
                `${en("settings.bitcoin.wallet.spark")}: the built-in wallet, derived from your account's recovery phrase, so [backing up the account](zaloha-uctu) backs it up too. You hold the keys, but transfers depend on the Spark network's operators. The Terms of Service advise keeping only amounts you can afford to lose in it.`,
                `${en("settings.paymentAccounts.method.lightningAddress")}: payments go straight to your own wallet, and the app holds no keys and no money. Save the address with ${en("settings.lightningAddress.submit")}, which tries it first. The wallet must be able to confirm a payment, or the app refuses it.`,
                `${en("settings.paymentAccounts.method.cashu")}: the ${en("settings.cashuAccount.title")}, ecash at a mint that holds the bitcoin for you. It is the same wallet the owner sees in the Linky app.`,
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Spark's balance and withdrawals show only while Spark is the main method. After you switch to another wallet, the money stays in Spark and shows again when you switch back.",
            },
          ],
        },
        {
          id: "platba",
          title: "Taking a payment",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Charge as usual. Tap ${en("home.pay")} and choose ${en("paymentWait.method.bitcoin")} on the payment screen.`,
                },
                {
                  text: "Let the customer scan the QR code. Tap the amount to switch between your currency and satoshis. With Spark, on a phone with NFC, the customer can also tap a Bolt Card.",
                  shot: {
                    name: "bitcoin-payment",
                    alt: "A payment with the Lightning invoice's QR code",
                  },
                },
                {
                  text: `Wait for the confirmation. As soon as the money arrives, ${en("paymentWait.paid")} shows; with Spark, usually within a second.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "The rate is set when the invoice is made. From then on the wallet holds satoshis, whose value moves with the rate.",
                `A Spark invoice lasts 15 minutes; one from a Lightning address, as long as your wallet sets. With Cashu, make a new one after it expires with ${en("paymentWait.cashu.newQuote")}.`,
                "Money that arrives after the invoice expired still counts as paid.",
                "A Lightning invoice has a fixed amount, so it can't be paid in part.",
                `With a Lightning address you may see this warning: "${enText("paymentWait.lightningAddress.unverified")}"`,
                "Preparing a bitcoin payment needs an internet connection.",
              ],
            },
          ],
        },
        {
          id: "vyber",
          title: "Withdrawing",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Open the wallet. On the Spark or Cashu tab, tap ${en("settings.cashuAccount.withdraw")}.`,
                },
                {
                  text: `Enter where to send it. In ${en("withdraw.destination.label")}, paste or scan a Lightning address, a Lightning invoice or a bitcoin address.`,
                },
                {
                  text: `Enter the amount. ${en("withdraw.all.label")} sends the whole balance, and an invoice with an amount fills it in for you.`,
                },
                {
                  text: `Review and confirm. ${en("withdraw.review.title")} shows the fee; whatever the fee doesn't use stays in the wallet. With the PIN lock on, ${en("withdraw.review.confirm")} asks for the owner's PIN every time.`,
                },
              ],
            },
            {
              kind: "list",
              items: [
                "From Spark: to a Lightning address, a Lightning invoice, or a bitcoin address from 10,000 satoshis, with a choice of speed and fee.",
                "From Cashu: over Lightning only, to an invoice with an amount or a Lightning address, or to a Linky contact. Not to a bitcoin address.",
                "The app refuses addresses starting with spark1, and sending back to the same wallet.",
                `A withdrawal can't be reversed. A failed one isn't retried by itself: check ${en("settings.withdrawals.title")} and start a new one.`,
              ],
            },
          ],
        },
        {
          id: "vraceni-a-zaloha",
          title: "Refunds and backup",
          blocks: [
            {
              kind: "paragraph",
              text: `Refund a bitcoin payment with ${en("refund.dialog.method.cashRegister")}, or send the money yourself and just record the refund. More in [Refunds and cancelling a payment](vraceni-penez).`,
            },
            {
              kind: "note",
              tone: "warning",
              text: `The account's recovery phrase also restores the Spark and Cashu wallets. Without it, their money is gone with a lost phone, so [back up your account](zaloha-uctu). Back up your own Spark wallet (${en("settings.sparkAccount.wallet.change")}) separately.`,
            },
          ],
        },
        {
          id: "caste-otazky",
          title: "Frequently asked questions",
          blocks: [
            {
              kind: "faq",
              items: [
                {
                  question: "Why did the app refuse my Lightning address?",
                  answer:
                    "The wallet behind it can't confirm that an invoice was paid. Such a wallet can't work with the app; use another one, or the built-in Spark.",
                },
                {
                  question: "Can I turn bitcoin off completely?",
                  answer: `Yes, with the switch on the ${en("settings.paymentAccounts.method.bitcoin")} row in ${en("settings.paymentAccounts.title")}. The money in the wallets stays.`,
                },
                {
                  question: "How is a bitcoin payment reported to EET?",
                  answer:
                    "Like any other sale, at the value that arrived. More in [Setting up EET](nastaveni-eet).",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}

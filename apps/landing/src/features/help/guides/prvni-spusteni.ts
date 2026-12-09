import { appLabels, type HelpGuide } from "../help-guide.ts"

const cs = appLabels("cs")
const sk = appLabels("sk")
const en = appLabels("en")

/** Onboarding a new business, screen by screen. */
export const prvniSpusteni: HelpGuide = {
  category: "start",
  updated: "2026-12-09",
  related: ["instalace", "prvni-platba", "zaloha-uctu"],
  content: {
    cs: {
      title: "První spuštění: založení podniku",
      description:
        "Co vyplnit při prvním spuštění: název podniku, bankovní účet pro QR platby a způsob prodeje. Zabere to pár minut a vše jde později změnit.",
      sections: [
        {
          id: "v-kostce",
          title: "V kostce",
          blocks: [
            {
              kind: "list",
              items: [
                `Při prvním spuštění zvolte ${cs("onboarding.welcome.new")}, nebo ${cs("onboarding.welcome.restore")}, pokud už účet máte.`,
                "Vyplníte název podniku a číslo účtu, na který chcete přijímat QR platby.",
                "Vyberete, jestli zákazníkovi zadáváte částku, nebo přidáváte položky na účet.",
                "Všechno jde později změnit v nastavení.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "Co budete potřebovat",
          blocks: [
            {
              kind: "list",
              items: [
                "Nainstalovanou aplikaci, viz [návod k instalaci](instalace).",
                "Číslo bankovního účtu nebo IBAN, na který chcete přijímat platby.",
                "Pokud prodáváte položky z nabídky, jejich ceny. Pro začátek stačí ty nejprodávanější.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Postup",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na úvodní obrazovce klepněte na ${cs("onboarding.welcome.new")}.`,
                  shot: {
                    name: "welcome",
                    alt: "Úvodní obrazovka s volbami Nový podnik a Už mám účet",
                  },
                },
                {
                  text: `V kroku ${cs("onboarding.setup.title")} vyplňte ${cs("onboarding.setup.name.label")}. Zákazník ho uvidí jako jméno příjemce platby. Do pole ${cs("onboarding.setup.account.label")} zadejte číslo účtu, například 2000145399/0800, nebo IBAN a klepněte na ${cs("onboarding.continue")}.`,
                  shot: {
                    name: "business-setup",
                    alt: "Nastavení podniku s názvem podniku a číslem účtu",
                  },
                },
                {
                  text: `V kroku ${cs("onboarding.selling.title")} vyberte ${cs("onboarding.selling.numpad.title")}, pokud zákazníkovi jen zadáváte, kolik platí, nebo ${cs("onboarding.selling.pos.title")}, pokud na účet přidáváte položky z nabídky. ${cs("onboarding.selling.tips.label")} nechte zapnuté, pokud chcete zákazníkům nabízet spropitné.`,
                  shot: {
                    name: "selling",
                    alt: "Volba způsobu prodeje: Částka, nebo Účty, a přepínač spropitného",
                  },
                },
                {
                  text: `Když zvolíte ${cs("onboarding.selling.pos.title")}, může vám aplikace nabídnout hotovou nabídku pod nadpisem ${cs("onboarding.starterPack.title")}. Vyberte tu, která se vašemu podniku blíží, a doplňte ceny. Produkty bez ceny se nepřidají. Nebo zvolte ${cs("onboarding.starterPack.empty")}.`,
                  shot: {
                    name: "starter-pack",
                    alt: "Hotová nabídka produktů s poli pro ceny",
                  },
                },
                {
                  text: `Klepněte na ${cs("onboarding.finish")}. Otevře se hlavní obrazovka a můžete přijmout [první platbu](prvni-platba).`,
                  shot: {
                    name: "home",
                    alt: "Hlavní obrazovka s klávesnicí pro zadání částky",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Než začnete přijímat platby, [zazálohujte obnovovací frázi](zaloha-uctu). Bez ní účet po ztrátě nebo výměně telefonu nepůjde obnovit.",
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
                  question: "Musím zadat bankovní účet?",
                  answer:
                    "Ne, je nepovinný. Bez něj ale nebude k dispozici platba převodem přes QR kód. Účet můžete doplnit později v nastavení.",
                },
                {
                  question: "Můžu později přepnout mezi Částkou a Účty?",
                  answer:
                    "Ano, v nastavení. Zapnout můžete i obojí a mezi nimi pak přepínáte na hlavní obrazovce.",
                },
                {
                  question: "Potřebuji e-mail nebo registraci?",
                  answer:
                    "Ne. Účet vznikne přímo v aplikaci. Jeho klíčem je 20 slov obnovovací fráze, a proto si ji [zazálohujte](zaloha-uctu).",
                },
              ],
            },
          ],
        },
      ],
    },
    sk: {
      title: "Prvé spustenie: založenie podniku",
      description:
        "Čo vyplniť pri prvom spustení: názov podniku, bankový účet na QR platby a spôsob predaja. Zaberie to pár minút a všetko sa dá neskôr zmeniť.",
      sections: [
        {
          id: "v-kostce",
          title: "V skratke",
          blocks: [
            {
              kind: "list",
              items: [
                `Pri prvom spustení zvoľte ${sk("onboarding.welcome.new")}, alebo ${sk("onboarding.welcome.restore")}, ak už účet máte.`,
                "Vyplníte názov podniku a číslo účtu, na ktorý chcete prijímať QR platby.",
                "Vyberiete, či zákazníkovi zadávate sumu, alebo pridávate položky na účet.",
                "Všetko sa dá neskôr zmeniť v nastaveniach.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "Čo budete potrebovať",
          blocks: [
            {
              kind: "list",
              items: [
                "Nainštalovanú aplikáciu, pozri [návod na inštaláciu](instalace).",
                "Číslo bankového účtu alebo IBAN, na ktorý chcete prijímať platby.",
                "Ak predávate položky z ponuky, ich ceny. Na začiatok stačia tie najpredávanejšie.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Postup",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `Na úvodnej obrazovke ťuknite na ${sk("onboarding.welcome.new")}.`,
                  shot: {
                    name: "welcome",
                    alt: "Úvodná obrazovka s voľbami Nový podnik a Už mám účet",
                  },
                },
                {
                  text: `V kroku ${sk("onboarding.setup.title")} vyplňte ${sk("onboarding.setup.name.label")}. Zákazník ho uvidí ako meno príjemcu platby. Do poľa ${sk("onboarding.setup.account.label")} zadajte číslo účtu alebo IBAN a ťuknite na ${sk("onboarding.continue")}.`,
                  shot: {
                    name: "business-setup",
                    alt: "Nastavenie podniku s názvom podniku a číslom účtu",
                  },
                },
                {
                  text: `V kroku ${sk("onboarding.selling.title")} vyberte ${sk("onboarding.selling.numpad.title")}, ak zákazníkovi len zadávate, koľko platí, alebo ${sk("onboarding.selling.pos.title")}, ak na účet pridávate položky z ponuky. ${sk("onboarding.selling.tips.label")} nechajte zapnuté, ak chcete zákazníkom ponúkať prepitné.`,
                  shot: {
                    name: "selling",
                    alt: "Voľba spôsobu predaja: Suma alebo Účty, a prepínač prepitného",
                  },
                },
                {
                  text: `Keď zvolíte ${sk("onboarding.selling.pos.title")}, môže vám aplikácia ponúknuť hotovú ponuku pod nadpisom ${sk("onboarding.starterPack.title")}. Vyberte tú, ktorá sa vášmu podniku blíži, a doplňte ceny. Produkty bez ceny sa nepridajú. Alebo zvoľte ${sk("onboarding.starterPack.empty")}.`,
                  shot: {
                    name: "starter-pack",
                    alt: "Hotová ponuka produktov s poľami na ceny",
                  },
                },
                {
                  text: `Ťuknite na ${sk("onboarding.finish")}. Otvorí sa hlavná obrazovka a môžete prijať [prvú platbu](prvni-platba).`,
                  shot: {
                    name: "home",
                    alt: "Hlavná obrazovka s klávesnicou na zadanie sumy",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Skôr než začnete prijímať platby, [zálohujte obnovovaciu frázu](zaloha-uctu). Bez nej účet po strate alebo výmene telefónu nepôjde obnoviť.",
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
                  question: "Musím zadať bankový účet?",
                  answer:
                    "Nie, je nepovinný. Bez neho však nebude k dispozícii platba prevodom cez QR kód. Účet môžete doplniť neskôr v nastaveniach.",
                },
                {
                  question: "Môžem neskôr prepnúť medzi Sumou a Účtami?",
                  answer:
                    "Áno, v nastaveniach. Zapnúť môžete aj oboje a medzi nimi potom prepínate na hlavnej obrazovke.",
                },
                {
                  question: "Potrebujem e-mail alebo registráciu?",
                  answer:
                    "Nie. Účet vznikne priamo v aplikácii. Jeho kľúčom je 20 slov obnovovacej frázy, a preto si ju [zálohujte](zaloha-uctu).",
                },
              ],
            },
          ],
        },
      ],
    },
    en: {
      title: "First start: setting up your business",
      description:
        "What to fill in on the first start: your business name, the bank account for QR payments and how you sell. It takes a few minutes, and you can change everything later.",
      sections: [
        {
          id: "v-kostce",
          title: "In short",
          blocks: [
            {
              kind: "list",
              items: [
                `On the first start, choose ${en("onboarding.welcome.new")}, or ${en("onboarding.welcome.restore")} if you have one.`,
                "You fill in your business name and the account you want QR payments to go to.",
                "You choose whether you type the amount the customer pays or add items to a bill.",
                "You can change all of it later in the settings.",
              ],
            },
          ],
        },
        {
          id: "co-budete-potrebovat",
          title: "What you need",
          blocks: [
            {
              kind: "list",
              items: [
                "The app installed, see [the installation guide](instalace).",
                "The number or IBAN of the bank account you want payments to go to.",
                "If you sell items from a menu, their prices. Your best sellers are enough to start with.",
              ],
            },
          ],
        },
        {
          id: "postup",
          title: "Step by step",
          blocks: [
            {
              kind: "steps",
              items: [
                {
                  text: `On the welcome screen, tap ${en("onboarding.welcome.new")}.`,
                  shot: {
                    name: "welcome",
                    alt: "The welcome screen with New business and I already have an account",
                  },
                },
                {
                  text: `On ${en("onboarding.setup.title")}, fill in ${en("onboarding.setup.name.label")}. Customers see it as the payment recipient's name. Type the account number or IBAN into ${en("onboarding.setup.account.label")} and tap ${en("onboarding.continue")}.`,
                  shot: {
                    name: "business-setup",
                    alt: "Business setup with the business name and the account number",
                  },
                },
                {
                  text: `On ${en("onboarding.selling.title")}, choose ${en("onboarding.selling.numpad.title")} if you only type what the customer pays, or ${en("onboarding.selling.pos.title")} if you add items from a menu to a bill. Leave ${en("onboarding.selling.tips.label")} on if you want to offer customers a tip.`,
                  shot: {
                    name: "selling",
                    alt: "Choosing how you sell: Amount or Bills, and the tips switch",
                  },
                },
                {
                  text: `If you choose ${en("onboarding.selling.pos.title")}, the app may offer you a ready-made menu under ${en("onboarding.starterPack.title")}. Pick the one closest to your business and fill in the prices. Products without a price are left out. Or choose ${en("onboarding.starterPack.empty")}.`,
                  shot: {
                    name: "starter-pack",
                    alt: "A ready-made menu of products with fields for their prices",
                  },
                },
                {
                  text: `Tap ${en("onboarding.finish")}. The main screen opens, ready for [your first payment](prvni-platba).`,
                  shot: {
                    name: "home",
                    alt: "The main screen with the keypad for typing an amount",
                  },
                },
              ],
            },
            {
              kind: "note",
              tone: "warning",
              text: "Before you take payments, [back up the recovery phrase](zaloha-uctu). Without it the account cannot be restored after you lose or replace your phone.",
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
                  question: "Do I have to enter a bank account?",
                  answer:
                    "No, it is optional. Without it, though, customers cannot pay by bank transfer with a QR code. You can add the account later in the settings.",
                },
                {
                  question: "Can I switch between Amount and Bills later?",
                  answer:
                    "Yes, in the settings. You can also turn both on and switch between them on the main screen.",
                },
                {
                  question: "Do I need an e-mail address or to sign up?",
                  answer:
                    "No. The account is made right in the app. Its 20-word recovery phrase is its key, so [back it up](zaloha-uctu).",
                },
              ],
            },
          ],
        },
      ],
    },
  },
}

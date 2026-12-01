import type { SiteTemplate } from "../site-template"
import { BasicHome } from "./basic-home"
import { BasicMenu } from "./basic-menu"

/**
 * The first template: a business's card, with its opening hours and one
 * offer as its menu page.
 */
export const basicTemplate: SiteTemplate = {
  manifest: {
    contract: 1,
    template: "basic",
    revision: "1",
    name: { en: "Basic", cs: "Základní", sk: "Základná", vi: "Cơ bản" },
    fields: [
      {
        key: "name",
        type: "text",
        required: true,
        maxLength: 255,
        label: {
          en: "Business name",
          cs: "Název podniku",
          sk: "Názov podniku",
          vi: "Tên cơ sở",
        },
      },
      {
        key: "tagline",
        type: "text",
        maxLength: 120,
        label: {
          en: "Tagline",
          cs: "Podtitul",
          sk: "Podtitul",
          vi: "Khẩu hiệu",
        },
      },
      {
        key: "about",
        type: "longText",
        maxLength: 2000,
        label: {
          en: "About the business",
          cs: "O podniku",
          sk: "O podniku",
          vi: "Giới thiệu",
        },
      },
      {
        key: "address",
        type: "text",
        label: { en: "Address", cs: "Adresa", sk: "Adresa", vi: "Địa chỉ" },
      },
      {
        key: "showMap",
        type: "boolean",
        default: true,
        label: {
          en: "Link the address to a map",
          cs: "Odkázat adresu na mapu",
          sk: "Prepojiť adresu s mapou",
          vi: "Liên kết địa chỉ với bản đồ",
        },
      },
      {
        key: "phone",
        type: "phone",
        label: {
          en: "Phone",
          cs: "Telefon",
          sk: "Telefón",
          vi: "Số điện thoại",
        },
      },
      {
        key: "email",
        type: "email",
        label: { en: "Email", cs: "E-mail", sk: "E-mail", vi: "Email" },
      },
      {
        key: "instagram",
        type: "url",
        label: {
          en: "Instagram profile",
          cs: "Profil na Instagramu",
          sk: "Profil na Instagrame",
          vi: "Trang Instagram",
        },
      },
      {
        key: "facebook",
        type: "url",
        label: {
          en: "Facebook page",
          cs: "Stránka na Facebooku",
          sk: "Stránka na Facebooku",
          vi: "Trang Facebook",
        },
      },
      {
        key: "hours",
        type: "openingHours",
        label: {
          en: "Opening hours",
          cs: "Otevírací doba",
          sk: "Otváracie hodiny",
          vi: "Giờ mở cửa",
        },
      },
      {
        key: "menu",
        type: "offer",
        label: {
          en: "Menu",
          cs: "Nabídka",
          sk: "Ponuka",
          vi: "Thực đơn",
        },
      },
      {
        key: "colorScheme",
        type: "select",
        label: {
          en: "Colours",
          cs: "Barvy",
          sk: "Farby",
          vi: "Màu sắc",
        },
        options: [
          {
            value: "auto",
            label: {
              en: "As the visitor's device",
              cs: "Podle zařízení návštěvníka",
              sk: "Podľa zariadenia návštevníka",
              vi: "Theo thiết bị của khách",
            },
          },
          {
            value: "light",
            label: { en: "Light", cs: "Světlé", sk: "Svetlé", vi: "Sáng" },
          },
          {
            value: "dark",
            label: { en: "Dark", cs: "Tmavé", sk: "Tmavé", vi: "Tối" },
          },
        ],
      },
    ],
  },
  pages: { "": BasicHome, menu: BasicMenu },
}

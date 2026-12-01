import { basicTemplate } from "./basic/basic-template"
import type { SiteTemplate, SiteTemplateName } from "./site-template"

/** Every template a site can be created with, by the name its record holds. */
export const templates = {
  basic: basicTemplate,
} satisfies Record<SiteTemplateName, SiteTemplate>

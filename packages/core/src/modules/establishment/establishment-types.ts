import { id } from "@evolu/common"

import { standardSchemaToZod } from "../../zod-utils.ts"

export const EstablishmentIdRaw = id("Establishment")
export const EstablishmentId = standardSchemaToZod(EstablishmentIdRaw)
export type EstablishmentId = typeof EstablishmentIdRaw.Output

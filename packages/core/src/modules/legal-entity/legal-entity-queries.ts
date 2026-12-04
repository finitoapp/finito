import { createQuery } from "../../evolu/schema.ts"
import { documentImageId, legalEntityId } from "./legal-entity-utils.ts"

export const legalEntityQuery = createQuery((db) =>
  db.selectFrom("legalEntity").selectAll().where("id", "=", legalEntityId)
)

export const documentImageQuery = createQuery((db) =>
  db.selectFrom("documentImage").selectAll().where("id", "=", documentImageId)
)

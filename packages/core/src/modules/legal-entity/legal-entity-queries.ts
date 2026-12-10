import { createQuery } from "../../evolu/schema.ts"
import { documentImageId, legalEntityId } from "./legal-entity-utils.ts"

/** The legal entity as one flat row, its Czech columns joined in. */
export const legalEntityQuery = createQuery((db) =>
  db
    .selectFrom("legalEntity")
    .leftJoin("legalEntityCz", "legalEntityCz.id", "legalEntity.id")
    .selectAll("legalEntity")
    .select([
      "legalEntityCz.registrationNumber",
      "legalEntityCz.registrationNumberEntered",
      "legalEntityCz.documentsIssuedFrom",
    ])
    .where("legalEntity.id", "=", legalEntityId)
)

export const documentImageQuery = createQuery((db) =>
  db.selectFrom("documentImage").selectAll().where("id", "=", documentImageId)
)

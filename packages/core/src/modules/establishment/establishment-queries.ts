import { createQuery } from "../../evolu/schema.ts"
import { establishmentId } from "./establishment-utils.ts"

export const establishmentQuery = createQuery((db) =>
  db.selectFrom("establishment").selectAll().where("id", "=", establishmentId)
)

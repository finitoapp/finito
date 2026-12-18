import { type UnitCode, unitCodes } from "./catalog-item-types.ts"

const czechUnitNames = {
  GRM: "g",
  KGM: "kg",
  TNE: "t",
  MLT: "ml",
  LTR: "l",
  MTR: "m",
  MTK: "m²",
  MTQ: "m³",
  HUR: "hod",
} satisfies Record<UnitCode, string>

export const czechUnitName = (unit: string): string => {
  const code = unitCodes.find((known) => known === unit)
  return code === undefined ? unit : czechUnitNames[code]
}

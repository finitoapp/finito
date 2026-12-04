// The product library of the flows that need one (catalog/0011's panel and
// queue, the starter packs): the unit tests' small library, a café's
// coffees, a pastry and a bar's beers, served apart from the library host
// the build points at, which answers 404 so every other flow goes without a
// library. The `fake` bridge action's `productLibrary=fixture` sends the
// app's library request here (src/e2e/e2e-fetch.ts). Its pictures are not
// served: the rows show the muted slot.
import { testProductLibrary } from "@payky/core/testing/product-library"
import type { MockHandler } from "./mock-handler.ts"

export const productLibraryMock: MockHandler = (_request, url) =>
  url.pathname === "/product-library-fixture/v1/library.json"
    ? Response.json(testProductLibrary)
    : undefined

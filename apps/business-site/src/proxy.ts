import { type NextRequest, NextResponse } from "next/server"
import { loadHostEnv } from "./server/site-env"
import { routeSiteRequest } from "./server/site-host"

/** Sends each host to its routes (`routeSiteRequest`). */
export const proxy = (request: NextRequest): NextResponse => {
  const route = routeSiteRequest({
    host: request.headers.get("host") ?? "",
    pathname: request.nextUrl.pathname,
    allowDevHosts: loadHostEnv().VERCEL_ENV !== "production",
  })
  switch (route.type) {
    case "rewrite": {
      const url = request.nextUrl.clone()
      url.pathname = route.pathname
      return NextResponse.rewrite(url)
    }
    case "redirect":
      return NextResponse.redirect(route.url)
    case "pass":
      return NextResponse.next()
    case "notFound":
      return new NextResponse("Not found", { status: 404 })
  }
}

// Next's own assets are served on every host.
export const config = { matcher: "/((?!_next/).*)" }

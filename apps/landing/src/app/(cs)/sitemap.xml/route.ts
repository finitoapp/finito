import { renderSitemap } from "@/core/landing-head.ts"

export const dynamic = "force-static"

export function GET() {
  return new Response(renderSitemap(), {
    headers: { "content-type": "application/xml" },
  })
}

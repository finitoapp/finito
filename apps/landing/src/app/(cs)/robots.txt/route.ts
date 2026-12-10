import { renderRobots } from "@/core/landing-head.ts"

export const dynamic = "force-static"

export function GET() {
  return new Response(renderRobots(), {
    headers: { "content-type": "text/plain" },
  })
}

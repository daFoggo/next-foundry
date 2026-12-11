import type { Instrumentation } from "next"

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  const message = err instanceof Error ? err.message : String(err)
  const digest =
    typeof err === "object" && err !== null && "digest" in err
      ? String(err.digest)
      : undefined

  // Next.js control flow and prerender bail-outs are not failures.
  if (
    message.includes("NEXT_REDIRECT") ||
    message.includes("NEXT_NOT_FOUND") ||
    digest === "DYNAMIC_SERVER_USAGE" ||
    digest === "HANGING_PROMISE_REJECTION"
  )
    return

  // Route, method and digest only: no credentials, no business data (docs/advanced-patterns.md §4.2).
  console.error(
    "[SERVER_ERROR]",
    JSON.stringify({
      message,
      digest,
      path: request.path,
      method: request.method,
      routeType: context.routeType,
    })
  )
}

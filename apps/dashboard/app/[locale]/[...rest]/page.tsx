import { notFound } from "next/navigation"

/** An unmatched path renders `not-found.tsx` inside the locale layout. */
export default function CatchAll() {
  notFound()
}

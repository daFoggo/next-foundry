import { notFound } from "next/navigation"

// This route always throws a 404 before Next can validate a navigation target.
export const instant = false

export default function CatchAll() {
  notFound()
}

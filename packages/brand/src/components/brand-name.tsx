import type { ComponentProps } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { BRAND_NAME } from "../config"

/** The product name as live text in the mono font (`--font-mono`), so it follows the theme. */
function BrandName({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="brand-name"
      className={cn("font-mono font-semibold tracking-tight", className)}
      {...props}
    >
      {BRAND_NAME}
    </span>
  )
}

export { BrandName }

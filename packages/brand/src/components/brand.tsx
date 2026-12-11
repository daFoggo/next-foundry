import type { ComponentProps } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { BrandName } from "./brand-name"
import { LogoMark, type LogoMarkProps } from "./logo-mark"

type BrandProps = ComponentProps<"span"> & { tone?: LogoMarkProps["tone"] }

/** The mark and the name side by side. The name is the accessible label; the mark is decoration. */
function Brand({ tone, className, ...props }: BrandProps) {
  return (
    <span
      data-slot="brand"
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      <LogoMark tone={tone} />
      <BrandName />
    </span>
  )
}

export { Brand }

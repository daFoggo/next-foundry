"use client"

import { ThemeProvider as NextThemesProvider } from "@wrksz/themes/next"
import type { ComponentProps } from "react"

export function ThemeProvider(
  props: ComponentProps<typeof NextThemesProvider>
) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    />
  )
}

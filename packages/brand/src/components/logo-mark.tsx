import { useId, type ComponentProps } from "react"

import { cn } from "@workspace/ui/lib/utils"

// Colourways from assets/colors.json. Use "white" on dark backgrounds.
const TONES = {
  indigo: {
    lid: "#b9c6ff",
    left: "#5468f2",
    right: "#2d3cb8",
    wall: "#4656d8",
    depth: "#121a5c",
  },
  white: {
    lid: "#ffffff",
    left: "#cfd3de",
    right: "#9ea4b6",
    wall: "#9aa1b5",
    depth: "#151824",
  },
} as const

const BLOCK =
  "M-5.63 -40.74 Q0 -44 5.63 -40.74 L32.37 -25.26 Q38 -22 38 -15.5 L38 15.5 Q38 22 32.37 25.26 L5.63 40.74 Q0 44 -5.63 40.74 L-32.37 25.26 Q-38 22 -38 15.5 L-38 -15.5 Q-38 -22 -32.37 -25.26 Z"
const SPARK =
  "M0 -13.85 Q4.08 -2.35 24 0 Q4.08 2.35 0 13.85 Q-4.08 2.35 -24 0 Q-4.08 -2.35 0 -13.85 Z"

type LogoMarkProps = Omit<ComponentProps<"svg">, "children"> & {
  tone?: keyof typeof TONES
  /** Accessible name. Leave it out when the mark sits next to the product name. */
  title?: string
}

/** The block-and-spark mark: the base you build on, with the spark cut into its lid. */
function LogoMark({
  tone = "indigo",
  title,
  className,
  ...props
}: LogoMarkProps) {
  const id = useId()
  const block = `${id}-block`
  const spark = `${id}-spark`
  const c = TONES[tone]
  return (
    <svg
      data-slot="logo-mark"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-46 -46 92 92"
      className={cn("size-6 shrink-0", className)}
      {...(title ? { role: "img" } : { "aria-hidden": true })}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <clipPath id={block}>
          <path d={BLOCK} />
        </clipPath>
        <clipPath id={spark}>
          <path d={SPARK} />
        </clipPath>
      </defs>
      <path d={BLOCK} fill={c.right} />
      <g clipPath={`url(#${block})`}>
        <path d="M-60 -34.74 L0 0 L0 60 L-60 60 Z" fill={c.left} />
        <path d="M60 -34.74 L0 0 L0 60 L60 60 Z" fill={c.right} />
        <path d="M-60 -34.74 L0 0 L60 -34.74 L60 -60 L-60 -60 Z" fill={c.lid} />
      </g>
      <g transform="translate(0 -22)">
        <path d={SPARK} fill={c.wall} />
        <g clipPath={`url(#${spark})`}>
          <path d={SPARK} fill={c.depth} transform="translate(0 4.5)" />
        </g>
      </g>
    </svg>
  )
}

export { LogoMark, type LogoMarkProps }

import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Brand } from "../components/brand"
import { BrandName } from "../components/brand-name"
import { LogoMark } from "../components/logo-mark"
import { BRAND_NAME } from "../config"

describe("LogoMark", () => {
  it("is decorative unless it has a title", () => {
    expect(renderToStaticMarkup(<LogoMark />)).toContain('aria-hidden="true"')
    const titled = renderToStaticMarkup(<LogoMark title="Home" />)
    expect(titled).toContain('role="img"')
    expect(titled).toContain("<title>Home</title>")
    expect(titled).not.toContain("aria-hidden")
  })

  it("gives every instance its own clip-path ids", () => {
    const ids = (html: string) =>
      [...html.matchAll(/clipPath id="([^"]+)"/g)].map((m) => m[1])
    const both = ids(
      renderToStaticMarkup(
        <>
          <LogoMark />
          <LogoMark />
        </>
      )
    )
    expect(both).toHaveLength(4)
    expect(new Set(both).size).toBe(4)
  })

  it("switches colours with the tone", () => {
    expect(renderToStaticMarkup(<LogoMark tone="white" />)).toContain("#ffffff")
    expect(renderToStaticMarkup(<LogoMark />)).toContain("#5468f2")
  })
})

describe("BrandName", () => {
  it("is live text in the mono font", () => {
    const html = renderToStaticMarkup(<BrandName />)
    expect(html).toContain(BRAND_NAME)
    expect(html).toContain("font-mono")
  })
})

describe("Brand", () => {
  it("pairs the mark with the name and names the mark once", () => {
    const html = renderToStaticMarkup(<Brand />)
    expect(html).toContain(BRAND_NAME)
    expect(html).toContain('aria-hidden="true"')
  })
})

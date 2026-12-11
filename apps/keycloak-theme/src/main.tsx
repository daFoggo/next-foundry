import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./styles.css"
import { KcPage } from "./kc.gen"

// `pnpm dev` previews a page with mock data: open /?page=login.ftl (any pageId) and add &lang=vi, &error=1.
// eslint-disable-next-line turbo/no-undeclared-env-vars -- Vite's build mode, not a runtime env var
if (import.meta.env.DEV && !window.kcContext) {
  const { mockKcContext } = await import("./login/mock")
  window.kcContext = mockKcContext(new URLSearchParams(location.search))
}

// Follow the visitor's color scheme.
document.documentElement.classList.toggle(
  "dark",
  matchMedia("(prefers-color-scheme: dark)").matches
)

const root = document.getElementById("root")
if (!root) throw new Error("Missing #root element")

createRoot(root).render(
  <StrictMode>
    {window.kcContext ? <KcPage kcContext={window.kcContext} /> : null}
  </StrictMode>
)

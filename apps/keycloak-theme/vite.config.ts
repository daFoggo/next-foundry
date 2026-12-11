import react from "@vitejs/plugin-react"
import { keycloakify } from "keycloakify/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    react(),
    keycloakify({
      themeName: "foundry",
      // Login pages only; the account console stays Keycloak's.
      accountThemeImplementation: "none",
      keycloakVersionTargets: {
        "22-to-25": false,
        "all-other-versions": "foundry-keycloak-theme.jar",
      },
    }),
  ],
})

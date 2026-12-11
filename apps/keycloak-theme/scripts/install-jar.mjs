// Copies the built theme into a Keycloak providers folder. Set KEYCLOAK_PROVIDERS_DIR to its path.
import { copyFileSync, existsSync } from "node:fs"
import { join, resolve } from "node:path"
import process from "node:process"

const JAR = "foundry-keycloak-theme.jar"
// eslint-disable-next-line turbo/no-undeclared-env-vars -- read by this local install step, not a turbo task
const dir = process.env.KEYCLOAK_PROVIDERS_DIR
if (!dir) {
  console.log(
    `Built dist_keycloak/${JAR}. Set KEYCLOAK_PROVIDERS_DIR to install it.`
  )
  process.exit(0)
}
const target = resolve(dir)
if (!existsSync(target)) {
  console.error(`No providers folder at ${target}.`)
  process.exit(1)
}
copyFileSync(
  new URL(`../dist_keycloak/${JAR}`, import.meta.url),
  join(target, JAR)
)
console.log(`Installed ${JAR} into ${target}. Restart Keycloak to load it.`)

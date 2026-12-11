// .agents/skills is the source; Claude Code reads .claude/skills. Regenerate the copy (gitignored).
import { cpSync, existsSync, rmSync } from "node:fs"

if (existsSync(".agents/skills")) {
  rmSync(".claude/skills", { recursive: true, force: true })
  cpSync(".agents/skills", ".claude/skills", { recursive: true })
}

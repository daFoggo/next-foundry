# Test audit and source archive

Approved by the owner on 2026-12-14.

1. Review all 104 Vitest and 11 Playwright cases. Consolidate overlapping checks while preserving observable behavior, direct localized entry and independent failures.
2. Strengthen weak tests at the permission, invoice and authentication boundaries. Preserve checks for sensitive failures. Change no application behavior.
3. Export the current source, including uncommitted changes, workspace configuration, examples, documentation and lockfile. Exclude machine-specific settings, private environment files, dependency trees and build products.
4. Verify the archive after extraction with a clean frozen install, checks and build. Verify browser and HTTP behavior. Provide a SHA-256 checksum.

## Areas of concern

The workspace has unrelated changes and deleted files. A release made from HEAD would restore removed screens and omit current guides. The ZIP is a source snapshot without Git history. Public development examples remain in the archive.

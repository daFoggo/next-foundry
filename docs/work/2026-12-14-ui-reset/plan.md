# UI reset plan

Approved by the owner on 2026-12-14.

1. Reduce web and shared packages to text and shadcn button links. Check language navigation and external destinations. Follow internationalization and package export rules.
2. Remove dashboard screens and keep the session check under a local Suspense boundary. Check anonymous redirects, localized errors and API denials. Follow routing and DAL rules.
3. Use Keycloakify defaults and align ports in scripts, deployment and CI. Check the preview in both languages.
4. Update active guides, run pnpm check and pnpm build, then verify behavior and review the diff. Follow the writing standard.

This plan records work already underway when the owner requested SDLC.

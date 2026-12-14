# UI reset

Approved by the owner on 2026-12-14.

1. Web on port 3000 shows the project name, a short description, English and Vietnamese links, and links to Dashboard and the local Keycloak preview. Preserve the selected language.
2. Dashboard on port 3001 redirects anonymous visitors to a text placeholder. No custom sign-in form, account UI or invoice screens remain. The invoices API still rejects anonymous requests with JSON 401.
3. Keycloak preview on port 3002 uses the default Keycloakify login pages. Keep Vietnamese support.
4. Unknown localized routes show a plain translated error. No page-wide loading indicator appears.

## Areas of concern

Removing the sign-in UI leaves password and SSO actions without a browser entry point. Production hides the preview unless configured. Existing Keycloak realms may need updated client origins.

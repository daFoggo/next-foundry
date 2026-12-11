import { definePermissions } from "@workspace/auth/permissions"

/** Role to permission matrix. Roles come from the verified token (`AUTH_ROLES_CLAIM`); the backend enforces the same rules. */
export const { roles, permissionsOf, can } = definePermissions({
  admin: ["invoices:read", "invoices:write"],
  member: ["invoices:read", "invoices:write"],
  viewer: ["invoices:read"],
})

export type Permission = Parameters<typeof can>[1]

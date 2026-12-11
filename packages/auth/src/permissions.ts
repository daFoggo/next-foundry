/**
 * Who may do what, as data. An app declares its roles and permissions once (apps/dashboard/config/permissions.ts)
 * and asks `can(session.roles, permission)`. Roles come from the verified token (`AUTH_ROLES_CLAIM`), never from
 * data a user can edit. A role the matrix does not list grants nothing (least privilege). The UI and the DAL only
 * fail early: the backend enforces the same rules again.
 */
export function definePermissions<
  const Role extends string,
  const Permission extends string,
>(matrix: Record<Role, readonly Permission[]>) {
  const roles = Object.keys(matrix) as Role[]

  function permissionsOf(held: readonly string[]): Permission[] {
    const all = new Set<Permission>()
    for (const role of held)
      if (Object.hasOwn(matrix, role))
        for (const permission of matrix[role as Role]) all.add(permission)
    return [...all]
  }

  return {
    roles,
    matrix,
    permissionsOf,
    can: (held: readonly string[], permission: Permission) =>
      permissionsOf(held).includes(permission),
  }
}

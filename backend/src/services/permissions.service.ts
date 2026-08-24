/**
 * Devuelve los códigos de permiso de un rol.
 * Si el rol tiene hasAllPermissions=true (OWNER, SUPER_ADMIN), se
 * devuelven TODOS los permisos activos del sistema — incluidos los
 * que se creen en el futuro, sin necesidad de asignación explícita.
 *
 * Recibe el cliente Prisma como parámetro (no lo importa directo)
 * porque se usa tanto desde el login (systemPrisma, sin tenant aún)
 * como desde requests autenticados normales (req.prisma).
 */

import { CACHE_TTL, getOrSetCache } from "@/utils/cacheUtil";
import { PrismaClient } from "@prisma/client";

export async function getRolePermissionCodes(
  prisma: PrismaClient | any,
  roleId: bigint
): Promise<string[]> {
  const cacheKey = `role:${roleId}:permissions`;
 
  return getOrSetCache(cacheKey, CACHE_TTL.LONG, async () => {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) return [];
 
    if (role.hasAllPermissions) {
      const allPermissions = await prisma.permission.findMany({
        where: { isActive: true },
        select: { code: true },
      });
      return allPermissions.map((p: { code: string }) => p.code);
    }
 
    const rolePermissions = await prisma.rolePermission.findMany({
      where: { roleId },
      include: { permission: { select: { code: true, isActive: true } } },
    });
 
    return rolePermissions
      .filter((rp: any) => rp.permission.isActive)
      .map((rp: any) => rp.permission.code);
  });
}
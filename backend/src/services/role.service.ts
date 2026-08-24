import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import { AppError } from '@/utils/appError';
import { getRolePermissionCodes } from '@/services/permissions.service';
import { getOrSetCache, invalidateCache, CACHE_TTL } from '@/utils/cacheUtil';

export const PERMISSION_CATALOG_CACHE_KEY = 'catalog:permissions';
const BOARD_PERMISSION_PREFIX = 'ordenes_estado.';

export interface RoleRow {
  uuid: string;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  isSystem: boolean;
  hasAllPermissions: boolean;
  permissionCount: number;
  userCount: number;
  hasBoardPermissions: boolean; // true si algún permiso es "ordenes_estado.*"
}

export interface RoleDetail extends RoleRow {
  permissionCodes: string[];
}

export interface ModuleWithPermissions {
  name: string;
  label: string;
  icon: string;
  color: string;
  permissions: { code: string; name: string }[];
}

export interface SaveRoleInput {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  permissionCodes: string[];
}

export async function getPermissionCatalog(
  req: AuthenticatedRequestInterface
): Promise<ModuleWithPermissions[]> {
  return getOrSetCache(PERMISSION_CATALOG_CACHE_KEY, CACHE_TTL.LONG, async () => {
    const modules = await req.prisma!.module.findMany({
      where: { isActive: true },
      orderBy: { position: 'asc' },
      include: { permissions: { where: { isActive: true } } },
    });

    return modules.map(m => ({
      name: m.name,
      label: m.label,
      icon: m.icon,
      color: m.color,
      permissions: m.permissions.map(p => ({ code: p.code, name: p.name })),
    }));
  });
}

export async function listRoles(req: AuthenticatedRequestInterface): Promise<RoleRow[]> {
  const roles = await req.prisma!.role.findMany({
    where: { isActive: true, name: { not: 'SUPER_ADMIN' } },
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    include: { _count: { select: { permissions: true, users: true } } },
  });

  const rows: RoleRow[] = [];
  for (const r of roles) {
    const codes = await getRolePermissionCodes(req.prisma!, r.id); // ya cacheado por rol
    rows.push({
      uuid: r.uuid,
      name: r.name,
      description: r.description,
      color: r.color,
      icon: r.icon,
      isSystem: r.isSystem,
      hasAllPermissions: r.hasAllPermissions,
      permissionCount: r.hasAllPermissions ? -1 : r._count.permissions,
      userCount: r._count.users,
      hasBoardPermissions: !r.hasAllPermissions && codes.some(c => c.startsWith(BOARD_PERMISSION_PREFIX)),
    });
  }

  return rows;
}

export async function getRoleDetail(
  req: AuthenticatedRequestInterface,
  roleUuid: string
): Promise<RoleDetail> {
  const role = await req.prisma!.role.findUnique({ where: { uuid: roleUuid } });
  if (!role) throw new AppError('Rol no encontrado', 404);

  const permissionCodes = await getRolePermissionCodes(req.prisma!, role.id);
  const counts = await req.prisma!.role.findUnique({
    where: { id: role.id },
    include: { _count: { select: { permissions: true, users: true } } },
  });

  return {
    uuid: role.uuid,
    name: role.name,
    description: role.description,
    color: role.color,
    icon: role.icon,
    isSystem: role.isSystem,
    hasAllPermissions: role.hasAllPermissions,
    permissionCount: role.hasAllPermissions ? -1 : counts!._count.permissions,
    userCount: counts!._count.users,
    hasBoardPermissions: !role.hasAllPermissions && permissionCodes.some(c => c.startsWith(BOARD_PERMISSION_PREFIX)),
    permissionCodes,
  };
}

async function resolveHasAllPermissions(
  req: AuthenticatedRequestInterface,
  permissionCodes: string[]
): Promise<boolean> {
  const totalActive = await req.prisma!.permission.count({ where: { isActive: true } });
  return totalActive > 0 && permissionCodes.length === totalActive;
}

export async function createRole(
  req: AuthenticatedRequestInterface,
  data: SaveRoleInput
): Promise<RoleDetail> {
  if (!req.user?.companyId) {
    throw new AppError('Usuario sin empresa asignada', 403);
  }

  const hasAllPermissions = await resolveHasAllPermissions(req, data.permissionCodes);

  const role = await req.prisma!.role.create({
    data: {
      companyId: BigInt(req.user.companyId),
      name: data.name,
      description: data.description || null,
      color: data.color || '#6366f1',
      icon: data.icon || 'badge',
      isSystem: false,
      hasAllPermissions,
    },
  });

  if (!hasAllPermissions) {
    await assignPermissions(req, role.id, data.permissionCodes);
  }

  return getRoleDetail(req, role.uuid);
}

export async function updateRole(
  req: AuthenticatedRequestInterface,
  roleUuid: string,
  data: SaveRoleInput
): Promise<RoleDetail> {
  const role = await req.prisma!.role.findUnique({ where: { uuid: roleUuid } });
  if (!role) throw new AppError('Rol no encontrado', 404);
  if (role.isSystem) throw new AppError('No se pueden editar los roles de sistema', 403);

  const hasAllPermissions = await resolveHasAllPermissions(req, data.permissionCodes);

  await req.prisma!.role.update({
    where: { id: role.id },
    data: {
      name: data.name,
      description: data.description || null,
      color: data.color,
      icon: data.icon,
      hasAllPermissions,
    },
  });

  await req.prisma!.rolePermission.deleteMany({ where: { roleId: role.id } });
  if (!hasAllPermissions) {
    await assignPermissions(req, role.id, data.permissionCodes);
  }

  await invalidateCache(`role:${role.id}:permissions`);

  return getRoleDetail(req, roleUuid);
}

export async function deleteRole(req: AuthenticatedRequestInterface, roleUuid: string): Promise<void> {
  const role = await req.prisma!.role.findUnique({
    where: { uuid: roleUuid },
    include: { _count: { select: { users: true } } },
  });
  if (!role) throw new AppError('Rol no encontrado', 404);
  if (role.isSystem) throw new AppError('No se pueden eliminar los roles de sistema', 403);
  if (role._count.users > 0) {
    throw new AppError(
      `Este rol tiene ${role._count.users} usuario(s) asignado(s). Reasígnalos antes de eliminar el rol.`,
      409
    );
  }

  await req.prisma!.role.delete({ where: { id: role.id } });
  await invalidateCache(`role:${role.id}:permissions`);
}

async function assignPermissions(
  req: AuthenticatedRequestInterface,
  roleId: bigint,
  codes: string[]
): Promise<void> {
  if (codes.length === 0) return;

  const permissions = await req.prisma!.permission.findMany({
    where: { code: { in: codes }, isActive: true },
  });

  await req.prisma!.rolePermission.createMany({
    data: permissions.map(p => ({ roleId, permissionId: p.id })),
  });
}
import bcrypt from 'bcryptjs';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import { CreateUserInput, UpdateUserInput, UserRow, UserDetail } from '@/interface/userInterface';
import { AppError } from '@/utils/appError';
import { config } from '@/config/env';

function toRow(user: any): UserRow {
  return {
    uuid: user.uuid,
    name: user.name,
    email: user.email,
    phone: user.phone,
    type: user.type,
    isActive: user.isActive,
    role: user.role ? { uuid: user.role.uuid, name: user.role.name } : null,
    branches: (user.branches ?? []).map((ub: any) => ({ uuid: ub.branch.uuid, name: ub.branch.name })),
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
  };
}

function toDetail(user: any): UserDetail {
  return {
    ...toRow(user),
    dni: user.dni,
    birthDate: user.birthDate?.toISOString().split('T')[0] ?? null,
    gender: user.gender,
    address: user.address,
    hireDate: user.hireDate?.toISOString().split('T')[0] ?? null,
    salary: user.salary ? Number(user.salary) : null,
    shift: user.shift,
    emergencyContact: user.emergencyContact,
    emergencyPhone: user.emergencyPhone,
    emergencyRelation: user.emergencyRelation,
    vehicleType: user.vehicleType,
    vehiclePlate: user.vehiclePlate,
    licenseNumber: user.licenseNumber,
    licenseExpiry: user.licenseExpiry?.toISOString().split('T')[0] ?? null,
    notes: user.notes,
    boardStationUuids: (user.boardStations ?? []).map((bs: any) => bs.station.uuid),
  };
}

const USER_INCLUDE = {
  role: true,
  branches: { include: { branch: true } },
  boardStations: { include: { station: true } },
} as const;

export async function listUsers(req: AuthenticatedRequestInterface): Promise<UserRow[]> {
  const users = await req.prisma!.user.findMany({
    include: USER_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
  return users.map(toRow);
}

export async function getUserDetail(req: AuthenticatedRequestInterface, userUuid: string): Promise<UserDetail> {
  const user = await req.prisma!.user.findUnique({
    where: { uuid: userUuid },
    include: USER_INCLUDE,
  });
  if (!user) throw new AppError('Usuario no encontrado', 404);
  return toDetail(user);
}

/** Resuelve una lista de branchUuids a sus IDs internos, validando que existan. */
async function resolveBranchIds(req: AuthenticatedRequestInterface, branchUuids?: string[]): Promise<bigint[]> {
  if (!branchUuids || branchUuids.length === 0) return [];
  const branches = await req.prisma!.branch.findMany({ where: { uuid: { in: branchUuids } } });
  if (branches.length !== branchUuids.length) {
    throw new AppError('Una o más sucursales indicadas no existen', 400);
  }
  return branches.map(b => b.id);
}

/** Resuelve una lista de station uuids a sus IDs internos, validando que existan. */
async function resolveStationIds(req: AuthenticatedRequestInterface, stationUuids?: string[]): Promise<bigint[]> {
  if (!stationUuids || stationUuids.length === 0) return [];
  const stations = await req.prisma!.boardStation.findMany({ where: { uuid: { in: stationUuids } } });
  if (stations.length !== stationUuids.length) {
    throw new AppError('Una o más estaciones indicadas no existen', 400);
  }
  return stations.map(s => s.id);
}

export async function createUser(
  req: AuthenticatedRequestInterface,
  data: CreateUserInput
): Promise<UserRow> {
  if (!req.user?.companyId) {
    throw new AppError('Usuario sin empresa asignada', 403);
  }

  const existing = await req.prisma!.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError('Ya existe un usuario con este correo', 409);
  }

  // El rol solo aplica (y es obligatorio) para STAFF; DRIVER nunca tiene rol
  let roleId: bigint | null = null;
  if (data.type === 'STAFF') {
    if (!data.roleUuid) throw new AppError('Debes asignar un rol al empleado', 400);

    const role = await req.prisma!.role.findUnique({ where: { uuid: data.roleUuid } });
    if (!role) throw new AppError('El rol indicado no existe', 400);
    if (role.companyId !== null && role.companyId.toString() !== req.user.companyId) {
      throw new AppError('El rol indicado no pertenece a tu empresa', 403);
    }
    roleId = role.id;
  }

  const branchIds = await resolveBranchIds(req, data.branchUuids);
  const stationIds = await resolveStationIds(req, data.boardStationUuids);

  const passwordHash = await bcrypt.hash(data.password, config.BCRYPT_SALT_ROUNDS);

  const user = await req.prisma!.user.create({
    data: {
      companyId: BigInt(req.user.companyId),
      roleId,
      type: data.type,
      name: data.name,
      email: data.email,
      passwordHash,
      phone: data.phone || null,
      dni: data.dni || null,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      gender: data.gender || null,
      address: data.address || null,
      hireDate: data.hireDate ? new Date(data.hireDate) : null,
      salary: data.salary ?? null,
      shift: data.shift || null,
      emergencyContact: data.emergencyContact || null,
      emergencyPhone: data.emergencyPhone || null,
      emergencyRelation: data.emergencyRelation || null,
      vehicleType: data.type === 'DRIVER' ? data.vehicleType || null : null,
      vehiclePlate: data.type === 'DRIVER' ? data.vehiclePlate || null : null,
      licenseNumber: data.type === 'DRIVER' ? data.licenseNumber || null : null,
      licenseExpiry: data.type === 'DRIVER' && data.licenseExpiry ? new Date(data.licenseExpiry) : null,
      notes: data.notes || null,
      branches: branchIds.length > 0 ? { create: branchIds.map(branchId => ({ branchId })) } : undefined,
      boardStations: stationIds.length > 0 ? { create: stationIds.map(stationId => ({ stationId })) } : undefined,
    },
    include: USER_INCLUDE,
  });

  return toRow(user);
}

export async function updateUser(
  req: AuthenticatedRequestInterface,
  userUuid: string,
  data: UpdateUserInput
): Promise<UserRow> {
  const existing = await req.prisma!.user.findUnique({ where: { uuid: userUuid } });
  if (!existing) throw new AppError('Usuario no encontrado', 404);

  let roleId: bigint | undefined;
  if (data.roleUuid) {
    const role = await req.prisma!.role.findUnique({ where: { uuid: data.roleUuid } });
    if (!role) throw new AppError('El rol indicado no existe', 400);
    roleId = role.id;
  }

  const user = await req.prisma!.$transaction(async tx => {
    const updated = await tx.user.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        phone: data.phone,
        roleId,
        isActive: data.isActive,
        dni: data.dni,
        birthDate: data.birthDate ? new Date(data.birthDate) : undefined,
        gender: data.gender,
        address: data.address,
        hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
        salary: data.salary,
        shift: data.shift,
        emergencyContact: data.emergencyContact,
        emergencyPhone: data.emergencyPhone,
        emergencyRelation: data.emergencyRelation,
        vehicleType: data.vehicleType,
        vehiclePlate: data.vehiclePlate,
        licenseNumber: data.licenseNumber,
        licenseExpiry: data.licenseExpiry ? new Date(data.licenseExpiry) : undefined,
        notes: data.notes,
      },
    });

    // Si mandaron branchUuids, se reemplaza la lista completa (más simple que un diff)
    if (data.branchUuids !== undefined) {
      const branchIds = await resolveBranchIds(req, data.branchUuids);
      await tx.userBranch.deleteMany({ where: { userId: existing.id } });
      if (branchIds.length > 0) {
        await tx.userBranch.createMany({ data: branchIds.map(branchId => ({ userId: existing.id, branchId })) });
      }
    }

    // Mismo patrón para estaciones del tablero
    if (data.boardStationUuids !== undefined) {
      const stationIds = await resolveStationIds(req, data.boardStationUuids);
      await tx.userBoardStation.deleteMany({ where: { userId: existing.id } });
      if (stationIds.length > 0) {
        await tx.userBoardStation.createMany({ data: stationIds.map(stationId => ({ userId: existing.id, stationId })) });
      }
    }

    return updated;
  });

  return getUserDetail(req, user.uuid);
}

/** "Eliminar" un usuario en realidad lo desactiva — nunca se borra (preserva historial de auditoría/órdenes creadas). */
export async function deactivateUser(req: AuthenticatedRequestInterface, userUuid: string): Promise<void> {
  const existing = await req.prisma!.user.findUnique({ where: { uuid: userUuid } });
  if (!existing) throw new AppError('Usuario no encontrado', 404);

  if (existing.id.toString() === req.user?.id) {
    throw new AppError('No puedes desactivar tu propia cuenta', 400);
  }

  await req.prisma!.user.update({ where: { id: existing.id }, data: { isActive: false } });
}
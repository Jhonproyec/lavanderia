import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import { AppError } from '@/utils/appError';

export interface CreateBranchServiceInput {
  name: string;
  price: number;
}

export interface CreateBranchScheduleInput {
  weekday: number;
  isClosed: boolean;
  openTime?: string | null;
  closeTime?: string | null;
}

export interface CreateBranchStationInput {
  key: string;
  label: string;
  icon?: string | null;
  color?: string | null;
  position: number;
  enabled: boolean;
  expectedMinutes: number;
}

export interface CreateBranchInput {
  branchName: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
  managerUuid?: string;
  services?: CreateBranchServiceInput[];
  schedule?: CreateBranchScheduleInput[];
  stations?: CreateBranchStationInput[];
}

export interface BranchResult {
  uuid: string;
  name: string;
  email: string | null;
  address: string | null;
  city: string | null;
  zipCode: string | null;
  phone: string | null;
  isMain: boolean;
  isActive: boolean;
  manager: { uuid: string; name: string } | null;
  services: string[];
  servicesCopied: number;
  scheduleCopied: boolean;
  stationsCopied: number;
}

export interface UpdateBranchInput {
  branchName?: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
  managerUuid?: string | null;
  services?: CreateBranchServiceInput[];
  schedule?: CreateBranchScheduleInput[];
  stations?: CreateBranchStationInput[];
}

export interface BranchStationDetail {
  uuid: string;
  key: string;
  label: string;
  icon: string | null;
  color: string | null;
  position: number;
  enabled: boolean;
  expectedMinutes: number;
}

export interface BranchDetail extends BranchResult {
  servicesDetailed: { name: string; price: number }[];
  scheduleDetailed: { weekday: number; isClosed: boolean; openTime: string | null; closeTime: string | null }[];
  stationsDetailed: BranchStationDetail[];
}

export async function createBranch(
  req: AuthenticatedRequestInterface,
  data: CreateBranchInput
): Promise<BranchResult> {
  if (!req.user?.companyId) {
    throw new AppError('Usuario sin empresa asignada', 403);
  }

  let managerId: bigint | undefined;
  if (data.managerUuid) {
    const manager = await req.prisma!.user.findUnique({ where: { uuid: data.managerUuid } });
    if (!manager) throw new AppError('El gerente indicado no existe', 400);
    managerId = manager.id;
  }

  const branch = await req.prisma!.branch.create({
    data: {
      companyId: BigInt(req.user.companyId),
      name: data.branchName,
      email: data.branchEmail || null,
      address: data.branchAddress || null,
      city: data.branchCity || null,
      zipCode: data.branchZipCode || null,
      phone: data.branchPhone || null,
      managerId: managerId ?? null,
      isMain: false,
    },
  });

  let servicesCopied = 0;
  let scheduleCopied = false;
  let stationsCopied = 0;

  const hasManualServices = data.services && data.services.length > 0;
  const hasManualSchedule = data.schedule && data.schedule.length > 0;
  const hasManualStations = data.stations && data.stations.length > 0;

  if (hasManualServices) {
    await req.prisma!.service.createMany({
      data: data.services!.map(s => ({
        branchId: branch.id,
        name: s.name,
        price: s.price,
        isActive: true,
      })),
    });
    servicesCopied = data.services!.length;
  }

  if (hasManualSchedule) {
    await req.prisma!.branchSchedule.createMany({
      data: data.schedule!.map(d => ({
        branchId: branch.id,
        weekday: d.weekday,
        isClosed: d.isClosed,
        openTime: d.isClosed ? null : d.openTime ?? null,
        closeTime: d.isClosed ? null : d.closeTime ?? null,
      })),
    });
    scheduleCopied = true;
  }

  if (hasManualStations) {
    await req.prisma!.boardStation.createMany({
      data: data.stations!.map(s => ({
        branchId: branch.id,
        key: s.key,
        label: s.label,
        icon: s.icon ?? null,
        color: s.color ?? null,
        position: s.position,
        enabled: s.enabled,
        expectedMinutes: s.expectedMinutes,
      })),
    });
    stationsCopied = data.stations!.length;
  }

  if (!hasManualServices || !hasManualSchedule || !hasManualStations) {
    const mainBranch = await req.prisma!.branch.findFirst({
      where: { isMain: true, id: { not: branch.id } },
      include: { services: true, schedule: true, boardStations: true },
    });

    if (mainBranch) {
      if (!hasManualServices && mainBranch.services.length > 0) {
        await req.prisma!.service.createMany({
          data: mainBranch.services.map(s => ({
            branchId: branch.id,
            name: s.name,
            price: s.price,
            isActive: s.isActive,
          })),
        });
        servicesCopied = mainBranch.services.length;
      }
      if (!hasManualSchedule && mainBranch.schedule.length > 0) {
        await req.prisma!.branchSchedule.createMany({
          data: mainBranch.schedule.map(s => ({
            branchId: branch.id,
            weekday: s.weekday,
            isClosed: s.isClosed,
            openTime: s.openTime,
            closeTime: s.closeTime,
          })),
        });
        scheduleCopied = true;
      }
      if (!hasManualStations && mainBranch.boardStations.length > 0) {
        await req.prisma!.boardStation.createMany({
          data: mainBranch.boardStations.map(s => ({
            branchId: branch.id,
            key: s.key,
            label: s.label,
            icon: s.icon,
            color: s.color,
            position: s.position,
            enabled: s.enabled,
            expectedMinutes: s.expectedMinutes,
          })),
        });
        stationsCopied = mainBranch.boardStations.length;
      }
    }
  }

  return toResult(await req.prisma!.branch.findUnique({
    where: { id: branch.id },
    include: branchIncludeForResult(),
  }), servicesCopied, scheduleCopied, stationsCopied);
}

export async function listBranches(req: AuthenticatedRequestInterface): Promise<BranchResult[]> {
  const branches = await req.prisma!.branch.findMany({
    include: branchIncludeForResult(),
    orderBy: { isMain: 'desc' },
  });

  return branches.map(b => toResult(b, 0, false, 0));
}

export async function getBranchDetail(
  req: AuthenticatedRequestInterface,
  branchUuid: string
): Promise<BranchDetail> {
  const branch = await req.prisma!.branch.findUnique({
    where: { uuid: branchUuid },
    include: {
      manager: true,
      services: { select: { name: true, price: true, isActive: true } },
      schedule: { orderBy: { weekday: 'asc' } },
      boardStations: { orderBy: { position: 'asc' } },
    },
  });
  if (!branch) throw new AppError('Sucursal no encontrada', 404);

  const base = toResult(
    { ...branch, services: branch.services.filter(s => s.isActive) },
    0,
    false,
    0
  );

  return {
    ...base,
    servicesDetailed: branch.services.map(s => ({ name: s.name, price: Number(s.price) })),
    scheduleDetailed: branch.schedule.map(s => ({
      weekday: s.weekday,
      isClosed: s.isClosed,
      openTime: s.openTime,
      closeTime: s.closeTime,
    })),
    stationsDetailed: branch.boardStations.map(s => ({
      uuid: s.uuid,
      key: s.key,
      label: s.label,
      icon: s.icon,
      color: s.color,
      position: s.position,
      enabled: s.enabled,
      expectedMinutes: s.expectedMinutes,
    })),
  };
}

export async function updateBranch(
  req: AuthenticatedRequestInterface,
  branchUuid: string,
  data: UpdateBranchInput
): Promise<BranchDetail> {
  const branch = await req.prisma!.branch.findUnique({ where: { uuid: branchUuid } });
  if (!branch) throw new AppError('Sucursal no encontrada', 404);

  let managerId: bigint | null | undefined = undefined;
  if (data.managerUuid !== undefined) {
    if (data.managerUuid === null) {
      managerId = null;
    } else {
      const manager = await req.prisma!.user.findUnique({ where: { uuid: data.managerUuid } });
      if (!manager) throw new AppError('El gerente indicado no existe', 400);
      managerId = manager.id;
    }
  }

  await req.prisma!.branch.update({
    where: { id: branch.id },
    data: {
      name: data.branchName,
      email: data.branchEmail,
      address: data.branchAddress,
      city: data.branchCity,
      zipCode: data.branchZipCode,
      phone: data.branchPhone,
      managerId,
    },
  });

  if (data.services !== undefined) {
    await req.prisma!.service.deleteMany({ where: { branchId: branch.id } });
    if (data.services.length > 0) {
      await req.prisma!.service.createMany({
        data: data.services.map(s => ({
          branchId: branch.id,
          name: s.name,
          price: s.price,
          isActive: true,
        })),
      });
    }
  }

  if (data.schedule !== undefined) {
    await req.prisma!.branchSchedule.deleteMany({ where: { branchId: branch.id } });
    if (data.schedule.length > 0) {
      await req.prisma!.branchSchedule.createMany({
        data: data.schedule.map(d => ({
          branchId: branch.id,
          weekday: d.weekday,
          isClosed: d.isClosed,
          openTime: d.isClosed ? null : d.openTime ?? null,
          closeTime: d.isClosed ? null : d.closeTime ?? null,
        })),
      });
    }
  }

  if (data.stations !== undefined) {
    if (data.stations.length === 0) {
      throw new AppError('Necesitas al menos una estación activa para que el tablero funcione', 400);
    }
    // OJO: borrar y recrear estaciones destruye el historial de
    // OrderStationHistory que apunte a ellas (ON DELETE CASCADE).
    // Revisar antes de usar esta pantalla con pedidos reales en curso.
    await req.prisma!.boardStation.deleteMany({ where: { branchId: branch.id } });
    await req.prisma!.boardStation.createMany({
      data: data.stations.map(s => ({
        branchId: branch.id,
        key: s.key,
        label: s.label,
        icon: s.icon ?? null,
        color: s.color ?? null,
        position: s.position,
        enabled: s.enabled,
        expectedMinutes: s.expectedMinutes,
      })),
    });
  }

  return getBranchDetail(req, branchUuid);
}

export async function setBranchActive(
  req: AuthenticatedRequestInterface,
  branchUuid: string,
  isActive: boolean
): Promise<void> {
  const branch = await req.prisma!.branch.findUnique({ where: { uuid: branchUuid } });
  if (!branch) throw new AppError('Sucursal no encontrada', 404);
  if (branch.isMain && !isActive) {
    throw new AppError('No puedes desactivar la sucursal principal', 400);
  }

  await req.prisma!.branch.update({ where: { id: branch.id }, data: { isActive } });
}

// ── Helpers ──────────────────────────────────────────

function branchIncludeForResult() {
  return {
    manager: true,
    services: { where: { isActive: true }, select: { name: true } },
  } as const;
}

function toResult(branch: any, servicesCopied: number, scheduleCopied: boolean, stationsCopied: number): BranchResult {
  return {
    uuid: branch.uuid,
    name: branch.name,
    email: branch.email,
    address: branch.address,
    city: branch.city,
    zipCode: branch.zipCode,
    phone: branch.phone,
    isMain: branch.isMain,
    isActive: branch.isActive,
    manager: branch.manager ? { uuid: branch.manager.uuid, name: branch.manager.name } : null,
    services: (branch.services ?? []).map((s: any) => s.name),
    servicesCopied,
    scheduleCopied,
    stationsCopied,
  };
}
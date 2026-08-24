import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { AppError } from "@/utils/appError";

export interface BoardStationRow {
  uuid: string;
  key: string;
  label: string;
  icon: string | null;
  color: string | null;
  position: number;
}

export async function listBoardStations(
  req: AuthenticatedRequestInterface,
  branchUuid: string
): Promise<BoardStationRow[]> {
  const branch = await req.prisma!.branch.findUnique({ where: { uuid: branchUuid } });
  if (!branch) throw new AppError('Sucursal no encontrada', 404);
 
  const stations = await req.prisma!.boardStation.findMany({
    where: { branchId: branch.id, enabled: true },
    orderBy: { position: 'asc' },
  });
 
  return stations.map(s => ({
    uuid: s.uuid,
    key: s.key,
    label: s.label,
    icon: s.icon,
    color: s.color,
    position: s.position,
  }));
}
import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { Response, NextFunction } from "express";
import * as boardStationService from '@/services/boardstation.service';
import { sendSuccess } from "@/utils/apiResponse";
import { AppError } from "@/utils/appError";

export async function list(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const branchUuid = req.query.branchUuid as string | undefined;
    if (!branchUuid) {
      throw new AppError('Debes indicar ?branchUuid=... para listar sus estaciones', 400);
    }
    const stations = await boardStationService.listBoardStations(req, branchUuid);
    sendSuccess(res, { stations });
  } catch (error) {
    next(error);
  }
}
 
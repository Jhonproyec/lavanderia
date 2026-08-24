import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import { AppError } from '@/utils/appError';

export interface InventoryCategoryRow {
  uuid: string;
  name: string;
  color: string;
  productCount: number;
}

export interface SaveInventoryCategoryInput {
  name: string;
  color?: string;
}

export async function listInventoryCategories(
  req: AuthenticatedRequestInterface
): Promise<InventoryCategoryRow[]> {
  const categories = await req.prisma!.inventoryCategory.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });

  return categories.map(c => ({
    uuid: c.uuid,
    name: c.name,
    color: c.color,
    productCount: c._count.products,
  }));
}

export async function createInventoryCategory(
  req: AuthenticatedRequestInterface,
  data: SaveInventoryCategoryInput
): Promise<InventoryCategoryRow> {
  if (!req.user?.companyId) {
    throw new AppError('Usuario sin empresa asignada', 403);
  }

  const existing = await req.prisma!.inventoryCategory.findFirst({ where: { name: data.name } });
  if (existing) {
    throw new AppError('Ya existe una categoría con este nombre', 409);
  }

  const category = await req.prisma!.inventoryCategory.create({
    data: {
      companyId: BigInt(req.user.companyId),
      name: data.name,
      color: data.color || '#64748b',
    },
  });

  return { uuid: category.uuid, name: category.name, color: category.color, productCount: 0 };
}

export async function updateInventoryCategory(
  req: AuthenticatedRequestInterface,
  categoryUuid: string,
  data: SaveInventoryCategoryInput
): Promise<InventoryCategoryRow> {
  const category = await req.prisma!.inventoryCategory.findUnique({ where: { uuid: categoryUuid } });
  if (!category) throw new AppError('Categoría no encontrada', 404);

  const updated = await req.prisma!.inventoryCategory.update({
    where: { id: category.id },
    data: { name: data.name, color: data.color },
    include: { _count: { select: { products: true } } },
  });

  return { uuid: updated.uuid, name: updated.name, color: updated.color, productCount: updated._count.products };
}

export async function deleteInventoryCategory(
  req: AuthenticatedRequestInterface,
  categoryUuid: string
): Promise<void> {
  const category = await req.prisma!.inventoryCategory.findUnique({
    where: { uuid: categoryUuid },
    include: { _count: { select: { products: true } } },
  });
  if (!category) throw new AppError('Categoría no encontrada', 404);

  if (category._count.products > 0) {
    throw new AppError(
      `Esta categoría tiene ${category._count.products} producto(s) asignado(s). Reasígnalos antes de eliminarla.`,
      409
    );
  }

  await req.prisma!.inventoryCategory.delete({ where: { id: category.id } });
}
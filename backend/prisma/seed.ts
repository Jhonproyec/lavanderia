import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ══════════════════════════════════════════════════════
// Catálogo de módulos + permisos, alineado 1:1 con la
// pantalla de Roles y Permisos del frontend.
// ══════════════════════════════════════════════════════
interface PermDef { code: string; name: string }
interface ModuleDef {
  name: string; label: string; icon: string; color: string; position: number;
  permissions: PermDef[];
}

const CATALOG: ModuleDef[] = [
  {
    name: 'dashboard', label: 'Dashboard', icon: 'dashboard', color: '#0ea5e9', position: 0,
    permissions: [
      { code: 'dashboard.ver', name: 'Ver dashboard' },
      { code: 'dashboard.ver_estado_ordenes', name: 'Ver estado de órdenes' },
      { code: 'dashboard.ver_ordenes_atrasadas', name: 'Ver órdenes atrasadas' },
    ],
  },
  {
    name: 'usuarios', label: 'Usuarios', icon: 'manage_accounts', color: '#6366f1', position: 1,
    permissions: [
      { code: 'usuarios.ver', name: 'Ver usuarios' },
      { code: 'usuarios.crear', name: 'Crear usuarios' },
      { code: 'usuarios.editar', name: 'Editar usuarios' },
      { code: 'usuarios.eliminar', name: 'Eliminar usuarios' },
    ],
  },
  {
    name: 'clientes', label: 'Clientes', icon: 'groups', color: '#0ea5e9', position: 2,
    permissions: [
      { code: 'clientes.ver', name: 'Ver clientes' },
      { code: 'clientes.crear', name: 'Crear clientes' },
      { code: 'clientes.editar', name: 'Editar clientes' },
      { code: 'clientes.eliminar', name: 'Eliminar clientes' },
    ],
  },
  {
    name: 'ordenes_recepcion', label: 'Recibir órdenes', icon: 'receipt_long', color: '#10b981', position: 3,
    permissions: [
      { code: 'ordenes_recepcion.ver', name: 'Ver órdenes' },
      { code: 'ordenes_recepcion.crear', name: 'Crear órdenes' },
      { code: 'ordenes_recepcion.editar', name: 'Editar órdenes' },
      { code: 'ordenes_recepcion.anular', name: 'Anular órdenes' },
    ],
  },
  {
    name: 'ordenes_estado', label: 'Actualizar estado de órdenes', icon: 'local_laundry_service', color: '#f59e0b', position: 4,
    permissions: [
      { code: 'ordenes_estado.recibido', name: 'Marcar como Recibido' },
      { code: 'ordenes_estado.lavando', name: 'Marcar como Lavando' },
      { code: 'ordenes_estado.secando', name: 'Marcar como Secando' },
      { code: 'ordenes_estado.doblando', name: 'Marcar como Doblando' },
      { code: 'ordenes_estado.listo', name: 'Marcar como Listo' },
      { code: 'ordenes_estado.entregado', name: 'Marcar como Entregado' },
    ],
  },
  {
    name: 'sucursales', label: 'Sucursales / Tiendas', icon: 'store', color: '#ec4899', position: 5,
    permissions: [
      { code: 'sucursales.ver', name: 'Ver sucursales' },
      { code: 'sucursales.crear', name: 'Crear sucursales' },
      { code: 'sucursales.editar', name: 'Editar sucursales' },
      { code: 'sucursales.eliminar', name: 'Eliminar sucursales' },
    ],
  },
  {
    name: 'reportes', label: 'Reportes', icon: 'bar_chart', color: '#8b5cf6', position: 6,
    permissions: [
      { code: 'reportes.ver_ventas', name: 'Ver reporte de ventas' },
      { code: 'reportes.ver_ordenes', name: 'Ver reporte de órdenes' },
      { code: 'reportes.ver_clientes', name: 'Ver reporte de clientes' },
      { code: 'reportes.exportar', name: 'Exportar reportes' },
    ],
  },
  {
    name: 'servicios', label: 'Servicios y precios', icon: 'sell', color: '#f97316', position: 7,
    permissions: [
      { code: 'servicios.ver', name: 'Ver servicios' },
      { code: 'servicios.crear', name: 'Crear servicios' },
      { code: 'servicios.editar', name: 'Editar servicios' },
      { code: 'servicios.eliminar', name: 'Eliminar servicios' },
    ],
  },
  {
    name: 'mensajeria', label: 'Mensajería', icon: 'chat_bubble', color: '#14b8a6', position: 8,
    permissions: [
      { code: 'mensajeria.ver', name: 'Ver mensajes' },
      { code: 'mensajeria.responder', name: 'Responder conversaciones' },
    ],
  },
  {
    name: 'inventario', label: 'Inventario', icon: 'inventory_2', color: '#84cc16', position: 9,
    permissions: [
      { code: 'inventario.ver', name: 'Ver inventario' },
      { code: 'inventario.registrar_movimiento', name: 'Registrar entrada/salida' },
      { code: 'inventario.gestionar_categorias', name: 'Gestionar categorías' },
    ],
  },
  {
    name: 'configuracion', label: 'Configuración', icon: 'settings', color: '#64748b', position: 10,
    permissions: [
      { code: 'configuracion.ver', name: 'Ver configuración' },
      { code: 'configuracion.editar', name: 'Editar configuración' },
      { code: 'configuracion.roles', name: 'Gestionar roles' },
      { code: 'configuracion.integraciones', name: 'Gestionar integraciones' },
    ],
  },
];

// ══════════════════════════════════════════════════════
// Roles de sistema. PROPIETARIO/SUPER_ADMIN: hasAllPermissions=true.
// Los demás llevan lista explícita — punto de partida editable
// libremente después desde la UI de Roles.
// ══════════════════════════════════════════════════════
const ROLES_WITH_ALL_PERMISSIONS = ['SUPER_ADMIN', 'PROPIETARIO'];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  GERENTE: [
    'dashboard.ver', 'dashboard.ver_estado_ordenes', 'dashboard.ver_ordenes_atrasadas',
    'usuarios.ver',
    'clientes.ver', 'clientes.crear', 'clientes.editar',
    'ordenes_recepcion.ver', 'ordenes_recepcion.crear', 'ordenes_recepcion.editar', 'ordenes_recepcion.anular',
    'ordenes_estado.recibido', 'ordenes_estado.lavando', 'ordenes_estado.secando',
    'ordenes_estado.doblando', 'ordenes_estado.listo', 'ordenes_estado.entregado',
    'sucursales.ver',
    'reportes.ver_ventas', 'reportes.ver_ordenes', 'reportes.ver_clientes', 'reportes.exportar',
    'servicios.ver',
    'mensajeria.ver', 'mensajeria.responder',
    'inventario.ver', 'inventario.registrar_movimiento', 'inventario.gestionar_categorias',
    'configuracion.ver',
  ],
  RECEPCIONISTA: [
    'dashboard.ver',
    'clientes.ver', 'clientes.crear', 'clientes.editar',
    'ordenes_recepcion.ver', 'ordenes_recepcion.crear', 'ordenes_recepcion.editar',
    'ordenes_estado.recibido',
    'mensajeria.ver', 'mensajeria.responder',
    'servicios.ver',
  ],
  OPERADOR: [
    'ordenes_recepcion.ver',
    'ordenes_estado.lavando', 'ordenes_estado.secando', 'ordenes_estado.doblando', 'ordenes_estado.listo',
    'inventario.ver', 'inventario.registrar_movimiento',
  ],
};

async function main() {
  console.log('🌱 Iniciando seed...');

  // ── Módulos ──────────────────────────────────────
  const moduleMap = new Map<string, bigint>();
  for (const mod of CATALOG) {
    const created = await prisma.module.upsert({
      where: { name: mod.name },
      update: { label: mod.label, icon: mod.icon, color: mod.color, position: mod.position },
      create: {
        name: mod.name, label: mod.label, icon: mod.icon, color: mod.color, position: mod.position,
      },
    });
    moduleMap.set(mod.name, created.id);
  }
  console.log(`✅ ${CATALOG.length} módulos`);

  // ── Permisos ───────────────────────────────────────
  const permissionMap = new Map<string, bigint>();
  let permCount = 0;
  for (const mod of CATALOG) {
    const moduleId = moduleMap.get(mod.name)!;
    for (const p of mod.permissions) {
      const perm = await prisma.permission.upsert({
        where: { code: p.code },
        update: { name: p.name },
        create: { moduleId, code: p.code, name: p.name },
      });
      permissionMap.set(p.code, perm.id);
      permCount++;
    }
  }
  console.log(`✅ ${permCount} permisos`);

  // ── Roles de sistema ───────────────────────────────
  const allRoleNames = [...ROLES_WITH_ALL_PERMISSIONS, ...Object.keys(ROLE_PERMISSIONS)];

  for (const roleName of allRoleNames) {
    const hasAll = ROLES_WITH_ALL_PERMISSIONS.includes(roleName);
    const roleId = await getOrCreateSystemRoleId(roleName, hasAll);

    if (!hasAll) {
      const codes = ROLE_PERMISSIONS[roleName] ?? [];
      for (const code of codes) {
        const permissionId = permissionMap.get(code);
        if (!permissionId) {
          console.warn(`⚠️  Permiso "${code}" no encontrado, se omite para rol ${roleName}`);
          continue;
        }
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId, permissionId } },
          update: {},
          create: { roleId, permissionId },
        });
      }
      console.log(`✅ Rol ${roleName}: ${codes.length} permisos asignados`);
    } else {
      console.log(`✅ Rol ${roleName}: hasAllPermissions = true`);
    }
  }

  // ── Plan por defecto ───────────────────────────────
  await getOrCreatePlanId('Básico', 30.0, 3);
  console.log('✅ Plan "Básico"');

  console.log('🌱 Seed completado');
}

// ── Helpers ──────────────────────────────────────────

async function getOrCreateSystemRoleId(name: string, hasAllPermissions: boolean): Promise<bigint> {
  const existing = await prisma.role.findFirst({
    where: { name, isSystem: true, companyId: null },
  });
  if (existing) {
    await prisma.role.update({ where: { id: existing.id }, data: { hasAllPermissions } });
    return existing.id;
  }
  const created = await prisma.role.create({
    data: { name, companyId: null, isSystem: true, hasAllPermissions },
  });
  return created.id;
}

async function getOrCreatePlanId(name: string, basePrice: number, maxBranches: number): Promise<bigint> {
  const existing = await prisma.plan.findFirst({ where: { name } });
  if (existing) return existing.id;
  const created = await prisma.plan.create({
    data: { name, basePrice, billingInterval: 'monthly', maxBranches },
  });
  return created.id;
}

main()
  .catch(e => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
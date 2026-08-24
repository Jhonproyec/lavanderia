import { CommonModule } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';


// ── Tipos ──────────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'scheduled'       // Agendar
  | 'on_way_pickup'   // En camino a recoger
  | 'picked_up'       // Recogido
  | 'washing'         // Lavando
  | 'drying'          // Secando
  | 'ironing'         // Planchando
  | 'folding'         // Doblando
  | 'packaged'        // Empaquetado
  | 'ready'           // Listo
  | 'on_way_delivery' // En camino a entregar
  | 'delivered';      // Entregado

export type OrderSource = 'system' | 'whatsapp';

export interface Driver {
  id: number;
  name: string;
  phone: string;
  avatarColor: string;
}

export interface OrderItem {
  serviceName: string;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: number;
  code: string;
  customerName: string;
  customerPhone: string;
  source: OrderSource;
  status: OrderStatus;
  priority: 'normal' | 'high';
  createdAt: Date;
  estimatedDate: Date;
  total: number;
  items: OrderItem[];
  hasPickup: boolean;
  hasDelivery: boolean;
  pickupAddress?: string;
  deliveryAddress?: string;
  pickupDriverId?: number;
  deliveryDriverId?: number;
  notes?: string;
  branchName: string;
}

// ── Datos mock ─────────────────────────────────────────────────────────────

const MOCK_DRIVERS: Driver[] = [
  { id: 1, name: 'Carlos Méndez', phone: '55550101', avatarColor: '#6366f1' },
  { id: 2, name: 'José Ramos', phone: '55550102', avatarColor: '#0ea5e9' },
  { id: 3, name: 'Luis Hernández', phone: '55550103', avatarColor: '#10b981' },
  { id: 4, name: 'Pedro Castillo', phone: '55550104', avatarColor: '#f59e0b' },
  { id: 5, name: 'Miguel Torres', phone: '55550105', avatarColor: '#ef4444' },
];

function randomDate(daysAgo: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysAgo));
  return d;
}

function estimatedDate(daysAhead: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + Math.floor(Math.random() * daysAhead));
  return d;
}

const STATUSES: OrderStatus[] = [
  'scheduled', 'on_way_pickup', 'picked_up', 'washing', 'drying',
  'ironing', 'folding', 'packaged', 'ready', 'on_way_delivery', 'delivered'
];
const NAMES = [
  'Sarah Jenkins', 'Mark Thompson', 'Elena Rodriguez', 'Ana García', 'Pedro López',
  'María Martínez', 'Carlos Ruiz', 'Laura Sánchez', 'David Pérez', 'Carmen González',
  'Jorge Hernández', 'Isabel Jiménez', 'Andrés Torres', 'Patricia Moreno', 'Raúl Díaz',
];

function generateOrders(count: number): Order[] {
  return Array.from({ length: count }, (_, i) => {
    const hasPickup = Math.random() > 0.5;
    const hasDelivery = Math.random() > 0.5;
    const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
    const name = NAMES[i % NAMES.length];

    return {
      id: i + 1,
      code: `ORD-${String(i + 1).padStart(4, '0')}`,
      customerName: name,
      customerPhone: `5555${String(1000 + i).slice(-4)}`,
      source: Math.random() > 0.6 ? 'whatsapp' : 'system',
      status,
      priority: Math.random() > 0.75 ? 'high' : 'normal',
      createdAt: randomDate(7),
      estimatedDate: estimatedDate(5),
      total: Math.round((Math.random() * 400 + 50) * 100) / 100,
      items: [
        { serviceName: 'Lavado', quantity: 2, subtotal: 40 },
        { serviceName: 'Planchado', quantity: 1, subtotal: 15 },
      ],
      hasPickup,
      hasDelivery,
      pickupAddress: hasPickup ? '6a Av. 12-34, Zona 1, Guatemala' : undefined,
      deliveryAddress: hasDelivery ? '15 Calle 8-56, Zona 10, Guatemala' : undefined,
      pickupDriverId: hasPickup && Math.random() > 0.4 ? MOCK_DRIVERS[Math.floor(Math.random() * MOCK_DRIVERS.length)].id : undefined,
      deliveryDriverId: hasDelivery && Math.random() > 0.4 ? MOCK_DRIVERS[Math.floor(Math.random() * MOCK_DRIVERS.length)].id : undefined,
      branchName: Math.random() > 0.5 ? 'Sucursal Centro' : 'Sucursal Zona 10',
    };
  });
}

// ── Helpers ────────────────────────────────────────────────────────────────

export const STATUS_META: Record<OrderStatus, { label: string; color: string; bg: string; icon: string; step: number }> = {
  scheduled: { label: 'Agendado', color: '#6366f1', bg: 'rgb(99 102 241 / 0.1)', icon: 'schedule', step: 0 },
  on_way_pickup: { label: 'En camino a recoger', color: '#0ea5e9', bg: 'rgb(14 165 233 / 0.1)', icon: 'local_shipping', step: 1 },
  picked_up: { label: 'Recogido', color: '#0ea5e9', bg: 'rgb(14 165 233 / 0.1)', icon: 'inventory', step: 2 },
  washing: { label: 'Lavando', color: '#11d4c4', bg: 'rgb(17 212 196 / 0.1)', icon: 'local_laundry_service', step: 3 },
  drying: { label: 'Secando', color: '#11d4c4', bg: 'rgb(17 212 196 / 0.1)', icon: 'dry', step: 4 },
  ironing: { label: 'Planchando', color: '#f59e0b', bg: 'rgb(245 158 11 / 0.1)', icon: 'iron', step: 5 },
  folding: { label: 'Doblando', color: '#f59e0b', bg: 'rgb(245 158 11 / 0.1)', icon: 'crop_free', step: 6 },
  packaged: { label: 'Empaquetado', color: '#8b5cf6', bg: 'rgb(139 92 246 / 0.1)', icon: 'package_2', step: 7 },
  ready: { label: 'Listo', color: '#10b981', bg: 'rgb(16 185 129 / 0.1)', icon: 'check_circle', step: 8 },
  on_way_delivery: { label: 'En camino a entregar', color: '#f59e0b', bg: 'rgb(245 158 11 / 0.1)', icon: 'two_wheeler', step: 9 },
  delivered: { label: 'Entregado', color: '#10b981', bg: 'rgb(16 185 129 / 0.1)', icon: 'done_all', step: 10 },
};


@Component({
  selector: 'app-list',
  imports: [CommonModule, FormsModule, SelectModule, PaginatorModule],
  templateUrl: './list.html',
  styleUrl: './list.scss',
})
export class List implements OnInit {

  // ── Datos ────────────────────────────────────────
  allOrders = signal<Order[]>([]);
  drivers = signal<Driver[]>(MOCK_DRIVERS);
  statusMeta = STATUS_META;

  // ── Filtros ──────────────────────────────────────
  searchTerm = signal('');
  filterStatus = signal<OrderStatus | 'all'>('all');
  filterSource = signal<OrderSource | 'all'>('all');
  filterPriority = signal<'all' | 'normal' | 'high'>('all');

  statusOptions = [
    { label: 'Todos los estados', value: 'all' },
    ...Object.entries(STATUS_META).map(([k, v]) => ({ label: v.label, value: k })),
  ];
  sourceOptions = [
    { label: 'Todos los orígenes', value: 'all' },
    { label: 'Sistema', value: 'system' },
    { label: 'WhatsApp Business', value: 'whatsapp' },
  ];

  // ── Paginación ───────────────────────────────────
  pageSize = signal(20);
  pageFirst = signal(0);

  pageSizeOptions = [
    { label: '10 por página', value: 10 },
    { label: '20 por página', value: 20 },
    { label: '50 por página', value: 50 },
  ];

  // ── Panel lateral ────────────────────────────────
  selectedOrder = signal<Order | null>(null);
  panelOpen = signal(false);

  // ── Asignación de motoristas (estado local) ──────
  // Guarda el driverId pendiente mientras el usuario elige en el select
  assigningPickupOrderId = signal<number | null>(null);
  assigningDeliveryOrderId = signal<number | null>(null);

  // ── Computed ─────────────────────────────────────
  filteredOrders = computed(() => {
    let list = this.allOrders();
    const term = this.searchTerm().toLowerCase();

    if (term.length >= 2) {
      list = list.filter(o =>
        o.code.toLowerCase().includes(term) ||
        o.customerName.toLowerCase().includes(term) ||
        o.customerPhone.includes(term)
      );
    }
    if (this.filterStatus() !== 'all') {
      list = list.filter(o => o.status === this.filterStatus());
    }
    if (this.filterSource() !== 'all') {
      list = list.filter(o => o.source === this.filterSource());
    }
    if (this.filterPriority() !== 'all') {
      list = list.filter(o => o.priority === this.filterPriority());
    }
    return list;
  });

  pagedOrders = computed(() => {
    const start = this.pageFirst();
    return this.filteredOrders().slice(start, start + this.pageSize());
  });

  totalRecords = computed(() => this.filteredOrders().length);

  // Panel: orden seleccionada con motoristas resueltos
  selectedOrderDrivers = computed(() => {
    const o = this.selectedOrder();
    if (!o) return { pickup: null, delivery: null };
    return {
      pickup: o.pickupDriverId ? this.drivers().find(d => d.id === o.pickupDriverId) ?? null : null,
      delivery: o.deliveryDriverId ? this.drivers().find(d => d.id === o.deliveryDriverId) ?? null : null,
    };
  });

  // ── Ciclo de vida ────────────────────────────────
  ngOnInit() {
    this.allOrders.set(generateOrders(150));
  }

  // ── Acciones de tabla ────────────────────────────
  selectOrder(order: Order) {
    this.selectedOrder.set(order);
    this.panelOpen.set(true);
  }

  closePanel() {
    this.panelOpen.set(false);
    setTimeout(() => this.selectedOrder.set(null), 300);
  }

  onPageChange(event: { first?: number; rows?: number }) {
    this.pageFirst.set(event.first ?? 0);
    this.pageSize.set(event.rows ?? this.pageSize());
  }

  resetPage() {
    this.pageFirst.set(0);
  }

  // ── Asignación de motoristas ─────────────────────
  assignPickupDriver(orderId: number, driverId: number | undefined) {
    if (!driverId) return;
    this.allOrders.update(list =>
      list.map(o => o.id === orderId ? { ...o, pickupDriverId: driverId } : o)
    );
    // Actualizar panel si está abierto
    const current = this.selectedOrder();
    if (current?.id === orderId) {
      this.selectedOrder.update(o => o ? { ...o, pickupDriverId: driverId } : o);
    }
    this.assigningPickupOrderId.set(null);
  }

  assignDeliveryDriver(orderId: number, driverId: number | undefined) {
    if (!driverId) return;
    this.allOrders.update(list =>
      list.map(o => o.id === orderId ? { ...o, deliveryDriverId: driverId } : o)
    );
    const current = this.selectedOrder();
    if (current?.id === orderId) {
      this.selectedOrder.update(o => o ? { ...o, deliveryDriverId: driverId } : o);
    }
    this.assigningDeliveryOrderId.set(null);
  }

  // Helpers de vista
  getDriver(id: number | undefined): Driver | undefined {
    return id ? this.drivers().find(d => d.id === id) : undefined;
  }

  driverOptions = computed(() =>
    this.drivers().map(d => ({ label: d.name, value: d.id }))
  );

  isOverdue(order: Order): boolean {
    return order.estimatedDate < new Date() &&
      order.status !== 'delivered' && order.status !== 'ready';
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('es-GT', { day: '2-digit', month: 'short' });
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' });
  }

  // Genera los pasos del flujo según si la orden tiene recolección/entrega
  getStatusFlow(order: Order): { key: OrderStatus; label: string; done: boolean; current: boolean }[] {
    const currentStep = STATUS_META[order.status].step;
    let steps: { key: OrderStatus; label: string }[] = [];

    if (order.hasPickup) {
      steps.push({ key: 'scheduled', label: 'Agendado' });
      steps.push({ key: 'on_way_pickup', label: 'En camino' });
      steps.push({ key: 'picked_up', label: 'Recogido' });
    }
    steps.push({ key: 'washing', label: 'Lavando' });
    steps.push({ key: 'drying', label: 'Secando' });
    steps.push({ key: 'ironing', label: 'Planchando' });
    steps.push({ key: 'folding', label: 'Doblando' });
    steps.push({ key: 'packaged', label: 'Empaquetado' });

    if (order.hasDelivery) {
      steps.push({ key: 'on_way_delivery', label: 'En camino a entregar' });
      steps.push({ key: 'delivered', label: 'Entregado' });
    } else {
      steps.push({ key: 'ready', label: 'Listo' });
    }

    return steps.map(s => ({
      ...s,
      done: STATUS_META[s.key].step < currentStep,
      current: s.key === order.status,
    }));
  }
}

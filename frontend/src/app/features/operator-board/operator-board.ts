import { CommonModule } from '@angular/common';
import { Component, computed, signal, OnInit, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type StationKey =
  | 'washing' | 'drying' | 'ironing' | 'folding' | 'packaged';

export type FullStatus =
  | 'in_store' | 'washing' | 'drying' | 'ironing'
  | 'folding' | 'packaged' | 'ready_delivery';

export interface Operator {
  id: number;
  name: string;
  avatarColor: string;
}

export interface CardContext {
  $implicit: WorkOrder;
  station: StationKey;
}

export interface WorkOrder {
  id: number;
  code: string;
  customerName: string;
  priority: 'high' | 'normal';
  status: FullStatus;
  assignedOperatorId: number | null;
  items: { serviceName: string; quantity: number }[];
  notes?: string;
  arrivedAt: Date;
  stationEnteredAt: Date;
  hasDelivery: boolean;
}

export const STATION_META: Record<StationKey, {
  label: string; icon: string; color: string; bg: string;
  next: FullStatus; nextLabel: string;
}> = {
  washing: { label: 'Lavando', icon: 'local_laundry_service', color: '#11d4c4', bg: 'rgb(17 212 196 / 0.08)', next: 'drying', nextLabel: 'Enviar a Secado' },
  drying: { label: 'Secando', icon: 'dry', color: '#0ea5e9', bg: 'rgb(14 165 233 / 0.08)', next: 'ironing', nextLabel: 'Enviar a Planchado' },
  ironing: { label: 'Planchando', icon: 'iron', color: '#f59e0b', bg: 'rgb(245 158 11 / 0.08)', next: 'folding', nextLabel: 'Enviar a Doblado' },
  folding: { label: 'Doblando', icon: 'crop_free', color: '#8b5cf6', bg: 'rgb(139 92 246 / 0.08)', next: 'packaged', nextLabel: 'Enviar a Empaquetado' },
  packaged: { label: 'Empaquetado', icon: 'package_2', color: '#10b981', bg: 'rgb(16 185 129 / 0.08)', next: 'ready_delivery', nextLabel: 'Listo para entrega' },
};

const ALL_STATIONS: StationKey[] = ['washing', 'drying', 'ironing', 'folding', 'packaged'];

const CURRENT_USER: Operator = { id: 1, name: 'Ana García', avatarColor: '#11d4c4' };
const CURRENT_USER_STATIONS: StationKey[] = ['washing', 'drying', 'ironing', 'folding', 'packaged'];
const CURRENT_USER_ROLE = 'operator' as 'operator' | 'manager';

const MOCK_OPERATORS: Operator[] = [
  { id: 1, name: 'Ana García', avatarColor: '#11d4c4' },
  { id: 2, name: 'Luis Pérez', avatarColor: '#6366f1' },
  { id: 3, name: 'María López', avatarColor: '#f59e0b' },
  { id: 4, name: 'Carlos Ruiz', avatarColor: '#10b981' },
];

function generateWorkOrders(): WorkOrder[] {
  const names = ['Sarah Jenkins', 'Mark Thompson', 'Elena Rodriguez', 'Ana García', 'Pedro López',
    'María Martínez', 'Carlos Ruiz', 'Laura Sánchez', 'David Pérez', 'Carmen González'];
  const statuses: FullStatus[] = ['washing', 'drying', 'ironing', 'folding', 'packaged'];

  return Array.from({ length: 24 }, (_, i) => {
    const status = statuses[i % statuses.length];
    const arrivedAt = new Date();
    arrivedAt.setMinutes(arrivedAt.getMinutes() - Math.floor(Math.random() * 120));
    const stationAt = new Date(arrivedAt);
    stationAt.setMinutes(stationAt.getMinutes() + Math.floor(Math.random() * 40));
    return {
      id: i + 1, code: `ORD-${String(i + 1).padStart(4, '0')}`,
      customerName: names[i % names.length],
      priority: i % 4 === 0 ? 'high' : 'normal',
      status, assignedOperatorId: i % 3 === 0 ? MOCK_OPERATORS[i % MOCK_OPERATORS.length].id : null,
      items: [{ serviceName: 'Lavado', quantity: 2 }, { serviceName: 'Planchado', quantity: 1 }],
      notes: i % 5 === 0 ? 'Cuidado especial, ropa delicada' : undefined,
      arrivedAt, stationEnteredAt: stationAt,
      hasDelivery: i % 3 !== 0,
    };
  });
}

@Component({
  selector: 'app-operator-board',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './operator-board.html',
  styleUrl: './operator-board.scss',
})
export class OperatorBoard implements OnInit {

  currentUser = CURRENT_USER;
  userStations = CURRENT_USER_STATIONS;
  isManager = CURRENT_USER_ROLE === 'manager';
  operators = MOCK_OPERATORS;
  stationMeta = STATION_META;
  allStations = ALL_STATIONS;

  orders = signal<WorkOrder[]>([]);
  activeStation = signal<StationKey>(CURRENT_USER_STATIONS[0]);
  confirmRevertId = signal<number | null>(null);

  // Detecta si es móvil para decidir qué vista renderizar
  isMobile = signal(false);

  @HostListener('window:resize')
  onResize() { this.checkMobile(); }

  checkMobile() { this.isMobile.set(window.innerWidth < 640); }

  ngOnInit() {
    this.orders.set(generateWorkOrders());
    this.checkMobile();
  }

  // Órdenes de la estación activa (móvil)
  stationOrders = computed(() => this.getOrdersForStation(this.activeStation()));

  // Conteo por estación
  countByStation = computed(() => {
    const map: Record<string, number> = {};
    for (const s of ALL_STATIONS) map[s] = this.orders().filter(o => o.status === s).length;
    return map;
  });

  // Total de órdenes en todas las estaciones del usuario
  totalMyOrders = computed(() =>
    this.userStations.reduce((sum, s) => sum + (this.countByStation()[s] ?? 0), 0)
  );

  getOrdersForStation(station: StationKey): WorkOrder[] {
    const list = this.orders().filter(o => o.status === station);
    const high = list.filter(o => o.priority === 'high').sort((a, b) => b.id - a.id);
    const normal = list.filter(o => o.priority === 'normal').sort((a, b) => b.id - a.id);
    return [...high, ...normal];
  }

  // ── Acciones ──────────────────────────────────────
  assignToMe(orderId: number) {
    this.orders.update(l => l.map(o =>
      o.id === orderId ? { ...o, assignedOperatorId: this.currentUser.id } : o
    ));
  }

  unassign(orderId: number) {
    this.orders.update(l => l.map(o =>
      o.id === orderId ? { ...o, assignedOperatorId: null } : o
    ));
  }

  advanceStation(orderId: number) {
    const order = this.orders().find(o => o.id === orderId);
    if (!order) return;
    const meta = STATION_META[order.status as StationKey];
    if (!meta) return;
    this.orders.update(l => l.map(o =>
      o.id === orderId
        ? { ...o, status: meta.next, stationEnteredAt: new Date(), assignedOperatorId: null }
        : o
    ));
  }

  requestRevert(orderId: number) { this.confirmRevertId.set(orderId); }
  cancelRevert() { this.confirmRevertId.set(null); }

  confirmRevert() {
    const orderId = this.confirmRevertId();
    if (!orderId) return;
    const order = this.orders().find(o => o.id === orderId);
    if (!order) return;
    const keys = Object.keys(STATION_META) as StationKey[];
    const idx = keys.indexOf(order.status as StationKey);
    if (idx <= 0) { this.confirmRevertId.set(null); return; }
    const prev = keys[idx - 1];
    this.orders.update(l => l.map(o =>
      o.id === orderId
        ? { ...o, status: prev, stationEnteredAt: new Date(), assignedOperatorId: null }
        : o
    ));
    this.confirmRevertId.set(null);
  }

  // ── Helpers de vista ──────────────────────────────
  getOperator(id: number | null): Operator | undefined {
    return id ? this.operators.find(o => o.id === id) : undefined;
  }
  isAssignedToMe(order: WorkOrder) { return order.assignedOperatorId === this.currentUser.id; }
  minutesInStation(order: WorkOrder) { return Math.floor((Date.now() - order.stationEnteredAt.getTime()) / 60000); }
  isLate(order: WorkOrder) { return this.minutesInStation(order) > 45; }

  formatMinutes(m: number): string {
    if (m < 60) return `${m}m`;
    return m % 60 > 0 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 60)}h`;
  }

  getPrevStationLabel(order: WorkOrder): string {
    const keys = Object.keys(STATION_META) as StationKey[];
    const idx = keys.indexOf(order.status as StationKey);
    return idx > 0 ? STATION_META[keys[idx - 1]].label : '';
  }

  getStationNextLabel(status: FullStatus): string {
    const meta = STATION_META[status as StationKey];
    return meta ? meta.nextLabel : '';
  }

  canAdvance(order: WorkOrder): boolean {
    return order.assignedOperatorId === this.currentUser.id;
  }
}
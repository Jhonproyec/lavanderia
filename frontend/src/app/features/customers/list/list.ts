import { CommonModule } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';

// ── Tipos ──────────────────────────────────────────────────────────────────

export interface ServiceDiscount {
  serviceId: number;
  serviceName: string;
  discount: number;
  active: boolean;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  address?: string;
  isVip: boolean;
  globalDiscount: number;         // % descuento global
  globalDiscountActive: boolean;  // se puede desactivar sin borrar
  serviceDiscounts: ServiceDiscount[];
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: Date | null;
  createdAt: Date;
  notes?: string;
}

// ── Mock data ──────────────────────────────────────────────────────────────

const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 1, name: 'Sarah Jenkins', phone: '55551001', email: 'sarah@email.com',
    address: '6a Av. 12-34, Zona 1', isVip: true,
    globalDiscount: 15, globalDiscountActive: true,
    serviceDiscounts: [
      { serviceId: 6, serviceName: 'Recolección', discount: 100, active: true },
      { serviceId: 7, serviceName: 'Entrega', discount: 50, active: true },
    ],
    totalOrders: 34, totalSpent: 4820.50,
    lastOrderDate: new Date('2026-03-20'), createdAt: new Date('2024-01-15'),
    notes: 'Cliente frecuente, prefiere lavado en frío',
  },
  {
    id: 2, name: 'Mark Thompson', phone: '55551002', email: 'mark@email.com',
    address: '15 Calle 8-56, Zona 10', isVip: false,
    globalDiscount: 0, globalDiscountActive: false,
    serviceDiscounts: [],
    totalOrders: 8, totalSpent: 640.00,
    lastOrderDate: new Date('2026-03-10'), createdAt: new Date('2025-06-01'),
  },
  {
    id: 3, name: 'Elena Rodriguez', phone: '55551003', email: 'elena@email.com',
    address: '3a Calle 5-12, Zona 4', isVip: true,
    globalDiscount: 10, globalDiscountActive: true,
    serviceDiscounts: [
      { serviceId: 4, serviceName: 'Lavado en Seco', discount: 20, active: true },
    ],
    totalOrders: 21, totalSpent: 2310.75,
    lastOrderDate: new Date('2026-03-22'), createdAt: new Date('2024-08-20'),
  },
  {
    id: 4, name: 'Pedro López', phone: '55551004', email: 'pedro@email.com',
    isVip: false, globalDiscount: 5, globalDiscountActive: false,
    serviceDiscounts: [],
    totalOrders: 12, totalSpent: 980.00,
    lastOrderDate: new Date('2026-02-28'), createdAt: new Date('2025-01-10'),
    notes: 'Descuento pausado temporalmente',
  },
  {
    id: 5, name: 'Carmen González', phone: '55551005', email: 'carmen@email.com',
    address: '10a Av. 3-45, Zona 9', isVip: true,
    globalDiscount: 20, globalDiscountActive: true,
    serviceDiscounts: [
      { serviceId: 6, serviceName: 'Recolección', discount: 100, active: true },
      { serviceId: 7, serviceName: 'Entrega', discount: 100, active: true },
      { serviceId: 3, serviceName: 'Planchado', discount: 15, active: false },
    ],
    totalOrders: 58, totalSpent: 9240.00,
    lastOrderDate: new Date('2026-03-25'), createdAt: new Date('2023-11-05'),
  },
  {
    id: 6, name: 'Jorge Hernández', phone: '55551006', email: 'jorge@email.com',
    isVip: false, globalDiscount: 0, globalDiscountActive: false,
    serviceDiscounts: [],
    totalOrders: 3, totalSpent: 185.00,
    lastOrderDate: new Date('2026-01-15'), createdAt: new Date('2025-11-20'),
  },
  {
    id: 7, name: 'María Martínez', phone: '55551007', email: 'maria@email.com',
    address: '2a Calle 10-22, Zona 13', isVip: false,
    globalDiscount: 8, globalDiscountActive: true,
    serviceDiscounts: [],
    totalOrders: 15, totalSpent: 1420.50,
    lastOrderDate: new Date('2026-03-18'), createdAt: new Date('2024-12-01'),
  },
  {
    id: 8, name: 'Ana García', phone: '55551008', email: 'ana@email.com',
    address: '7a Av. 6-78, Zona 11', isVip: true,
    globalDiscount: 12, globalDiscountActive: true,
    serviceDiscounts: [
      { serviceId: 5, serviceName: 'Eco Friendly', discount: 25, active: true },
    ],
    totalOrders: 27, totalSpent: 3150.00,
    lastOrderDate: new Date('2026-03-24'), createdAt: new Date('2024-05-18'),
    notes: 'Prefiere productos eco friendly',
  },
  {
    id: 9, name: 'Carlos Ruiz', phone: '55551009', email: 'carlos@email.com',
    isVip: false, globalDiscount: 0, globalDiscountActive: false,
    serviceDiscounts: [],
    totalOrders: 1, totalSpent: 75.00,
    lastOrderDate: new Date('2026-03-01'), createdAt: new Date('2026-03-01'),
  },
  {
    id: 10, name: 'Laura Sánchez', phone: '55551010', email: 'laura@email.com',
    address: '4a Calle 2-90, Zona 7', isVip: false,
    globalDiscount: 0, globalDiscountActive: false,
    serviceDiscounts: [],
    totalOrders: 6, totalSpent: 510.00,
    lastOrderDate: new Date('2026-02-10'), createdAt: new Date('2025-03-15'),
  },
  {
    id: 11, name: 'David Pérez', phone: '55551011', email: 'david@email.com',
    isVip: false, globalDiscount: 0, globalDiscountActive: false,
    serviceDiscounts: [],
    totalOrders: 9, totalSpent: 720.00,
    lastOrderDate: new Date('2026-03-05'), createdAt: new Date('2025-02-20'),
  },
  {
    id: 12, name: 'Isabel Jiménez', phone: '55551012', email: 'isabel@email.com',
    address: '9a Av. 1-23, Zona 2', isVip: true,
    globalDiscount: 18, globalDiscountActive: true,
    serviceDiscounts: [
      { serviceId: 4, serviceName: 'Lavado en Seco', discount: 30, active: true },
      { serviceId: 3, serviceName: 'Planchado', discount: 20, active: true },
    ],
    totalOrders: 44, totalSpent: 6890.00,
    lastOrderDate: new Date('2026-03-23'), createdAt: new Date('2023-07-12'),
  },
];


@Component({
  selector: 'app-list',
  imports: [CommonModule, FormsModule, RouterLink, SelectModule, PaginatorModule],
  templateUrl: './list.html',
  styleUrl: './list.scss',
})
export class List implements OnInit {

  allCustomers = signal<Customer[]>([]);

  // ── Filtros ──────────────────────────────────────
  searchTerm = signal('');
  filterType = signal<'all' | 'vip' | 'discount' | 'no-discount'>('all');

  filterOptions = [
    { label: 'Todos los clientes', value: 'all' },
    { label: 'Solo VIP', value: 'vip' },
    { label: 'Con descuento activo', value: 'discount' },
    { label: 'Sin descuento', value: 'no-discount' },
  ];

  // ── Paginación ───────────────────────────────────
  pageSize = signal(10);
  pageFirst = signal(0);

  // ── Panel lateral ────────────────────────────────
  selectedCustomer = signal<Customer | null>(null);
  panelOpen = signal(false);

  // ── Computed ─────────────────────────────────────
  filteredCustomers = computed(() => {
    let list = this.allCustomers();
    const term = this.searchTerm().toLowerCase().trim();

    if (term.length >= 2) {
      list = list.filter(c =>
        c.name.toLowerCase().includes(term) ||
        c.phone.includes(term) ||
        c.email.toLowerCase().includes(term)
      );
    }

    switch (this.filterType()) {
      case 'vip':
        list = list.filter(c => c.isVip); break;
      case 'discount':
        list = list.filter(c => c.globalDiscountActive && c.globalDiscount > 0); break;
      case 'no-discount':
        list = list.filter(c => !c.globalDiscountActive || c.globalDiscount === 0); break;
    }

    return list;
  });

  pagedCustomers = computed(() => {
    const start = this.pageFirst();
    return this.filteredCustomers().slice(start, start + this.pageSize());
  });

  totalRecords = computed(() => this.filteredCustomers().length);

  // Estadísticas para las cards del header
  stats = computed(() => {
    const all = this.allCustomers();
    return {
      total: all.length,
      vip: all.filter(c => c.isVip).length,
      withDiscount: all.filter(c => c.globalDiscountActive && c.globalDiscount > 0).length,
      totalSpent: all.reduce((s, c) => s + c.totalSpent, 0),
    };
  });

  // ── Ciclo de vida ────────────────────────────────
  ngOnInit() {
    this.allCustomers.set(MOCK_CUSTOMERS);
  }

  // ── Acciones ─────────────────────────────────────
  selectCustomer(customer: Customer) {
    this.selectedCustomer.set(customer);
    this.panelOpen.set(true);
  }

  closePanel() {
    this.panelOpen.set(false);
    setTimeout(() => this.selectedCustomer.set(null), 280);
  }

  onPageChange(event: { first?: number; rows?: number }) {
    this.pageFirst.set(event.first ?? 0);
    this.pageSize.set(event.rows ?? this.pageSize());
  }

  resetPage() { this.pageFirst.set(0); }

  // ── Helpers de vista ─────────────────────────────
  formatDate(date: Date | null): string {
    if (!date) return '—';
    return date.toLocaleDateString('es-GT', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatCurrency(amount: number): string {
    return `Q${amount.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  getAvatarColor(id: number): string {
    const colors = ['#11d4c4', '#6366f1', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ef4444', '#ec4899'];
    return colors[id % colors.length];
  }

  activeDiscountsCount(customer: Customer): number {
    return customer.serviceDiscounts.filter(d => d.active).length;
  }

  hasAnyDiscount(customer: Customer): boolean {
    return (customer.globalDiscountActive && customer.globalDiscount > 0) ||
      customer.serviceDiscounts.some(d => d.active);
  }

}

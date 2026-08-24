import { CommonModule } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';


// ── Tipos ──────────────────────────────────────────────────────────────────

export interface ServiceDiscount {
  serviceId: number;
  serviceName: string;
  discount: number;
  active: boolean;
}

export interface CustomerForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  isVip: boolean;
  globalDiscount: number;
  globalDiscountActive: boolean;
  serviceDiscounts: ServiceDiscount[];
}

// ── Servicios del catálogo (mock — en prod vendrán del backend) ────────────
const CATALOG_SERVICES = [
  { id: 1, name: 'Lavado' },
  { id: 2, name: 'Secado' },
  { id: 3, name: 'Planchado' },
  { id: 4, name: 'Lavado en Seco' },
  { id: 5, name: 'Eco Friendly' },
  { id: 6, name: 'Recolección' },
  { id: 7, name: 'Entrega' },
];

// ── Mock de cliente existente (simula carga desde el backend) ─────────────
const MOCK_EXISTING: Record<number, CustomerForm> = {
  1: {
    name: 'Sarah Jenkins', phone: '55551001', email: 'sarah@email.com',
    address: '6a Av. 12-34, Zona 1', notes: 'Cliente frecuente, prefiere lavado en frío',
    isVip: true, globalDiscount: 15, globalDiscountActive: true,
    serviceDiscounts: [
      { serviceId: 6, serviceName: 'Recolección', discount: 100, active: true },
      { serviceId: 7, serviceName: 'Entrega', discount: 50, active: true },
    ],
  },
};


@Component({
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterLink, ToggleSwitchModule, SelectModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register implements OnInit {

  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // ── Modo crear / editar ──────────────────────────────────────────────
  isEditMode = signal(false);
  customerId = signal<number | null>(null);
  isSaving = signal(false);
  saveSuccess = signal(false);

  // ── Catálogo de servicios ────────────────────────────────────────────
  catalogServices = CATALOG_SERVICES;

  // ── Formulario ───────────────────────────────────────────────────────
  form = signal<CustomerForm>({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    isVip: false,
    globalDiscount: 0,
    globalDiscountActive: false,
    serviceDiscounts: [],
  });

  // ── Errores de validación ────────────────────────────────────────────
  errors = signal<Partial<Record<keyof CustomerForm, string>>>({});

  // ── Selector de servicio para agregar descuento ──────────────────────
  selectedServiceId = signal<number | null>(null);
  newDiscountPct = signal<number>(0);

  // Servicios que aún no tienen descuento configurado
  availableServices = computed(() => {
    const existing = this.form().serviceDiscounts.map(d => d.serviceId);
    return this.catalogServices.filter(s => !existing.includes(s.id));
  });

  // ── Computed ─────────────────────────────────────────────────────────
  hasActiveServiceDiscounts = computed(() =>
    this.form().serviceDiscounts.some(d => d.active)
  );

  pageTitle = computed(() =>
    this.isEditMode() ? 'Editar Cliente' : 'Nuevo Cliente'
  );

  // ── Ciclo de vida ────────────────────────────────────────────────────
  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.isEditMode.set(true);
      this.customerId.set(+id);
      this.loadCustomer(+id);
    }
  }

  loadCustomer(id: number) {
    const data = MOCK_EXISTING[id];
    if (data) this.form.set({ ...data });
  }

  // ── Helpers de formulario ────────────────────────────────────────────
  updateField<K extends keyof CustomerForm>(field: K, value: CustomerForm[K]) {
    this.form.update(f => ({ ...f, [field]: value }));
    // Limpiar error del campo al modificarlo
    if (this.errors()[field]) {
      this.errors.update(e => ({ ...e, [field]: undefined }));
    }
  }

  // ── Descuento global ─────────────────────────────────────────────────
  onGlobalDiscountChange(value: number) {
    const clamped = Math.min(100, Math.max(0, value || 0));
    this.updateField('globalDiscount', clamped);
    // Si pone un descuento > 0 y estaba inactivo, activar automáticamente
    if (clamped > 0 && !this.form().globalDiscountActive) {
      this.updateField('globalDiscountActive', true);
    }
    if (clamped === 0) {
      this.updateField('globalDiscountActive', false);
    }
  }

  // ── Descuentos por servicio ──────────────────────────────────────────
  addServiceDiscount() {
    const serviceId = this.selectedServiceId();
    const pct = Math.min(100, Math.max(0, this.newDiscountPct() || 0));
    if (!serviceId || pct === 0) return;

    const service = this.catalogServices.find(s => s.id === serviceId);
    if (!service) return;

    const newDiscount: ServiceDiscount = {
      serviceId: service.id,
      serviceName: service.name,
      discount: pct,
      active: true,
    };

    this.form.update(f => ({
      ...f,
      serviceDiscounts: [...f.serviceDiscounts, newDiscount],
    }));

    // Reset selector
    this.selectedServiceId.set(null);
    this.newDiscountPct.set(0);
  }

  updateServiceDiscount(serviceId: number, field: 'discount' | 'active', value: number | boolean) {
    this.form.update(f => ({
      ...f,
      serviceDiscounts: f.serviceDiscounts.map(d =>
        d.serviceId === serviceId ? { ...d, [field]: value } : d
      ),
    }));
  }

  removeServiceDiscount(serviceId: number) {
    this.form.update(f => ({
      ...f,
      serviceDiscounts: f.serviceDiscounts.filter(d => d.serviceId !== serviceId),
    }));
  }

  // ── Validación ───────────────────────────────────────────────────────
  validate(): boolean {
    const f = this.form();
    const errs: Partial<Record<keyof CustomerForm, string>> = {};

    if (!f.name.trim()) errs.name = 'El nombre es requerido';
    if (!f.phone.trim()) errs.phone = 'El teléfono es requerido';
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
      errs.email = 'Ingresa un correo válido';
    }
    if (f.globalDiscount < 0 || f.globalDiscount > 100) {
      errs.globalDiscount = 'El descuento debe estar entre 0 y 100';
    }

    this.errors.set(errs);
    return Object.keys(errs).length === 0;
  }

  // ── Guardar ──────────────────────────────────────────────────────────
  async save() {
    if (!this.validate()) return;
    this.isSaving.set(true);

    // Simula llamada al backend
    await new Promise(r => setTimeout(r, 800));

    console.log('Guardando cliente:', this.form());
    this.isSaving.set(false);
    this.saveSuccess.set(true);

    setTimeout(() => {
      this.router.navigate(['/customers']);
    }, 1000);
  }

  cancel() {
    this.router.navigate(['/customers']);
  }

  availableServicesOptions = computed(() =>
    this.availableServices().map(s => ({ label: s.name, value: s.id }))
  );

}

import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { QuickCustomerForm, QuickCustomerModal } from '../../customers/quick-customer-modal/quick-customer-modal';

interface Service {
  id: number;
  name: string;
  price: number;
}

interface OrderItem {
  id: number;
  serviceId: number;
  serviceName: string;
  pricePerUnit: number;
  quantity: number;
  discountPercent: number;
  subtotal: number;
  notes: string;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  isVip: boolean;
  globalDiscount: number;
  serviceDiscounts: { serviceId: number; discount: number }[];
}

interface PickupData {
  address: string;
  reference: string;
  scheduledDate: Date | null;
  scheduledTime: string;
  notes: string;
}

interface DeliveryData {
  address: string;
  reference: string;
  notes: string;
  recipientName: string;
  recipientPhone: string;
}

@Component({
  selector: 'app-new-order',
  imports: [CommonModule, FormsModule, SelectModule, DatePickerModule, QuickCustomerModal],
  standalone: true,
  templateUrl: './new-order.html',
  styleUrl: './new-order.scss',
   encapsulation: ViewEncapsulation.None,
})
export class NewOrder {

  private router = inject(Router);
  today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  minDate = new Date();
  priorityCharge = signal(0);

  estimatedDateObj = signal<Date | null>(null);

  onDateChange(date: Date) {
    this.estimatedDateObj.set(date);
    this.estimatedDate.set(date ? date.toISOString().split('T')[0] : '');
  }
  showQuickCustomerModal = signal(false);

  services: Service[] = [
    { id: 1, name: 'Lavado', price: 20.00 },
    { id: 2, name: 'Secado', price: 20.00 },
    { id: 3, name: 'Planchado', price: 15.00 },
    { id: 4, name: 'Lavado en Seco', price: 45.00 },
    { id: 5, name: 'Eco Friendly', price: 30.00 },
    { id: 6, name: 'Recolección', price: 10.00 },
    { id: 7, name: 'Entrega', price: 10.00 },
  ];

  serviceOptions = this.services.map(s => ({
    label: `${s.name} — Q${s.price.toFixed(2)}`,
    value: s.id,
  }));

  timeSlots: string[] = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
    '17:00', '17:30', '18:00',
  ];
  timeOptions = this.timeSlots.map(t => ({ label: t, value: t }));

  mockCustomers: Customer[] = [
    { id: 1, name: 'Sarah Jenkins', phone: '55551001', email: 'sarah@email.com', isVip: true, globalDiscount: 15, serviceDiscounts: [{ serviceId: 6, discount: 100 }] },
    { id: 2, name: 'Mark Thompson', phone: '55551002', email: 'mark@email.com', isVip: false, globalDiscount: 0, serviceDiscounts: [] },
    { id: 3, name: 'Elena Rodriguez', phone: '55551003', email: 'elena@email.com', isVip: true, globalDiscount: 10, serviceDiscounts: [] },
  ];

  searchTerm = signal('');
  searchResults = signal<Customer[]>([]);
  selectedCustomer = signal<Customer | null>(null);
  showResults = signal(false);

  items = signal<OrderItem[]>([]);
  nextItemId = 1;

  priority = signal<'normal' | 'high'>('normal');
  estimatedDate = signal('');
  orderDiscount = signal(0);
  cashReceived = signal(0);
  orderNotes = signal('');

  pickupData = signal<PickupData>({
    address: '', reference: '', scheduledDate: null, scheduledTime: '', notes: '',
  });

  deliveryData = signal<DeliveryData>({
    address: '', reference: '', notes: '', recipientName: '', recipientPhone: '',
  });

  // Controla si entrega usa la misma dirección que recolección
  sameAsPickup = signal(false);

  hasPickup = computed(() =>
    this.items().some(i => i.serviceName.toLowerCase().includes('recolección'))
  );

  hasDelivery = computed(() =>
    this.items().some(i => i.serviceName.toLowerCase().includes('entrega'))
  );

  // ── Toggle "misma dirección" ───────────────────────
  toggleSameAsPickup(enabled: boolean) {
    this.sameAsPickup.set(enabled);
    if (enabled) {
      const pickup = this.pickupData();
      this.deliveryData.update(d => ({
        ...d,
        address: pickup.address,
        reference: pickup.reference,
      }));
    }
  }

  // Actualizar pickup — si sameAsPickup activo, también sincroniza entrega
  updatePickup(patch: Partial<PickupData>) {
    this.pickupData.update(d => ({ ...d, ...patch }));
    if (this.sameAsPickup()) {
      const deliveryPatch: Partial<DeliveryData> = {};
      if (patch.address !== undefined) deliveryPatch.address = patch.address;
      if (patch.reference !== undefined) deliveryPatch.reference = patch.reference;
      if (Object.keys(deliveryPatch).length > 0) {
        this.deliveryData.update(d => ({ ...d, ...deliveryPatch }));
      }
    }
  }

  // Si el usuario edita dirección/referencia manualmente en entrega → romper sync
  updateDelivery(patch: Partial<DeliveryData>) {
    if (this.sameAsPickup() && (patch.address !== undefined || patch.reference !== undefined)) {
      this.sameAsPickup.set(false);
    }
    this.deliveryData.update(d => ({ ...d, ...patch }));
  }

  onPickupDateChange(date: Date) {
    this.updatePickup({ scheduledDate: date });
  }

  onSearch(term: string) {
    this.searchTerm.set(term);
    if (term.length < 2) { this.searchResults.set([]); this.showResults.set(false); return; }
    this.searchResults.set(this.mockCustomers.filter(c =>
      c.name.toLowerCase().includes(term.toLowerCase()) || c.phone.includes(term)
    ));
    this.showResults.set(true);
  }

  selectCustomer(customer: Customer) {
    this.selectedCustomer.set(customer);
    this.searchTerm.set(customer.name);
    this.showResults.set(false);
    this.recalcAllItems();
  }

  clearCustomer() {
    this.selectedCustomer.set(null);
    this.searchTerm.set('');
    this.searchResults.set([]);
    this.recalcAllItems();
  }

  addItem() {
    const s = this.services[0];
    this.items.update(list => [...list, {
      id: this.nextItemId++, serviceId: s.id, serviceName: s.name,
      pricePerUnit: s.price, quantity: 1,
      discountPercent: this.getServiceDiscount(s.id),
      subtotal: s.price, notes: '',
    }]);
  }

  removeItem(id: number) {
    this.items.update(list => list.filter(i => i.id !== id));
  }

  onServiceChange(itemId: number, serviceId: number) {
    const service = this.services.find(s => s.id === +serviceId);
    if (!service) return;
    this.items.update(list => list.map(i => {
      if (i.id !== itemId) return i;
      const discount = this.getServiceDiscount(service.id);
      return { ...i, serviceId: service.id, serviceName: service.name, pricePerUnit: service.price, discountPercent: discount, subtotal: this.calcItemSubtotal(i.quantity, service.price, discount) };
    }));
  }

  onQuantityChange(itemId: number, quantity: number) {
    this.items.update(list => list.map(i =>
      i.id !== itemId ? i : { ...i, quantity, subtotal: this.calcItemSubtotal(quantity, i.pricePerUnit, i.discountPercent) }
    ));
  }

  onItemDiscountChange(itemId: number, discount: number) {
    this.items.update(list => list.map(i =>
      i.id !== itemId ? i : { ...i, discountPercent: discount, subtotal: this.calcItemSubtotal(i.quantity, i.pricePerUnit, discount) }
    ));
  }

  getServiceDiscount(serviceId: number): number {
    const c = this.selectedCustomer();
    if (!c) return 0;
    return c.serviceDiscounts.find(s => s.serviceId === serviceId)?.discount ?? c.globalDiscount;
  }

  calcItemSubtotal(qty: number, price: number, discount: number): number {
    return qty * price * (1 - discount / 100);
  }

  recalcAllItems() {
    this.items.update(list => list.map(i => {
      const discount = this.getServiceDiscount(i.serviceId);
      return { ...i, discountPercent: discount, subtotal: this.calcItemSubtotal(i.quantity, i.pricePerUnit, discount) };
    }));
  }

  subtotal = computed(() => this.items().reduce((s, i) => s + i.subtotal, 0));
  clientDiscountAmount = computed(() => { const c = this.selectedCustomer(); if (!c || !c.globalDiscount) return 0; return this.items().reduce((s, i) => s + (i.quantity * i.pricePerUnit - i.subtotal), 0); });
  orderDiscountAmount = computed(() => this.subtotal() * (this.orderDiscount() / 100));
  taxBase = computed(() => this.subtotal() - this.orderDiscountAmount());
  tax = computed(() => this.taxBase() * 0.12);
  total = computed(() => this.taxBase() + this.tax() + this.priorityCharge());
  change = computed(() => Math.max(0, this.cashReceived() - this.total()));
  subtotalWithoutDiscount = computed(() => this.items().reduce((s, i) => s + i.quantity * i.pricePerUnit, 0));

  completeOrder() {
    if (this.items().length === 0) return;
    console.log('Orden:', {
      customer: this.selectedCustomer(), items: this.items(), priority: this.priority(),
      estimatedDate: this.estimatedDate(), subtotal: this.subtotal(), tax: this.tax(),
      total: this.total(), cashReceived: this.cashReceived(), change: this.change(),
      notes: this.orderNotes(),
      ...(this.hasPickup() && { pickup: this.pickupData() }),
      ...(this.hasDelivery() && { delivery: this.deliveryData() }),
    });
    alert('Orden completada exitosamente');
  }

  openQuickCustomerModal() {
    this.showQuickCustomerModal.set(true);
  }

  onQuickCustomerCreated(data: QuickCustomerForm) {
    // Llama tu servicio para guardar el cliente
    // Luego lo seleccionas directamente:
    const newCustomer: Customer = {
      id: Date.now(), // el backend te dará el ID real
      name: data.name,
      phone: data.phone,
      email: data.email,
      isVip: false,
      globalDiscount: 0,
      serviceDiscounts: [],
    };
    this.selectCustomer(newCustomer);
  }
}
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BranchService } from '../../core/services/branch.service';
import { InventoryCategoryApiService, InventoryCategoryDto } from '../../core/services/inventory-category.service';
import { AlertService } from '../../core/services/alert.service';
import { DaySchedule, GeneralInfo, ServiceItem, SettingsTab, StationConfig } from '../../core/interface/settingInterface';
import { BranchStationPayload } from '../../core/interface/branchInterface';
import { forkJoin } from 'rxjs';

const WEEKDAY_LABELS: Record<number, string> = {
  1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 0: 'Domingo',
};
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private branchApi = inject(BranchService);
  private categoryApi = inject(InventoryCategoryApiService);
  private alert = inject(AlertService);

  branchUuid = signal<string>('');
  isLoading = signal(true);

  activeTab = signal<SettingsTab>('general');

  tabs: { key: SettingsTab; label: string; icon: string }[] = [
    { key: 'general', label: 'General', icon: 'store' },
    { key: 'services', label: 'Servicios', icon: 'sell' },
    { key: 'board', label: 'Tablero', icon: 'view_kanban' },
    { key: 'inventory_categories', label: 'Categorías de inventario', icon: 'category' },
    // TODO: reactivar cuando exista backend real para notificaciones/WhatsApp
    // { key: 'notifications', label: 'Notificaciones', icon: 'notifications' },
    // { key: 'whatsapp', label: 'WhatsApp', icon: 'chat' },
  ];

  // ── General ────────────────────────────────────────
  generalInfo = signal<GeneralInfo>({ name: '', email: '', phone: '', address: '', city: '', zipCode: '' });
  schedule = signal<DaySchedule[]>(
    WEEKDAY_ORDER.map(w => ({ weekday: w, label: WEEKDAY_LABELS[w], open: w !== 0, openTime: '08:00', closeTime: '18:00' }))
  );
  generalHasChanges = signal(false);
  savingGeneral = signal(false);

  updateGeneralField<K extends keyof GeneralInfo>(field: K, value: GeneralInfo[K]) {
    this.generalInfo.update(info => ({ ...info, [field]: value }));
    this.generalHasChanges.set(true);
  }

  toggleDayOpen(weekday: number) {
    this.schedule.update(list => list.map(d => d.weekday === weekday ? { ...d, open: !d.open } : d));
    this.generalHasChanges.set(true);
  }

  updateDayTime(weekday: number, field: 'openTime' | 'closeTime', value: string) {
    this.schedule.update(list => list.map(d => d.weekday === weekday ? { ...d, [field]: value } : d));
    this.generalHasChanges.set(true);
  }

  saveGeneral() {
    this.savingGeneral.set(true);
    this.branchApi.update(this.branchUuid(), {
      branchName: this.generalInfo().name,
      branchEmail: this.generalInfo().email,
      branchPhone: this.generalInfo().phone,
      branchAddress: this.generalInfo().address,
      branchCity: this.generalInfo().city,
      branchZipCode: this.generalInfo().zipCode,
      schedule: this.schedule().map(d => ({
        weekday: d.weekday,
        isClosed: !d.open,
        openTime: d.open ? d.openTime : undefined,
        closeTime: d.open ? d.closeTime : undefined,
      })),
    }).subscribe({
      next: () => {
        this.savingGeneral.set(false);
        this.generalHasChanges.set(false);
        this.alert.success('Información general actualizada');
      },
      error: err => {
        this.savingGeneral.set(false);
        this.alert.error(err?.error?.message || 'No se pudo guardar');
      },
    });
  }

  discardGeneral() {
    this.loadBranch();
    this.generalHasChanges.set(false);
  }

  // ── Servicios ──────────────────────────────────────
  services = signal<ServiceItem[]>([]);
  servicesHasChanges = signal(false);
  savingServices = signal(false);
  showAddService = signal(false);
  newServiceName = signal('');
  newServicePrice = signal<number>(0);

  updateServiceField(id: string, field: 'name' | 'price', value: string | number) {
    this.services.update(list => list.map(s => s.id === id ? { ...s, [field]: value } : s));
    this.servicesHasChanges.set(true);
  }

  openAddService() {
    this.newServiceName.set('');
    this.newServicePrice.set(0);
    this.showAddService.set(true);
  }

  cancelAddService() {
    this.showAddService.set(false);
  }

  confirmAddService() {
    const name = this.newServiceName().trim();
    if (!name) return;
    this.services.update(list => [...list, { id: 's_' + Date.now(), name, price: this.newServicePrice() || 0 }]);
    this.servicesHasChanges.set(true);
    this.showAddService.set(false);
  }

  removeService(id: string) {
    this.services.update(list => list.filter(s => s.id !== id));
    this.servicesHasChanges.set(true);
  }

  saveServices() {
    this.savingServices.set(true);
    this.branchApi.update(this.branchUuid(), {
      services: this.services().map(s => ({ name: s.name, price: s.price })),
    }).subscribe({
      next: () => {
        this.savingServices.set(false);
        this.servicesHasChanges.set(false);
        this.alert.success('Servicios actualizados');
      },
      error: err => {
        this.savingServices.set(false);
        this.alert.error(err?.error?.message || 'No se pudo guardar');
      },
    });
  }

  discardServices() {
    this.loadBranch();
    this.servicesHasChanges.set(false);
  }

  // ── Tablero (estaciones) ───────────────────────────
  stations = signal<StationConfig[]>([]);
  hasChanges = signal(false);
  savingStations = signal(false);
  showAddForm = signal(false);
  newStationName = signal('');
  readonly defaultIcon = 'task_alt';
  readonly defaultColor = '#64748b';

  toggleStation(key: string) {
    this.stations.update(list => list.map(s => s.key === key ? { ...s, enabled: !s.enabled } : s));
    this.hasChanges.set(true);
  }

  updateTime(key: string, value: number) {
    const minutes = Number.isFinite(value) && value > 0 ? value : 1;
    this.stations.update(list => list.map(s => s.key === key ? { ...s, expectedMinutes: minutes } : s));
    this.hasChanges.set(true);
  }

  moveUp(index: number) {
    if (index === 0) return;
    this.stations.update(list => {
      const copy = [...list];
      [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
      return copy;
    });
    this.hasChanges.set(true);
  }

  moveDown(index: number) {
    this.stations.update(list => {
      if (index === list.length - 1) return list;
      const copy = [...list];
      [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]];
      return copy;
    });
    this.hasChanges.set(true);
  }

  enabledCount(): number {
    return this.stations().filter(s => s.enabled).length;
  }

  openAddForm() {
    this.newStationName.set('');
    this.showAddForm.set(true);
  }

  cancelAddForm() {
    this.showAddForm.set(false);
  }

  confirmAddStation() {
    const name = this.newStationName().trim();
    if (!name) return;
    const key = name.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now();
    this.stations.update(list => [
      ...list,
      { uuid: null, key, label: name, icon: this.defaultIcon, color: this.defaultColor, enabled: true, expectedMinutes: 30 },
    ]);
    this.hasChanges.set(true);
    this.showAddForm.set(false);
  }

  removeStation(key: string) {
    this.stations.update(list => list.filter(s => s.key !== key));
    this.hasChanges.set(true);
  }

  saveChanges() {
    if (this.enabledCount() === 0) {
      this.alert.warn('Necesitas al menos una estación activa');
      return;
    }
    this.savingStations.set(true);
    const payload: BranchStationPayload[] = this.stations().map((s, i) => ({
      key: s.key,
      label: s.label,
      icon: s.icon,
      color: s.color,
      position: i,
      enabled: s.enabled,
      expectedMinutes: s.expectedMinutes,
    }));

    this.branchApi.update(this.branchUuid(), { stations: payload }).subscribe({
      next: () => {
        this.savingStations.set(false);
        this.hasChanges.set(false);
        this.alert.success('Estaciones actualizadas');
        this.loadBranch(); // recarga uuids reales de estaciones nuevas
      },
      error: err => {
        this.savingStations.set(false);
        this.alert.error(err?.error?.message || 'No se pudo guardar');
      },
    });
  }

  discardChanges() {
    this.loadBranch();
    this.hasChanges.set(false);
  }

  // ── Categorías de inventario (a nivel EMPRESA, no sucursal) ───
  inventoryCategories = signal<(InventoryCategoryDto & { isNew?: boolean })[]>([]);
  categoriesHasChanges = signal(false);
  savingCategories = signal(false);
  showAddCategory = signal(false);
  newCategoryName = signal('');
  categoryPendingDelete = signal<InventoryCategoryDto | null>(null);
  readonly categoryColorPalette = ['#0ea5e9', '#f59e0b', '#8b5cf6', '#10b981', '#ec4899', '#f43f5e', '#64748b'];


  loadCategories(): void {
    this.categoryApi.list().subscribe({
      next: res => {
        this.inventoryCategories.set(res.data.categories);
        this.categoriesHasChanges.set(false);
      },
      error: () => this.alert.warn('No se pudieron cargar las categorías de inventario'),
    });
  }

  updateCategoryField(uuid: string, field: 'name' | 'color', value: string) {
    this.inventoryCategories.update(list =>
      list.map(c => c.uuid === uuid ? { ...c, [field]: value } : c)
    );
    this.categoriesHasChanges.set(true);
  }

  openAddCategory() {
    this.newCategoryName.set('');
    this.showAddCategory.set(true);
  }

  cancelAddCategory() {
    this.showAddCategory.set(false);
  }

  confirmAddCategory() {
    const name = this.newCategoryName().trim();
    if (!name) return;
    const nextColor = this.categoryColorPalette[this.inventoryCategories().length % this.categoryColorPalette.length];

    // Fila temporal en memoria — todavía no existe en el backend.
    this.inventoryCategories.update(list => [
      ...list,
      { uuid: 'temp_' + Date.now(), name, color: nextColor, productCount: 0, isNew: true },
    ]);
    this.categoriesHasChanges.set(true);
    this.showAddCategory.set(false);
  }

  requestDeleteCategory(category: InventoryCategoryDto & { isNew?: boolean }) {
    // Si es una fila nueva aún no guardada, se quita directo, sin backend
    if (category.isNew) {
      this.inventoryCategories.update(list => list.filter(c => c.uuid !== category.uuid));
      this.categoriesHasChanges.set(true);
      return;
    }
    this.categoryPendingDelete.set(category);
  }

  cancelDeleteCategory() {
    this.categoryPendingDelete.set(null);
  }
  confirmDeleteCategory() {
    const category = this.categoryPendingDelete();
    if (!category || category.productCount > 0) return;
    this.categoryApi.delete(category.uuid).subscribe({
      next: () => {
        this.inventoryCategories.update(list => list.filter(c => c.uuid !== category.uuid));
        this.categoryPendingDelete.set(null);
        this.alert.success('Categoría eliminada');
      },
      error: err => {
        this.categoryPendingDelete.set(null);
        this.alert.error(err?.error?.message || 'No se pudo eliminar');
      },
    });
  }

  saveCategories(): void {
    const categories = this.inventoryCategories();
    if (categories.length === 0) return;

    this.savingCategories.set(true);

    const requests = categories.map(c =>
      c.isNew
        ? this.categoryApi.create({ name: c.name, color: c.color })
        : this.categoryApi.update(c.uuid, { name: c.name, color: c.color })
    );

    forkJoin(requests).subscribe({
      next: () => {
        this.savingCategories.set(false);
        this.alert.success('Categorías guardadas correctamente');
        this.loadCategories(); // recarga con uuids reales de las nuevas
      },
      error: err => {
        this.savingCategories.set(false);
        this.alert.error(err?.error?.message || 'No se pudieron guardar todas las categorías');
        this.loadCategories();
      },
    });
  }

  discardCategories(): void {
    this.loadCategories();
  }

  // ══════════════════════════════════════════════════
  // TODO: Notificaciones y WhatsApp — sin backend todavía.
  // No existe ningún modelo en la base de datos para esto (ni
  // preferencias de notificación, ni número/mensajes de WhatsApp).
  // Cuando se diseñe ese schema, restaurar estas pestañas siguiendo
  // el mismo patrón que General/Servicios/Tablero de este archivo.
  // ══════════════════════════════════════════════════

  // ── Carga inicial ──────────────────────────────────
  ngOnInit(): void {
    const uuid = this.route.snapshot.paramMap.get('branchUuid');
    if (!uuid) {
      this.alert.error('No se indicó qué sucursal configurar');
      this.router.navigate(['/laundries']);
      return;
    }
    this.branchUuid.set(uuid);
    this.loadBranch();
    this.loadCategories();
  }

  private loadBranch(): void {
    this.isLoading.set(true);
    this.branchApi.detail(this.branchUuid()).subscribe({
      next: res => {
        const b = res.data.branch;

        this.generalInfo.set({
          name: b.name,
          email: b.email ?? '',
          phone: b.phone ?? '',
          address: b.address ?? '',
          city: b.city ?? '',
          zipCode: b.zipCode ?? '',
        });

        if (b.scheduleDetailed.length > 0) {
          this.schedule.set(
            WEEKDAY_ORDER.map(w => {
              const found = b.scheduleDetailed.find(d => d.weekday === w);
              return {
                weekday: w,
                label: WEEKDAY_LABELS[w],
                open: found ? !found.isClosed : w !== 0,
                openTime: found?.openTime ?? '08:00',
                closeTime: found?.closeTime ?? '18:00',
              };
            })
          );
        }

        this.services.set(b.servicesDetailed.map((s, i) => ({ id: 's_' + i, name: s.name, price: s.price })));

        this.stations.set(
          b.stationsDetailed.map(s => ({
            uuid: s.uuid,
            key: s.key,
            label: s.label,
            icon: s.icon ?? this.defaultIcon,
            color: s.color ?? this.defaultColor,
            enabled: s.enabled,
            expectedMinutes: s.expectedMinutes,
          }))
        );

        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.alert.error('No se pudo cargar la información de la sucursal');
      },
    });
  }
}
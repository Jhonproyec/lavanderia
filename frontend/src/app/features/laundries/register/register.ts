import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SelectModule } from 'primeng/select';
import { BranchService } from '../../../core/services/branch.service';
import { UserService } from '../../../core/services/user.service';
import { AlertService } from '../../../core/services/alert.service';
import { BranchSchedulePayload, BranchServicePayload } from '../../../core/interface/branchInterface';


interface Service {
  id: number;
  name: string;
  price: number;
  active: boolean;
}

interface DayForm {
  weekday: number;
  label: string;
  open: string;
  close: string;
  closed: boolean;
}

@Component({
  selector: 'app-register',
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, SelectModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
  standalone: true
})
export class Register implements OnInit {

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private branchApi = inject(BranchService);
  private userApi = inject(UserService);
  private alert = inject(AlertService);

  isSaving = signal(false);
  isEditMode = signal(false);
  editingUuid = signal<string | null>(null);
  isLoadingRecord = signal(false);

  // ── Servicios ──────────────────────────────
  services = signal<Service[]>([
    { id: 1, name: 'Lavado', price: 25.00, active: true },
    { id: 2, name: 'Secado', price: 15.00, active: true },
    { id: 3, name: 'Planchado', price: 20.00, active: true },
  ]);

  hoveredService = signal<number | null>(null);
  showNewServiceForm = signal(false);
  editingService = signal<number | null>(null);

  newServiceName = '';
  newServicePrice = 0;
  editServiceName = '';
  editServicePrice = 0;

  // ── Horarios ───────────────────────────────
  days = signal<DayForm[]>([
    { weekday: 1, label: 'Lunes', open: '08:00', close: '20:00', closed: false },
    { weekday: 2, label: 'Martes', open: '08:00', close: '20:00', closed: false },
    { weekday: 3, label: 'Miércoles', open: '08:00', close: '20:00', closed: false },
    { weekday: 4, label: 'Jueves', open: '08:00', close: '20:00', closed: false },
    { weekday: 5, label: 'Viernes', open: '08:00', close: '20:00', closed: false },
    { weekday: 6, label: 'Sábado', open: '09:00', close: '18:00', closed: false },
    { weekday: 0, label: 'Domingo', open: '', close: '', closed: true },
  ]);

  // ── Gerentes disponibles (reales, tipo STAFF) ──
  managers = signal<{ id: string; name: string }[]>([]);

  isActive = signal(true);

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    address: ['', Validators.required],
    city: ['', Validators.required],
    zipCode: [''],
    managerId: [''],
  });

  ngOnInit(): void {
    this.userApi.list().subscribe({
      next: res => {
        const staff = res.data.users.filter(u => u.type === 'STAFF' && u.isActive);
        this.managers.set(staff.map(u => ({ id: u.uuid, name: u.name })));
      },
      error: () => this.alert.warn('No se pudieron cargar los gerentes disponibles'),
    });

    const uuid = this.route.snapshot.paramMap.get('id');
    if (uuid) {
      this.isEditMode.set(true);
      this.editingUuid.set(uuid);
      this.loadBranch(uuid);
    }
  }

  private loadBranch(uuid: string): void {
    this.isLoadingRecord.set(true);
    this.branchApi.detail(uuid).subscribe({
      next: res => {
        const b = res.data.branch;
        this.form.patchValue({
          name: b.name,
          email: b.email ?? '',
          phone: b.phone ?? '',
          address: b.address ?? '',
          city: b.city ?? '',
          zipCode: b.zipCode ?? '',
          managerId: b.manager?.uuid ?? '',
        });

        this.services.set(
          b.servicesDetailed.map((s, i) => ({ id: i + 1, name: s.name, price: s.price, active: true }))
        );

        if (b.scheduleDetailed.length > 0) {
          const labels: Record<number, string> = {
            0: 'Domingo', 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado',
          };
          this.days.set(
            b.scheduleDetailed
              .sort((a, c) => (a.weekday === 0 ? 7 : a.weekday) - (c.weekday === 0 ? 7 : c.weekday))
              .map(d => ({
                weekday: d.weekday,
                label: labels[d.weekday],
                open: d.openTime ?? '',
                close: d.closeTime ?? '',
                closed: d.isClosed,
              }))
          );
        }

        this.isLoadingRecord.set(false);
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.alert.error('No se pudo cargar la sucursal');
        this.router.navigate(['/laundries']);
      },
    });
  }

  // ── Servicios: métodos ─────────────────────

  addService() {
    if (!this.newServiceName.trim() || this.newServicePrice <= 0) return;
    const newId = Date.now();
    this.services.update(list => [
      ...list,
      { id: newId, name: this.newServiceName.trim(), price: this.newServicePrice, active: true }
    ]);
    this.newServiceName = '';
    this.newServicePrice = 0;
    this.showNewServiceForm.set(false);
  }

  startEdit(service: Service) {
    this.editingService.set(service.id);
    this.editServiceName = service.name;
    this.editServicePrice = service.price;
  }

  saveEdit(id: number) {
    this.services.update(list =>
      list.map(s => s.id === id
        ? { ...s, name: this.editServiceName, price: this.editServicePrice }
        : s
      )
    );
    this.editingService.set(null);
  }

  deleteService(id: number) {
    this.services.update(list => list.filter(s => s.id !== id));
  }

  toggleService(id: number) {
    this.services.update(list =>
      list.map(s => s.id === id ? { ...s, active: !s.active } : s)
    );
  }

  // ── Horarios: métodos ──────────────────────

  updateDay(weekday: number, field: 'open' | 'close' | 'closed', value: string | boolean) {
    this.days.update(list =>
      list.map(d => d.weekday === weekday ? { ...d, [field]: value } : d)
    );
  }

  applyFirstScheduleToAll() {
    const first = this.days()[0];
    this.days.update(list =>
      list.map((d, i) => i === 0 ? d : { ...d, open: first.open, close: first.close, closed: first.closed })
    );
  }

  // ── Guardar ────────────────────────────────

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.warn('Completa los campos requeridos');
      return;
    }

    this.isSaving.set(true);
    const f = this.form.value;

    const services: BranchServicePayload[] = this.services()
      .filter(s => s.active)
      .map(s => ({ name: s.name, price: s.price }));

    const schedule: BranchSchedulePayload[] = this.days().map(d => ({
      weekday: d.weekday,
      isClosed: d.closed,
      openTime: d.closed ? undefined : d.open,
      closeTime: d.closed ? undefined : d.close,
    }));

    const payload = {
      branchName: f.name!,
      branchEmail: f.email!,
      branchPhone: f.phone!,
      branchAddress: f.address!,
      branchCity: f.city!,
      branchZipCode: f.zipCode || undefined,
      managerUuid: f.managerId || null,
      services,
      schedule,
    };

    const editingUuid = this.editingUuid();

    const onSuccess = (name: string) => {
      this.isSaving.set(false);
      this.alert.success(
        this.isEditMode()
          ? `Sucursal "${name}" actualizada correctamente`
          : `Sucursal "${name}" creada correctamente`
      );
      this.router.navigate(['/laundries']);
    };

    const onError = (err: any) => {
      this.isSaving.set(false);
      this.alert.error(err?.error?.message || 'No se pudo guardar la sucursal.');
    };

    if (editingUuid) {
      this.branchApi.update(editingUuid, payload).subscribe({
        next: res => onSuccess(res.data.branch.name),
        error: onError,
      });
    } else {
      this.branchApi.create(payload).subscribe({
        next: res => onSuccess(res.data.branch.name),
        error: onError,
      });
    }
  }
}
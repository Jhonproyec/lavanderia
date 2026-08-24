import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastService } from '../../../shared/services/toast.service';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { EmployeeFormInterface } from '../../../core/interface/employeeInterface';
import { UserService } from '../../../core/services/user.service';
import { RoleApiService, RoleRowDto } from '../../../core/services/role.service';
import { BranchService } from '../../../core/services/branch.service';
import { BoardStationApiService, BoardStationRow } from '../../../core/services/board-station-api.service';
import { BranchDto } from '../../../core/interface/branchInterface';
import { GenderValue, SaveUserPayload, UserTypeValue } from '../../../core/interface/userInterface';




type FormErrors = Partial<Record<keyof EmployeeFormInterface, string>>;

// ── Datos mock ─────────────────────────────────────────────────────────────

const EMPTY_FORM: EmployeeFormInterface = {
  name: '', dni: '', birthDate: '', gender: '', phone: '', email: '', address: '',
  type: 'STAFF', roleUuid: null, branchUuids: [], boardStationUuids: [], active: true,
  hireDate: new Date().toISOString().split('T')[0], salary: null, shift: '',
  emergencyContact: '', emergencyPhone: '', emergencyRelation: '', password: '',
  vehicleType: '', vehiclePlate: '', licenseNumber: '', licenseExpiry: '',
  notes: '',
};


@Component({
  selector: 'app-users-form',
  imports: [CommonModule, FormsModule, RouterLink, ToggleSwitchModule, DatePickerModule, SelectModule],
  templateUrl: './users-form.html',
  styleUrl: './users-form.scss',
})
export class UsersForm implements OnInit {

  estimatedDateObj = signal<Date | null>(null);

  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private userApi = inject(UserService);
  private roleApi = inject(RoleApiService);
  private branchApi = inject(BranchService);
  private stationApi = inject(BoardStationApiService);

  isEditMode = signal(false);
  editingUuid = signal<string | null>(null);
  isSaving = signal(false);
  isLoadingRecord = signal(false);
  saveSuccess = signal(false);

  pageTitle = computed(() => this.isEditMode() ? 'Editar empleado' : 'Nuevo empleado');

  form = signal<EmployeeFormInterface>({ ...EMPTY_FORM });
  errors = signal<FormErrors>({});

  birthDateObj = signal<Date | null>(null);
  hireDateObj = signal<Date | null>(null);
  licenseExpiryObj = signal<Date | null>(null);

  // ── Datos de referencia (reales, desde el backend) ──
  availableRoles = signal<RoleRowDto[]>([]);
  availableBranches = signal<BranchDto[]>([]);
  availableStations = signal<BoardStationRow[]>([]);

  // Permisos del rol actualmente seleccionado (para saber si mostrar estaciones)
  showStationPicker = computed(() => {
    if (this.form().type !== 'STAFF') return false;
    const roleUuid = this.form().roleUuid;
    if (!roleUuid) return false;
    const role = this.availableRoles().find(r => r.uuid === roleUuid);
    return role?.hasBoardPermissions ?? false;
  });

  genderOptions = [
    { label: 'Masculino', value: 'MALE' },
    { label: 'Femenino', value: 'FEMALE' },
    { label: 'Prefiero no decir', value: 'OTHER' },
  ];

  relationOptions = [
    { label: 'Padre / Madre', value: 'padre_madre' },
    { label: 'Cónyuge / Pareja', value: 'conyuge' },
    { label: 'Hermano/a', value: 'hermano' },
    { label: 'Hijo/a', value: 'hijo' },
    { label: 'Amigo/a', value: 'amigo' },
    { label: 'Otro', value: 'otro' },
  ];

  vehicleOptions = [
    { label: 'Motocicleta', value: 'moto' },
    { label: 'Bicicleta', value: 'bicicleta' },
    { label: 'Automóvil', value: 'carro' },
    { label: 'Pick-up', value: 'pickup' },
  ];

  ngOnInit(): void {
    this.loadReferenceData();

    const uuid = this.route.snapshot.paramMap.get('id');
    if (uuid) {
      this.isEditMode.set(true);
      this.editingUuid.set(uuid);
      this.loadUser(uuid);
    }
  }

  // private loadReferenceData(): void {
  //   this.roleApi.list().subscribe({ next: res => this.availableRoles.set(res.data.roles) });
  //   this.branchApi.list().subscribe({ next: res => this.availableBranches.set(res.data.branches) });
  //   this.stationApi.list().subscribe({ next: res => this.availableStations.set(res.data.stations) });
  // }
  private loadReferenceData(): void {
    this.roleApi.list().subscribe({ next: res => this.availableRoles.set(res.data.roles) });

    this.branchApi.list().subscribe({
      next: res => {
        this.availableBranches.set(res.data.branches);

        // TODO: si el operario está asignado a varias sucursales con
        // configuraciones de tablero distintas, este selector solo
        // muestra las estaciones de la PRINCIPAL. Revisar cuando se
        // construya el módulo de Pedidos/Tablero.
        const mainBranch = res.data.branches.find(b => b.isMain) ?? res.data.branches[0];
        if (mainBranch) {
          this.stationApi.list(mainBranch.uuid).subscribe({
            next: stRes => this.availableStations.set(stRes.data.stations),
          });
        }
      },
    });
  }

  private loadUser(uuid: string): void {
    this.isLoadingRecord.set(true);
    this.userApi.detail(uuid).subscribe({
      next: res => {
        const u = res.data.user;
        this.form.set({
          name: u.name,
          dni: u.dni ?? '',
          birthDate: u.birthDate ?? '',
          gender: u.gender ?? '',
          phone: u.phone ?? '',
          email: u.email,
          address: u.address ?? '',
          type: u.type,
          roleUuid: u.role?.uuid ?? null,
          branchUuids: u.branches.map(b => b.uuid),
          boardStationUuids: u.boardStationUuids,
          active: u.isActive,
          hireDate: u.hireDate ?? '',
          salary: u.salary,
          shift: u.shift ?? '',
          emergencyContact: u.emergencyContact ?? '',
          emergencyPhone: u.emergencyPhone ?? '',
          emergencyRelation: u.emergencyRelation ?? '',
          password: '', // no se edita aquí
          vehicleType: u.vehicleType ?? '',
          vehiclePlate: u.vehiclePlate ?? '',
          licenseNumber: u.licenseNumber ?? '',
          licenseExpiry: u.licenseExpiry ?? '',
          notes: u.notes ?? '',
        });
        // hasBoardPermissions se resuelve automáticamente desde availableRoles()
        this.isLoadingRecord.set(false);
        this.birthDateObj.set(u.birthDate ? new Date(u.birthDate) : null);
        this.hireDateObj.set(u.hireDate ? new Date(u.hireDate) : null);
        this.licenseExpiryObj.set(u.licenseExpiry ? new Date(u.licenseExpiry) : null);
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.toast.warn('No se pudo cargar el empleado');
        this.router.navigate(['/users']);
      },
    });
  }

  // ── Helpers de campo ─────────────────────────────────────────────────────

  updateField<K extends keyof EmployeeFormInterface>(key: K, value: EmployeeFormInterface[K]) {
    this.form.update(f => ({ ...f, [key]: value }));
    this.errors.update(e => ({ ...e, [key]: undefined }));
  }

  onDateChange(field: 'birthDate' | 'hireDate' | 'licenseExpiry', date: Date | null) {
    this.updateField(field, date ? date.toISOString().split('T')[0] : '');
  }

  setType(type: UserTypeValue) {
    this.form.update(f => ({
      ...f,
      type,
      roleUuid: type === 'DRIVER' ? null : f.roleUuid,
      boardStationUuids: type === 'DRIVER' ? [] : f.boardStationUuids,
    }));
  }

  isBranchSelected(branchUuid: string): boolean {
    return this.form().branchUuids.includes(branchUuid);
  }

  toggleBranch(branchUuid: string, selected: boolean) {
    this.form.update(f => ({
      ...f,
      branchUuids: selected
        ? [...f.branchUuids, branchUuid]
        : f.branchUuids.filter(id => id !== branchUuid),
    }));
  }

  isStationSelected(stationUuid: string): boolean {
    return this.form().boardStationUuids.includes(stationUuid);
  }

  toggleStation(stationUuid: string, selected: boolean) {
    this.form.update(f => ({
      ...f,
      boardStationUuids: selected
        ? [...f.boardStationUuids, stationUuid]
        : f.boardStationUuids.filter(id => id !== stationUuid),
    }));
  }

  // ── Validación ────────────────────────────────────────────────────────────

  private validate(): boolean {
    const f = this.form();
    const errs: FormErrors = {};

    if (!f.name.trim()) errs.name = 'El nombre es requerido';
    if (!f.phone.trim()) errs.phone = 'El teléfono es requerido';

    if (!f.email.trim()) {
      errs.email = 'El correo es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
      errs.email = 'Ingresa un correo válido';
    }

    if (!this.isEditMode() && !f.password.trim()) {
      errs.password = 'La contraseña es requerida';
    } else if (!this.isEditMode() && f.password.length < 8) {
      errs.password = 'Mínimo 8 caracteres';
    }

    if (f.type === 'STAFF' && !f.roleUuid) {
      errs.roleUuid = 'Debes asignar un rol al empleado';
    }

    this.errors.set(errs);
    return Object.keys(errs).length === 0;
  }

  // ── Guardar ───────────────────────────────────────────────────────────────

  save() {
    if (!this.validate()) {
      this.toast.warn('Revisa los campos marcados en rojo');
      return;
    }

    this.isSaving.set(true);
    const f = this.form();

    const basePayload: SaveUserPayload = {
      name: f.name,
      phone: f.phone,
      dni: f.dni || undefined,
      birthDate: f.birthDate || undefined,
      gender: (f.gender || undefined) as GenderValue | undefined,
      address: f.address || undefined,
      branchUuids: f.branchUuids,
      isActive: f.active,
      hireDate: f.hireDate || undefined,
      salary: f.salary ?? undefined,
      shift: f.shift || undefined,
      emergencyContact: f.emergencyContact || undefined,
      emergencyPhone: f.emergencyPhone || undefined,
      emergencyRelation: f.emergencyRelation || undefined,
      vehicleType: f.type === 'DRIVER' ? (f.vehicleType || undefined) : undefined,
      vehiclePlate: f.type === 'DRIVER' ? (f.vehiclePlate || undefined) : undefined,
      licenseNumber: f.type === 'DRIVER' ? (f.licenseNumber || undefined) : undefined,
      licenseExpiry: f.type === 'DRIVER' ? (f.licenseExpiry || undefined) : undefined,
      notes: f.notes || undefined,
      roleUuid: f.roleUuid ?? undefined,
      boardStationUuids: this.showStationPicker() ? f.boardStationUuids : [],
    };

    const editingUuid = this.editingUuid();
    const request$ = editingUuid
      ? this.userApi.update(editingUuid, basePayload)
      : this.userApi.create({ ...basePayload, email: f.email, password: f.password, type: f.type });

    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.saveSuccess.set(true);

        const msg = this.isEditMode()
          ? `Empleado "${f.name}" actualizado correctamente`
          : `Empleado "${f.name}" creado correctamente`;
        this.toast.success(msg);

        setTimeout(() => {
          this.saveSuccess.set(false);
          this.router.navigate(['/users']);
        }, 1000);
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.warn(err?.error?.message || 'No se pudo guardar el empleado');
      },
    });
  }

  onBirthDateChange(date: Date | null) {
    this.birthDateObj.set(date);

    this.updateField(
      'birthDate',
      date ? date.toISOString().split('T')[0] : ''
    );
  }

  onHireDateChange(date: Date | null) {
    this.hireDateObj.set(date);

    this.updateField(
      'hireDate',
      date ? date.toISOString().split('T')[0] : ''
    );
  }

  onLicenceExpireChange(date: Date | null) {
    this.licenseExpiryObj.set(date);

    this.updateField(
      'licenseExpiry',
      date ? date.toISOString().split('T')[0] : ''
    )
  }

  cancel() {
    this.router.navigate(['/users']);
  }
}

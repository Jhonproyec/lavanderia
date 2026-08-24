import { Component, inject, OnInit, signal } from '@angular/core';
import { ToastService } from '../../../shared/services/toast.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ModuleWithPermissionsDto, RoleApiService, RoleRowDto, SaveRolePayload } from '../../../core/services/role.service';


// ── Tipos ─────────────────────────────────────────────────────────────────

export interface PermissionMap {
  [module: string]: { [action: string]: boolean };
}

export interface Role {
  id: number;
  name: string;
  description: string;
  permissions: PermissionMap;
  isSystem: boolean;
  color: string;
  icon: string;
}

interface PermissionItem {
  key: string;
  label: string;
  icon: string;
}

interface PermissionGroup {
  key: string;
  label: string;
  icon: string;
  color: string;
  permissions: PermissionItem[];
}



@Component({
  selector: 'app-roles',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './roles.html',
  styleUrl: './roles.scss',
})
export class Roles implements OnInit{

  private roleApi = inject(RoleApiService);
  private toast = inject(ToastService);
 
  roles = signal<RoleRowDto[]>([]);
  isLoading = signal(true);
 
  // Catálogo de módulos/permisos, cargado UNA vez desde el backend —
  // ya no está hardcodeado en el frontend.
  permissionGroups = signal<ModuleWithPermissionsDto[]>([]);
 
  showModal = signal(false);
  editingRoleUuid = signal<string | null>(null);
  isSaving = signal(false);
  isLoadingDetail = signal(false);
 
  form: { name: string; description: string; permissionCodes: Set<string> } = {
    name: '', description: '', permissionCodes: new Set(),
  };
 
  errors: { name?: string } = {};
 
  ngOnInit(): void {
    this.loadCatalog();
    this.loadRoles();
  }
 
  private loadCatalog(): void {
    this.roleApi.getCatalog().subscribe({
      next: res => this.permissionGroups.set(res.data.modules),
      error: () => this.toast.warn('No se pudo cargar el catálogo de permisos'),
    });
  }
 
  private loadRoles(): void {
    this.isLoading.set(true);
    this.roleApi.list().subscribe({
      next: res => {
        this.roles.set(res.data.roles);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.toast.warn('No se pudieron cargar los roles');
      },
    });
  }
 
  // ── Modal ───────────────────────────────────────────────────────────────
 
  openCreateModal(): void {
    this.editingRoleUuid.set(null);
    this.form = { name: '', description: '', permissionCodes: new Set() };
    this.errors = {};
    this.showModal.set(true);
  }
 
  openEditModal(role: RoleRowDto): void {
    if (role.isSystem) return; // los de sistema no se editan
    this.editingRoleUuid.set(role.uuid);
    this.errors = {};
    this.isLoadingDetail.set(true);
    this.showModal.set(true);
 
    this.roleApi.detail(role.uuid).subscribe({
      next: res => {
        const detail = res.data.role;
        this.form = {
          name: detail.name,
          description: detail.description ?? '',
          permissionCodes: detail.hasAllPermissions
            ? new Set(this.allCatalogCodes())
            : new Set(detail.permissionCodes),
        };
        this.isLoadingDetail.set(false);
      },
      error: () => {
        this.isLoadingDetail.set(false);
        this.toast.warn('No se pudo cargar el detalle del rol');
        this.closeModal();
      },
    });
  }
 
  closeModal(): void {
    this.showModal.set(false);
  }
 
  onBackdropClick(e: MouseEvent): void {
    if ((e.target as HTMLElement).classList.contains('modal-backdrop')) this.closeModal();
  }
 
  // ── Permisos ────────────────────────────────────────────────────────────
 
  private allCatalogCodes(): string[] {
    return this.permissionGroups().flatMap(g => g.permissions.map(p => p.code));
  }
 
  isChecked(code: string): boolean {
    return this.form.permissionCodes.has(code);
  }
 
  setPermission(code: string, value: boolean): void {
    if (value) this.form.permissionCodes.add(code);
    else this.form.permissionCodes.delete(code);
  }
 
  toggleGroup(moduleName: string, value: boolean): void {
    const group = this.permissionGroups().find(g => g.name === moduleName);
    if (!group) return;
    for (const p of group.permissions) {
      this.setPermission(p.code, value);
    }
  }
 
  selectAll(): void {
    this.form.permissionCodes = new Set(this.allCatalogCodes());
  }
 
  clearAll(): void {
    this.form.permissionCodes = new Set();
  }
 
  countFormPermissions(): number {
    return this.form.permissionCodes.size;
  }
 
  // ── Guardar ─────────────────────────────────────────────────────────────
 
  saveRole(): void {
    this.errors = {};
    if (!this.form.name.trim()) {
      this.errors.name = 'El nombre del rol es requerido';
      return;
    }
 
    this.isSaving.set(true);
 
    const payload: SaveRolePayload = {
      name: this.form.name,
      description: this.form.description,
      permissionCodes: Array.from(this.form.permissionCodes),
    };
 
    const editingUuid = this.editingRoleUuid();
    const request$ = editingUuid
      ? this.roleApi.update(editingUuid, payload)
      : this.roleApi.create(payload);
 
    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.success(
          editingUuid
            ? `Rol "${this.form.name}" actualizado correctamente`
            : `Rol "${this.form.name}" creado correctamente`
        );
        this.closeModal();
        this.loadRoles();
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.warn(err?.error?.message || 'No se pudo guardar el rol');
      },
    });
  }
 
  // ── Eliminar ─────────────────────────────────────────────────────────────
 
  confirmDelete(role: RoleRowDto): void {
    if (role.isSystem) return;
 
    this.toast.confirm({
      message: `¿Estás seguro de eliminar el rol "<strong>${role.name}</strong>"? Esta acción no se puede deshacer.`,
      header: 'Eliminar rol',
      severity: 'danger',
      acceptLabel: 'Sí, eliminar',
      onAccept: () => {
        this.roleApi.delete(role.uuid).subscribe({
          next: () => {
            this.toast.success(`Rol "${role.name}" eliminado`);
            this.loadRoles();
          },
          error: err => this.toast.warn(err?.error?.message || 'No se pudo eliminar el rol'),
        });
      },
    });
  }
 
  // ── Helpers ───────────────────────────────────────────────────────────────
 
  countPermissions(role: RoleRowDto): number {
    return role.permissionCount;
  }
}

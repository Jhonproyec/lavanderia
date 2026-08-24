import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../shared/services/toast.service';
import { UserService } from '../../../core/services/user.service';
import { UserRow } from '../../../core/interface/userInterface';

@Component({
  selector: 'app-users-list',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './users-list.html',
  styleUrl: './users-list.scss',
})
export class UsersList implements OnInit {
  private router = inject(Router);
  private toast = inject(ToastService);
  private userApi = inject(UserService);

  isLoading = signal(true);
  searchTerm = signal('');
  typeFilter = signal<'STAFF' | 'DRIVER' | null>(null);
  statusFilter = signal<'active' | 'inactive' | null>(null);

  users = signal<UserRow[]>([]);

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.isLoading.set(true);
    this.userApi.list().subscribe({
      next: res => {
        this.users.set(res.data.users);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.toast.warn('No se pudieron cargar los usuarios');
      },
    })
  }

  filteredUsers = computed(() => {
    let list = this.users();
    const term = this.searchTerm().toLowerCase();
    if (term.length >= 2) {
      list = list.filter(u => {
        u.name.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term) ||
          (u.phone ?? '').includes(term)
      });
    }
    if (this.typeFilter()) {
      list = list.filter(u => u.type === this.typeFilter());
    }

    if (this.statusFilter()) {
      list = list.filter(u => this.statusFilter() === 'active' ? u.isActive : !u.isActive);
    }
    return list;
  });

  countByType(type: 'STAFF' | 'DRIVER'): number {
    return this.users().filter(u => u.type === type).length;
  }

  goToCreate(): void {
    this.router.navigate(['/users/new']);
  }

  goToEdit(uuid: string): void {
    this.router.navigate(['/users', uuid, 'edit']);
  }

  confirmDelete(user: UserRow): void {
    this.toast.confirm({
      message: `¿Estás seguro de desactivar a <strong>${user.name}</strong>? Podrás reactivarlo después.`,
      header: 'Desactivar usuario',
      severity: 'danger',
      acceptLabel: 'Sí, desactivar',
      onAccept: () => {
        this.userApi.deactivate(user.uuid).subscribe({
          next: () => {
            this.toast.success(`Usuario "${user.name}" desactivado`);
            this.load();
          },
          error: err => this.toast.warn(err?.error?.message || 'No se pudo desactivar el usuario'),
        });
      },
    });
  }

  branchNames(user: UserRow): string[] {
    return user.branches.map(b => b.name);
  }
}

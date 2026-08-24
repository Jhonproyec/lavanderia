import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth/auth.service';
import { BranchContextService } from '../../core/services/branch-context/branch-context.service';
import { BranchService } from '../../core/services/branch.service';
import { AlertService } from '../../core/services/alert.service';
import { BranchDto } from '../../core/interface/branchInterface';
import { BranchForm, BranchFormValue } from './branch-form/branch-form';
import { DialogModule } from 'primeng/dialog';

@Component({
  selector: 'app-branch-select',
  standalone: true,
  imports: [CommonModule, DialogModule, BranchForm],
  templateUrl: './branch-select.html',
  styleUrl: './branch-select.scss',
})
export class BranchSelect implements OnInit {

  private auth = inject(AuthService);
  private branchContext = inject(BranchContextService);
  private branchApi = inject(BranchService);
  private alert = inject(AlertService);
  private router = inject(Router);
 
  branches = signal<BranchDto[]>([]);
  isLoading = signal(true);
  showCreateDialog = signal(false);
  isCreating = signal(false);
 
  userName = computed(() => this.auth.currentUser()?.name ?? '');
 
  ngOnInit(): void {
    this.loadBranches();
  }
 
  private loadBranches(): void {
    this.isLoading.set(true);
    this.branchApi.list().subscribe({
      next: response => {
        const list = response.data.branches;
        this.branches.set(list);
        this.isLoading.set(false);
 
        // Si solo hay una sucursal, saltar esta pantalla directo
        if (list.length === 1) {
          this.selectBranch(list[0]);
        }
      },
      error: () => {
        this.isLoading.set(false);
        this.alert.error('No se pudieron cargar tus sucursales.');
      },
    });
  }
 
  selectBranch(branch: BranchDto): void {
    this.branchContext.setActiveBranch({ uuid: branch.uuid, name: branch.name });
    this.router.navigate(['/dashboard']);
  }
 
  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }
 
  openCreateDialog(): void {
    this.showCreateDialog.set(true);
  }
 
  closeCreateDialog(): void {
    this.showCreateDialog.set(false);
  }
 
  onCreateBranch(value: BranchFormValue): void {
    this.isCreating.set(true);
    this.branchApi.create(value).subscribe({
      next: response => {
        this.isCreating.set(false);
        this.showCreateDialog.set(false);
        const { branch } = response.data;
        this.branches.update(list => [...list, branch]);
 
        const parts: string[] = [];
        if (branch.servicesCopied > 0) parts.push(`${branch.servicesCopied} servicios`);
        if (branch.scheduleCopied) parts.push('horario');
        const copiedNote = parts.length > 0 ? ` Se copiaron ${parts.join(' y ')} de la sucursal principal.` : '';
 
        this.alert.success(`"${branch.name}" fue creada correctamente.${copiedNote}`, {
          summary: 'Sucursal creada',
        });
      },
      error: err => {
        this.isCreating.set(false);
        this.alert.error(err?.error?.message || 'No se pudo crear la sucursal.');
      },
    });
  }
 
  logout(): void {
    this.auth.logout();
  }
}
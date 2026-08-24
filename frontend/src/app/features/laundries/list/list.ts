import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BranchService } from '../../../core/services/branch.service';
import { AlertService } from '../../../core/services/alert.service';
import { BranchDto } from '../../../core/interface/branchInterface';

@Component({
  selector: 'app-list',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './list.html',
  styleUrl: './list.scss',
})
export class List implements OnInit{

  private branchApi = inject(BranchService);
  private alert = inject(AlertService);

  isLoading = signal(true);
  searchTerm = signal('');
  currentPage = signal(1);
  pageSize = 8;

  branches = signal<BranchDto[]>([]);

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.isLoading.set(true);
    this.branchApi.list().subscribe({
      next: res => {
        this.branches.set(res.data.branches);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.alert.error('No se pudieron cargar las sucursales.');
      },
    });
  }

  filtered = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    if (!term) return this.branches();
    return this.branches().filter(b =>
      b.name.toLowerCase().includes(term) ||
      (b.city ?? '').toLowerCase().includes(term) ||
      (b.manager?.name ?? '').toLowerCase().includes(term) ||
      (b.phone ?? '').includes(term)
    );
  });

  paginated = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / this.pageSize))
  );

  pages = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1)
  );

  onSearch(term: string) {
    this.searchTerm.set(term);
    this.currentPage.set(1);
  }

  toggleActive(branch: BranchDto) {
    if (branch.isMain && branch.isActive) {
      this.alert.warn('No puedes desactivar la sucursal principal.');
      return;
    }

    const newState = !branch.isActive;
    this.branchApi.setActive(branch.uuid, newState).subscribe({
      next: () => {
        this.branches.update(list =>
          list.map(b => b.uuid === branch.uuid ? { ...b, isActive: newState } : b)
        );
        this.alert.success(newState ? `"${branch.name}" activada` : `"${branch.name}" desactivada`);
      },
      error: err => this.alert.error(err?.error?.message || 'No se pudo cambiar el estado.'),
    });
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  get activeCount(): number {
    return this.branches().filter(b => b.isActive).length;
  }

  get inactiveCount(): number {
    return this.branches().filter(b => !b.isActive).length;
  }
}

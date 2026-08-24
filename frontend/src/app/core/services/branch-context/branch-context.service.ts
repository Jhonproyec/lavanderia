import { computed, Injectable, signal } from '@angular/core';

export interface ActiveBranch {
  uuid: string;
  name: string;
}

const STORAGE_KEY = 'lm_active_branch';

@Injectable({
  providedIn: 'root',
})
export class BranchContextService {

  private _activeBranch = signal<ActiveBranch | null>(this.loadFromStorage());
  readonly activeBranch = this._activeBranch.asReadonly();

  /** Alias de conveniencia — útil en guards que solo necesitan saber si HAY sucursal activa. */
  readonly activeBranchId = computed(() => this._activeBranch()?.uuid ?? null);

  setActiveBranch(branch: ActiveBranch): void {
    this._activeBranch.set(branch);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(branch));
  }

  clearActiveBranch(): void {
    this._activeBranch.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  private loadFromStorage(): ActiveBranch | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';
import { BranchContextService } from '../services/branch-context/branch-context.service';

export const redirectIfAuthenticatedGuardGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const branchContext = inject(BranchContextService);
  const router = inject(Router);

  if(auth.isLoggedIn()){
    const hasActiveBranch = !!branchContext.activeBranchId();
    router.navigate([hasActiveBranch ? '/dashboard': 'select-branch']);
    return false;
  }

  return true;
};

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

/**
 * Guard factory: solo deja pasar si el rol del usuario está en la
 * lista permitida. Requiere que authGuard ya haya corrido antes
 * (asume que hay sesión activa).
 *
 * Uso: canActivate: [authGuard, roleGuard(['SUPER_ADMIN'])]
 */
export function roleGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
 
    const role = auth.currentUser()?.role;
    if (!role || !allowedRoles.includes(role)) {
      router.navigate(['/dashboard']);
      return false;
    }
 
    return true;
  };
}

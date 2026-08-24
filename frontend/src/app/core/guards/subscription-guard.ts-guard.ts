import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

/**
 * Bloquea el acceso a la app si la suscripción está SUSPENDED/CANCELLED.
 * Usa el subscriptionStatus liviano que ya viene en el login/refresh
 * (sin llamada extra)
 */

const BLOCKED_STATUSES = ['SUSPENDED', 'CANCELLED'];

export const subscriptionGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const user = auth.currentUser();
  const status = user?.subscriptionStatus;

  if(status && BLOCKED_STATUSES.includes(status)){
    router.navigate(['/subscription-expired']);
    return false;
  }
  console.log("GUARD ACTIVADO");
  return true;
};

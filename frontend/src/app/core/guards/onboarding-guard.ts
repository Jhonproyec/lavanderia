import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';


/**
 * Bloquea el acceso a la app (dashboard, tablero, etc.) si el usuario
 * no completó el onboarding obligatorio — lo manda a /onboarding.
 * Aplícalo en las rutas hijas del main-layout.
 */
export const onboardingGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const user = auth.currentUser();
  if (user && !user.onboardingCompleted) {
    router.navigate(['/onboarding']);
    return false;
  }

  return true;
};


/**
 * Inverso: si el usuario YA completó el onboarding, no debe poder
 * volver a entrar a /onboarding (ej. escribiendo la URL a mano).
 * Aplícalo en la ruta de onboarding misma.
 */
export const onboardingAlreadyDoneGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const user = auth.currentUser();
  if (user && user.onboardingCompleted) {
    router.navigate(['/select-branch']);
    return false;
  }

  return true;
};

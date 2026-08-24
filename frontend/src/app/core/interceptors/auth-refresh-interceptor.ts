import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import { ToastService } from '../../shared/services/toast.service';

// Evita que múltiples requests fallidas al mismo tiempo disparen
// varios /refresh en paralelo — todas esperan al mismo refresh en curso.
let refreshInFlight: Observable<unknown> | null = null;
export const authRefreshInterceptor: HttpInterceptorFn = (req, next) => {
  /**
   * Si una request falla con 401 (access token vencido), intenta
   * refrescar la sesión UNA vez llamando a /auth/refresh (que manda su
   * propia cookie httpOnly automáticamente) y reintenta la request
   * original. Si el refresh también falla, redirige a /login.
   */

  const http = inject(HttpClient);
  const router = inject(Router);
  const alertService = inject(ToastService);

  const isAuthRoute = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || isAuthRoute) {
        return throwError(() => error);
      }

      if (!refreshInFlight) {
        refreshInFlight = http.post(`${environment.apiUrl}/auth/refresh`, {}, { withCredentials: true })
          .pipe(
            catchError(refreshError => {
              refreshInFlight = null;
              router.navigate(['/login']);
              alertService.error('La sesión venció, inicie sesión nuevamente');
              return throwError(() => refreshError);
            })
          )
      }

      return refreshInFlight.pipe(
        switchMap(() => {
          refreshInFlight = null;
          // Reintenta la request original; el navegador ya trae la
          // cookie accessToken renovada automáticamente.
          return next(req);
        })
      )
    })
  );

};

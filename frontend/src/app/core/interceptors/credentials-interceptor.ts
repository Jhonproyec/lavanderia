import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment.development';

/**
 * Agrega `withCredentials: true` a toda request que vaya hacia nuestro
 * backend (environment.apiUrl) — indispensable para que el navegador
 * envíe/reciba las cookies httpOnly (accessToken/refreshToken).
 * No se aplica a requests hacia otros dominios (ej. CDNs externos).
 */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  if(req.url.startsWith(environment.apiUrl)){
    req = req.clone({withCredentials: true});
  }

  return next(req);
};

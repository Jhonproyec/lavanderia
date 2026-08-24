import { computed, Injectable, signal } from '@angular/core';
import { LoginRequest, LoginResponse, UserInterface, UserRole } from '../../models/auth.model';
import { environment } from '../../../../environments/environment.development';
import { Router } from '@angular/router';
import { RegisterCompanyPayload, RegisterCompanyResponse } from '../../interface/registerCompanyInterface';
import { map, Observable, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  readonly baseUrl = environment.apiUrl + '/auth';
  private _currentUser = signal<UserInterface | null>(this.loadUserFromStorage());
  private _token = signal<string | null>(localStorage.getItem(environment.tokenKey));

  readonly currentUser = this._currentUser.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => !!this._currentUser());
  readonly userRole = computed(() => this._currentUser()?.role ?? null);
  // readonly userLaundryId = computed(() => this._currentUser()?.laundryId ?? null);
  readonly userBranchId = computed(() => this._currentUser()?.branchId ?? null);

  readonly isSuperAdmin = computed(() => this.userRole() === UserRole.SUPER_ADMIN);
  readonly isOwner = computed(() => this.userRole() === UserRole.OWNER);
  readonly canManageUsers = computed(() =>
    [UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.MANAGER].includes(this.userRole()!)
  );

  constructor(
    private router: Router,
    private http: HttpClient
  ) { }

  login(request: LoginRequest): Observable<UserInterface> {
    return this.http
      .post<{ success: boolean; message: string; data: { user: UserInterface } }>(
        `${this.baseUrl}/login`,
        { email: request.email, password: request.password },
        { withCredentials: true }
      )
      .pipe(
        map(response => response.data.user),
        tap(user => this.saveSession(user))
      );
  }

  private delay(ms: number): Promise<void> {
    return new Promise(res => setTimeout(res, ms));
  }

  logout(): void {
    this._currentUser.set(null);
    this._token.set(null);
    localStorage.removeItem(environment.tokenKey);
    localStorage.removeItem(environment.refreshTokenKey);
    localStorage.removeItem('lm_user');
    sessionStorage.removeItem(environment.tokenKey);
    this.router.navigate(['/auth/login']);
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.userRole();
    return role ? roles.includes(role) : false;
  }


  private saveSession(user: UserInterface): void {
    localStorage.setItem('lm_user', JSON.stringify(user));
    this._currentUser.set(user);
  }

  private loadUserFromStorage(): UserInterface | null {
    try {
      const raw = localStorage.getItem('lm_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }


  register(payload: RegisterCompanyPayload): Observable<RegisterCompanyResponse> {
    return this.http.post<RegisterCompanyResponse>(`${this.baseUrl}/register`, payload);
  }

  markOnboardingCompleted(): void {
    const user = this._currentUser();
    if (!user) return;
    const updated = { ...user, onboardingCompleted: true };
    this._currentUser.set(updated);
    localStorage.setItem('lm_user', JSON.stringify(updated));
  }

  can(permissionCode: string | string[]): boolean {
    const permissions = this._currentUser()?.permissions ?? [];
    if (Array.isArray(permissionCode)) {
      return permissionCode.some(code => permissions.includes(code));
    }
    return permissions.includes(permissionCode);
  }

}

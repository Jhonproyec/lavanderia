import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';


export interface PermissionDto {
  code: string;
  name: string;
}

export interface ModuleWithPermissionsDto {
  name: string;
  label: string;
  icon: string;
  color: string;
  permissions: PermissionDto[];
}

export interface RoleRowDto {
  uuid: string;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  isSystem: boolean;
  hasAllPermissions: boolean;
  permissionCount: number; // -1 = "todos"
  userCount: number;
  hasBoardPermissions: boolean;
}
 

export interface RoleDetailDto extends RoleRowDto {
  permissionCodes: string[];
}
 
export interface SaveRolePayload {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  permissionCodes: string[];
}

@Injectable({
  providedIn: 'root',
})
export class RoleApiService {
 private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/roles`;
 
  getCatalog(): Observable<{ success: boolean; data: { modules: ModuleWithPermissionsDto[] } }> {
    return this.http.get<{ success: boolean; data: { modules: ModuleWithPermissionsDto[] } }>(`${this.baseUrl}/catalog`);
  }
 
  list(): Observable<{ success: boolean; data: { roles: RoleRowDto[] } }> {
    return this.http.get<{ success: boolean; data: { roles: RoleRowDto[] } }>(this.baseUrl);
  }
 
  detail(roleUuid: string): Observable<{ success: boolean; data: { role: RoleDetailDto } }> {
    return this.http.get<{ success: boolean; data: { role: RoleDetailDto } }>(`${this.baseUrl}/${roleUuid}`);
  }
 
  create(payload: SaveRolePayload): Observable<{ success: boolean; data: { role: RoleDetailDto } }> {
    return this.http.post<{ success: boolean; data: { role: RoleDetailDto } }>(this.baseUrl, payload);
  }
 
  update(roleUuid: string, payload: SaveRolePayload): Observable<{ success: boolean; data: { role: RoleDetailDto } }> {
    return this.http.patch<{ success: boolean; data: { role: RoleDetailDto } }>(`${this.baseUrl}/${roleUuid}`, payload);
  }
 
  delete(roleUuid: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${roleUuid}`);
  }
}
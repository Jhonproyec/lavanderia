import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { Observable } from 'rxjs';
import { SaveUserPayload, UserDetail, UserRow } from '../interface/userInterface';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/users`;

  list(): Observable<{ success: boolean; data: { users: UserRow[] } }> {
    return this.http.get<{ success: boolean; data: { users: UserRow[] } }>(this.baseUrl);
  }

  detail(userUuid: string): Observable<{ success: boolean; data: { user: UserDetail } }> {
    return this.http.get<{ success: boolean; data: { user: UserDetail } }>(`${this.baseUrl}/${userUuid}`);
  }

  create(payload: SaveUserPayload): Observable<{ success: boolean; data: { user: UserRow } }> {
    return this.http.post<{ success: boolean; data: { user: UserRow } }>(this.baseUrl, payload);
  }

  update(userUuid: string, payload: SaveUserPayload): Observable<{ success: boolean; data: { user: UserRow } }> {
    return this.http.patch<{ success: boolean; data: { user: UserRow } }>(`${this.baseUrl}/${userUuid}`, payload);
  }

  deactivate(userUuid: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${userUuid}`);
  }
}

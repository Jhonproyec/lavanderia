import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';

export interface BoardStationRow {
  uuid: string;
  key: string;
  label: string;
  icon: string | null;
  color: string | null;
  position: number;
}

@Injectable({ providedIn: 'root' })
export class BoardStationApiService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/board-stations`;

  list(branchUuid: string): Observable<{ success: boolean; data: { stations: BoardStationRow[] } }> {
    return this.http.get<{ success: boolean; data: { stations: BoardStationRow[] } }>(this.baseUrl, {
      params: { branchUuid },
    });
  }
}
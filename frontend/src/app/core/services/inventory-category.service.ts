import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';

export interface InventoryCategoryDto {
  uuid: string;
  name: string;
  color: string;
  productCount: number;
}

export interface SaveInventoryCategoryPayload {
  name: string;
  color?: string;
}

@Injectable({ providedIn: 'root' })
export class InventoryCategoryApiService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/inventory-categories`;

  list(): Observable<{ success: boolean; data: { categories: InventoryCategoryDto[] } }> {
    return this.http.get<{ success: boolean; data: { categories: InventoryCategoryDto[] } }>(this.baseUrl);
  }

  create(payload: SaveInventoryCategoryPayload): Observable<{ success: boolean; data: { category: InventoryCategoryDto } }> {
    return this.http.post<{ success: boolean; data: { category: InventoryCategoryDto } }>(this.baseUrl, payload);
  }

  update(uuid: string, payload: SaveInventoryCategoryPayload): Observable<{ success: boolean; data: { category: InventoryCategoryDto } }> {
    return this.http.patch<{ success: boolean; data: { category: InventoryCategoryDto } }>(`${this.baseUrl}/${uuid}`, payload);
  }

  delete(uuid: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${uuid}`);
  }
}
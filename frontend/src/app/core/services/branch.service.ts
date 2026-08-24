import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import { BranchDetailDto, BranchDto, BranchSchedulePayload, BranchServicePayload, BranchStationPayload, CreateBranchPayload, CreateBranchResponseData } from '../interface/branchInterface';


export interface UpdateBranchPayload {
  branchName?: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
  managerUuid?: string | null;
  services?: BranchServicePayload[];
  schedule?: BranchSchedulePayload[];
  stations?: BranchStationPayload[];
}

@Injectable({
  providedIn: 'root',
})
export class BranchService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/branches`;

  list(): Observable<{ success: boolean; data: { branches: BranchDto[] } }> {
    return this.http.get<{ success: boolean; data: { branches: BranchDto[] } }>(this.baseUrl);
  }

  detail(branchUuid: string): Observable<{ success: boolean; data: { branch: BranchDetailDto } }> {
    return this.http.get<{ success: boolean; data: { branch: BranchDetailDto } }>(`${this.baseUrl}/${branchUuid}`);
  }

  create(payload: CreateBranchPayload): Observable<{ success: boolean; data: CreateBranchResponseData }> {
    return this.http.post<{ success: boolean; data: CreateBranchResponseData }>(this.baseUrl, payload);
  }

  update(branchUuid: string, payload: UpdateBranchPayload): Observable<{ success: boolean; data: { branch: BranchDetailDto } }> {
    return this.http.patch<{ success: boolean; data: { branch: BranchDetailDto } }>(`${this.baseUrl}/${branchUuid}`, payload);
  }

  setActive(branchUuid: string, isActive: boolean): Observable<{ success: boolean; message: string }> {
    return this.http.patch<{ success: boolean; message: string }>(`${this.baseUrl}/${branchUuid}/active`, { isActive });
  }
}
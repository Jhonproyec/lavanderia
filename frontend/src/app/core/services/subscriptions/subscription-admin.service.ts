import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment.development';
import { Observable } from 'rxjs';

export interface CompanySubscriptionRow {
  companyUuid: string;
  companyName: string;
  planName: string;
  status: string;
  currentPeriodEnd: string | null;
  isLifetime: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class SubscriptionAdminService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/admin/subscriptions`;


  list(): Observable<{ success: boolean; data: { companies: CompanySubscriptionRow[] } }> {
    return this.http.get<{ success: boolean; data: { companies: CompanySubscriptionRow[] } }>(
      `${this.baseUrl}/companies`
    );
  }

  markPaid(companyUuid: string, months: number): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.baseUrl}/companies/${companyUuid}/mark-paid`,
      { months }
    );
  }

  suspend(companyUuid: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.baseUrl}/companies/${companyUuid}/suspend`,
      {}
    );
  }

  reactivate(companyUuid: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.baseUrl}/companies/${companyUuid}/reactivate`,
      {}
    );
  }

  setLifetime(companyUuid: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.baseUrl}/companies/${companyUuid}/set-lifetime`,
      {}
    );
  }

}

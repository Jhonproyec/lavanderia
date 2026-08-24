import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment.development';
import { Observable } from 'rxjs';

export interface SubscriptionStatusDto {
  status: string;
  planName: string;
  currentPeriodEnv: string | null;
  daysRemaining: number | null;
  overdueDays: number | null;
  isLifetime: boolean;
  features: string[];
}

@Injectable({
  providedIn: 'root',
})
export class SubscriptionApiService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/subscription`;

  getMyStatus():Observable<{success: boolean; data: SubscriptionStatusDto}>{
    return this.http.get<{success: boolean; data: SubscriptionStatusDto}>(`${this.baseUrl}/me`);
  }
}

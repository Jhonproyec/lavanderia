import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { Observable } from 'rxjs';

export interface OnboardingServicePayload {
  name: string;
  price: number;
}

export interface OnboardingScheduleDayPayload {
  weekday: number; // 0=domingo ... 6=sábado
  isClosed: boolean;
  openTime?: string | null;
  closeTime?: string | null;
}

export interface CompleteOnboardingPayload {
  services: OnboardingServicePayload[];
  schedule: OnboardingScheduleDayPayload[];
}

@Injectable({
  providedIn: 'root',
})
export class OnboardingService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/onboarding`;

  complete(payload: CompleteOnboardingPayload): Observable<{ success: boolean; data: { onboardingCompletedAt: string } }> {
    return this.http.post<{ success: boolean; data: { onboardingCompletedAt: string } }>(
      `${this.baseUrl}/complete`,
      payload
    );
  }

}

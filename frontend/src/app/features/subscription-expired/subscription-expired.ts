import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth/auth.service';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-subscription-expired',
  imports: [CommonModule, ButtonModule],
  templateUrl: './subscription-expired.html',
  styleUrl: './subscription-expired.scss',
})
export class SubscriptionExpired {
  private auth = inject(AuthService);

  companyName = this.auth.currentUser()?.name ?? '';

  logout(): void {
    this.auth.logout();
  }
}

import { Component, inject, signal } from '@angular/core';
import { CompanySubscriptionRow, SubscriptionAdminService } from '../../core/services/subscriptions/subscription-admin.service';
import { AlertService } from '../../core/services/alert.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-subscription-admin',
  imports: [CommonModule, FormsModule, DialogModule, ButtonModule, InputNumberModule,
    ConfirmDialogModule,
  ],
  templateUrl: './subscription-admin.html',
  styleUrl: './subscription-admin.scss',
})
export class SubscriptionAdmin {
 private api = inject(SubscriptionAdminService);
  private alert = inject(AlertService);
  private confirmationService = inject(ConfirmationService);
 
  companies = signal<CompanySubscriptionRow[]>([]);
  isLoading = signal(true);
 
  showMarkPaidDialog = signal(false);
  selectedCompany = signal<CompanySubscriptionRow | null>(null);
  monthsToAdd = 1;
  isProcessing = signal(false);
 
  ngOnInit(): void {
    this.load();
  }
 
  load(): void {
    this.isLoading.set(true);
    this.api.list().subscribe({
      next: res => {
        this.companies.set(res.data.companies);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.alert.error('No se pudieron cargar las empresas.');
      },
    });
  }
 
  statusLabel(status: string): string {
    const map: Record<string, string> = {
      TRIALING: 'Prueba',
      ACTIVE: 'Activa',
      OVERDUE: 'Vencida',
      SUSPENDED: 'Suspendida',
      CANCELLED: 'Cancelada',
      SIN_SUSCRIPCION: 'Sin suscripción',
    };
    return map[status] ?? status;
  }
 
  statusClass(status: string): string {
    const map: Record<string, string> = {
      TRIALING: 'status-info',
      ACTIVE: 'status-success',
      OVERDUE: 'status-warning',
      SUSPENDED: 'status-danger',
      CANCELLED: 'status-danger',
    };
    return map[status] ?? 'status-neutral';
  }
 
  openMarkPaidDialog(company: CompanySubscriptionRow): void {
    this.selectedCompany.set(company);
    this.monthsToAdd = 1;
    this.showMarkPaidDialog.set(true);
  }
 
  confirmMarkPaid(): void {
    const company = this.selectedCompany();
    if (!company || this.monthsToAdd < 1) return;
 
    this.isProcessing.set(true);
    this.api.markPaid(company.companyUuid, this.monthsToAdd).subscribe({
      next: () => {
        this.isProcessing.set(false);
        this.showMarkPaidDialog.set(false);
        this.alert.success(`Pago registrado para "${company.companyName}"`);
        this.load();
      },
      error: err => {
        this.isProcessing.set(false);
        this.alert.error(err?.error?.message || 'No se pudo registrar el pago.');
      },
    });
  }
 
  suspend(company: CompanySubscriptionRow): void {
    this.confirmationService.confirm({
      header: 'Suspender suscripción',
      message: `¿Seguro que quieres suspender a "${company.companyName}"? Perderá acceso a la aplicación de inmediato.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, suspender',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => {
        this.api.suspend(company.companyUuid).subscribe({
          next: () => {
            this.alert.success(`"${company.companyName}" fue suspendida`);
            this.load();
          },
          error: err => this.alert.error(err?.error?.message || 'No se pudo suspender.'),
        });
      },
    });
  }
 
  reactivate(company: CompanySubscriptionRow): void {
    this.api.reactivate(company.companyUuid).subscribe({
      next: () => {
        this.alert.success(`"${company.companyName}" fue reactivada`);
        this.load();
      },
      error: err => this.alert.error(err?.error?.message || 'No se pudo reactivar.'),
    });
  }
 
  setLifetime(company: CompanySubscriptionRow): void {
    this.confirmationService.confirm({
      header: 'Licencia sin expiración',
      message: `¿Seguro que quieres dar a "${company.companyName}" acceso permanente, sin fecha de vencimiento? Solo tú podrás desactivarlo después manualmente.`,
      icon: 'pi pi-infinity',
      acceptLabel: 'Sí, dar licencia permanente',
      rejectLabel: 'Cancelar',
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => {
        this.api.setLifetime(company.companyUuid).subscribe({
          next: () => {
            this.alert.success(`"${company.companyName}" ahora tiene licencia sin expiración`);
            this.load();
          },
          error: err => this.alert.error(err?.error?.message || 'No se pudo activar la licencia.'),
        });
      },
    });
  }
}
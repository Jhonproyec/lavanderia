import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from '../../core/services/auth/auth.service';
import { OnboardingService } from '../../core/services/onboarding.service';
import { AlertService } from '../../core/services/alert.service';
import { Router } from '@angular/router';
const WEEKDAY_LABELS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];


@Component({
  selector: 'app-onboarding',
  imports: [CommonModule, ReactiveFormsModule, ButtonModule, InputTextModule, InputNumberModule],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.scss',
})
export class Onboarding {

  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private onboardingApi = inject(OnboardingService);
  private alert = inject(AlertService);
  private router = inject(Router);

  currentStep = signal<1 | 2>(1);
  isSubmitting = signal(false);

  userName = this.auth.currentUser()?.name ?? '';
  weekdayLabels = WEEKDAY_LABELS;

  servicesForm: FormGroup = this.fb.group({
    services: this.fb.array([this.createServiceRow()]),
  });

  scheduleForm: FormGroup = this.fb.group({
    days: this.fb.array(
      WEEKDAY_LABELS.map((_, i) =>
        this.fb.group({
          weekday: [i],
          isClosed: [i === 0], // domingo cerrado por defecto
          openTime: ['08:00'],
          closeTime: ['18:00'],
        })
      )
    ),
  });

  get services(): FormArray {
    return this.servicesForm.get('services') as FormArray;
  }

  get days(): FormArray {
    return this.scheduleForm.get('days') as FormArray;
  }

  private createServiceRow(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      price: [0, [Validators.required, Validators.min(0)]],
    });
  }

  addService(): void {
    this.services.push(this.createServiceRow());
  }

  removeService(index: number): void {
    if (this.services.length > 1) {
      this.services.removeAt(index);
    }
  }

  fieldHasError(group: FormGroup, field: string): boolean {
    const control = group.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  goToStep2(): void {
    if (this.servicesForm.invalid) {
      this.servicesForm.markAllAsTouched();
      this.alert.warn('Completa el nombre y precio de cada servicio antes de continuar.');
      return;
    }
    this.currentStep.set(2);
  }

  backToStep1(): void {
    this.currentStep.set(1);
  }

  finish(): void {
    if (this.scheduleForm.invalid) {
      this.scheduleForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const payload = {
      services: this.services.value,
      schedule: this.days.value,
    };

    this.onboardingApi.complete(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.auth.markOnboardingCompleted();
        this.alert.success('¡Todo listo! Tu sucursal principal ya está configurada.');
        this.router.navigate(['/select-branch']);
      },
      error: err => {
        this.isSubmitting.set(false);
        this.alert.error(err?.error?.message || 'No se pudo completar la configuración inicial.');
      },
    });
  }
}

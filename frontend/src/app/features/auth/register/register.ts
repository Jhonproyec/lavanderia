import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth.service';
import { AlertService } from '../../../core/services/alert.service';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('ownerPassword')?.value;
  const confirm = group.get('ownerPasswordConfirm')?.value;
  if (!password || !confirm) return null;
  return password === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private fb = inject(FormBuilder);
  private registerApi = inject(AuthService);
  private router = inject(Router);
  private alert = inject(AlertService);

  currentStep = signal<1 | 2 | 3>(1);
  isSubmitting = signal(false);

  companyForm: FormGroup = this.fb.group({
    companyName: ['', [Validators.required, Validators.minLength(2)]],
    companyPhone: [''],
    companyEmail: ['', [Validators.email]],
    companyAddress: [''],
  });

  branchForm: FormGroup = this.fb.group({
    branchName: ['', [Validators.required, Validators.minLength(2)]],
    branchAddress: [''],
    branchPhone: [''],
  });

  accountForm: FormGroup = this.fb.group(
    {
      ownerName: ['', [Validators.required, Validators.minLength(2)]],
      ownerEmail: ['', [Validators.required, Validators.email]],
      ownerPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(PASSWORD_PATTERN)]],
      ownerPasswordConfirm: ['', [Validators.required]],
      ownerPhone: [''],
    },
    { validators: passwordsMatchValidator }
  );

  showPassword = signal(false);
  showPasswordConfirm = signal(false);

  togglePasswordVisibility(): void {
    this.showPassword.update(v => !v);
  }

  togglePasswordConfirmVisibility(): void {
    this.showPasswordConfirm.update(v => !v);
  }

  steps = [
    { number: 1, label: 'Tu empresa' },
    { number: 2, label: 'Primera sucursal' },
    { number: 3, label: 'Tu cuenta' },
  ];

  goToStep(step: 1 | 2 | 3): void {
    // Solo permite saltar a pasos anteriores ya completados, no adelante
    if (step < this.currentStep()) {
      this.currentStep.set(step);
    }
  }

  nextStep(): void {
    const currentForm = this.formForStep(this.currentStep());
    if (currentForm.invalid) {
      currentForm.markAllAsTouched();
      return;
    }
    if (this.currentStep() < 3) {
      this.currentStep.set((this.currentStep() + 1) as 1 | 2 | 3);
    }
  }

  prevStep(): void {
    if (this.currentStep() > 1) {
      this.currentStep.set((this.currentStep() - 1) as 1 | 2 | 3);
    }
  }

  private formForStep(step: 1 | 2 | 3): FormGroup {
    if (step === 1) return this.companyForm;
    if (step === 2) return this.branchForm;
    return this.accountForm;
  }

  submit(): void {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const { ownerPasswordConfirm, ...accountData } = this.accountForm.value;

    const payload = {
      ...this.companyForm.value,
      ...this.branchForm.value,
      ...accountData,
    };

    this.registerApi.register(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.alert.success('Tu cuenta se creó correctamente. Ya puedes iniciar sesión.', {
          summary: 'Cuenta creada',
        });
        this.router.navigate(['/login'], {
          queryParams: { registered: 'true' },
        });
      },
      error: err => {
        console.log("Este es el error", err?.error);
        this.isSubmitting.set(false);
        this.alert.error(
          err?.error?.error?.message || 'No se pudo completar el registro. Intenta de nuevo.'
        );
      },
    });
  }

  fieldHasError(form: FormGroup, field: string): boolean {
    const control = form.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  passwordsMismatch(): boolean {
    const confirmControl = this.accountForm.get('ownerPasswordConfirm');
    return (
      this.accountForm.hasError('passwordMismatch') &&
      !!confirmControl &&
      (confirmControl.dirty || confirmControl.touched)
    );
  }
}

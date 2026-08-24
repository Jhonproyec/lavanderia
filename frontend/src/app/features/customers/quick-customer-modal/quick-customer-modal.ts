import { Component, EventEmitter, inject, Input, Output, signal, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ToastService } from '../../../shared/services/toast.service';

export interface QuickCustomerForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}


@Component({
  selector: 'app-quick-customer-modal',
  imports: [CommonModule, FormsModule, InputTextModule],
  templateUrl: './quick-customer-modal.html',
  styleUrl: './quick-customer-modal.scss',
  encapsulation: ViewEncapsulation.None,
})
export class QuickCustomerModal {

  @Input() visible = false;
  @Input() set prefillPhone(value: string) {
    if (value) this.form.phone = value;
  }

  @Output() closed = new EventEmitter<void>();
  @Output() customerCreated = new EventEmitter<QuickCustomerForm>();

  isSaving = signal(false);

  form: QuickCustomerForm = {
    name: '', phone: '', email: '', address: '', notes: ''
  };

  errors: Partial<Record<keyof QuickCustomerForm, string>> = {};
  notifications = inject(ToastService);

  close() {
    this.resetForm();
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.close();
    }
  }

  submit() {
    if (!this.validate()) return;
    this.isSaving.set(true);

    // Aquí va tu llamada al servicio — simulamos delay
    setTimeout(() => {
      this.isSaving.set(false);
      this.customerCreated.emit({ ...this.form });
      this.notifications.success("Cliente guardado correctamente")
      this.close();
    }, 800);
  }

  private validate(): boolean {
    this.errors = {};
    if (!this.form.name.trim()) {
      this.errors.name = 'El nombre es requerido';
    }
    if (!this.form.phone.trim()) {
      this.errors.phone = 'El teléfono es requerido';
    }
    return Object.keys(this.errors).length === 0;
  }

  private resetForm() {
    this.form = { name: '', phone: '', email: '', address: '', notes: '' };
    this.errors = {};
  }

}

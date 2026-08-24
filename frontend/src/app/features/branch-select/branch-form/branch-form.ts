import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

export interface BranchFormValue {
  branchName: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
}

@Component({
  selector: 'app-branch-form',
    imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule],
  templateUrl: './branch-form.html',
  styleUrl: './branch-form.scss',
})
export class BranchForm implements OnInit{
  private fb = inject(FormBuilder);
 
  @Input() initialValue?: Partial<BranchFormValue>;
  @Input() submitLabel = 'Guardar';
  @Input() loading = false;
  @Input() showCancel = false;
 
  @Output() formSubmit = new EventEmitter<BranchFormValue>();
  @Output() cancel = new EventEmitter<void>();
 
  form!: FormGroup;
 
  ngOnInit(): void {
    this.form = this.fb.group({
      branchName: [this.initialValue?.branchName ?? '', [Validators.required, Validators.minLength(2)]],
      branchEmail: [this.initialValue?.branchEmail ?? '', [Validators.email]],
      branchAddress: [this.initialValue?.branchAddress ?? ''],
      branchCity: [this.initialValue?.branchCity ?? ''],
      branchZipCode: [this.initialValue?.branchZipCode ?? ''],
      branchPhone: [this.initialValue?.branchPhone ?? ''],
    });
  }
 
  fieldHasError(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
 
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.formSubmit.emit(this.form.value);
  }
 
  isValid(): boolean {
    return this.form?.valid ?? false;
  }
 
  getValue(): BranchFormValue {
    return this.form.value;
  }

}

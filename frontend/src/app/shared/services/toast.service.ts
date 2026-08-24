import { Injectable } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';

@Injectable({
  providedIn: 'root',
})
export class ToastService {

  constructor(
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) { }

  success(detail: string, summary = 'Éxito') {
    this.messageService.add({ severity: 'success', summary, detail, life: 3000 });
  }

  error(detail: string, summary = 'Error') {
    this.messageService.add({ severity: 'error', summary, detail, life: 4000 });
  }

  warn(detail: string, summary = 'Advertencia') {
    this.messageService.add({ severity: 'warn', summary, detail, life: 3500 });
  }

  info(detail: string, summary = 'Información') {
    this.messageService.add({ severity: 'info', summary, detail, life: 3000 });
  }

  confirm(options: {
    message: string;
    header?: string;
    onAccept: () => void;
    onReject?: () => void;
    acceptLabel?: string;
    rejectLabel?: string;
    severity?: 'danger' | 'warn';
  }) {
    this.confirmationService.confirm({
      message: options.message,
      header: options.header ?? 'Confirmar acción',
      icon: options.severity === 'danger' ? 'pi pi-trash' : 'pi pi-exclamation-triangle',
      acceptLabel: options.acceptLabel ?? 'Confirmar',
      rejectLabel: options.rejectLabel ?? 'Cancelar',
      acceptButtonStyleClass: options.severity === 'danger' ? 'p-button-danger' : 'p-button-warning',
      rejectButtonStyleClass: 'p-button-text',
      accept: options.onAccept,
      reject: options.onReject,
    });
  }

}

import { inject, Injectable } from '@angular/core';
import { MessageService } from 'primeng/api';


export type AlertSeverity = 'success' | 'info' | 'warn' | 'error' | 'secondary';

export interface AlertOptions {
  /** Título de la alerta. Si no se pasa, se usa uno por defecto según la severidad. */
  summary?: string;
  /** Duración en milisegundos antes de que se oculte sola. Default 4000. */
  life?: number;
  /** Si es true, no se oculta sola (el usuario debe cerrarla). */
  sticky?: boolean;
}

const DEFAULT_SUMMARIES: Record<AlertSeverity, string> = {
  success: 'Éxito',
  info: 'Información',
  warn: 'Atención',
  error: 'Error',
  secondary: 'Aviso',
};


@Injectable({
  providedIn: 'root',
})
export class AlertService {
  private messageService = inject(MessageService);

  success(detail: string, options?: AlertOptions): void {
    this.show('success', detail, options);
  }

  info(detail: string, options?: AlertOptions): void {
    this.show('info', detail, options);
  }

  warn(detail: string, options?: AlertOptions): void {
    this.show('warn', detail, options);
  }

  error(detail: string, options?: AlertOptions): void {
    this.show('error', detail, options ?? { life: 6000 });
  }

  secondary(detail: string, options?: AlertOptions): void {
    this.show('secondary', detail, options);
  }

  /** Oculta todas las alertas activas. */
  clear(): void {
    this.messageService.clear();
  }

  private show(severity: AlertSeverity, detail: string, options?: AlertOptions): void {
    this.messageService.add({
      severity,
      summary: options?.summary ?? DEFAULT_SUMMARIES[severity],
      detail,
      life: options?.sticky ? undefined : (options?.life ?? 4000),
      sticky: options?.sticky ?? false,
    });
  }

}

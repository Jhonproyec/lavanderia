import { computed, inject, Injectable, signal } from '@angular/core';
import { SubscriptionApiService, SubscriptionStatusDto } from './subscription-api.service';

@Injectable({
  providedIn: 'root',
})
export class SubscriptionContextService {
  private api = inject(SubscriptionApiService);

  private _status = signal<SubscriptionStatusDto | null>(null);
  readonly status = this._status.asReadonly();

  // Se muestra el banner si faltan 4 días o menos para vender (trial o pago)

  readonly showExpiringSoonBanner = computed(() => {
    const s  = this._status();
    if(!s || s.isLifetime) return false;

    return ( 
      (s.status === 'TRIALING' || s.status === 'ACTIVE')&&
      s.daysRemaining != null && 
      s.daysRemaining <= 4
    );
  });

  // Se muestra el bannes de "vencido" duarnte los días de gracia
  readonly showOverdueBanner = computed(() => this._status()?.status === 'OVERDUE');

  // Carga (o recarga) el estado desde el bakcend. LLamar una vez al entrar a la app
  load():void{
    this.api.getMyStatus().subscribe({ 
      next: res => this._status.set(res.data),
      error: () => this._status.set(null)
    })
  }

  clear(): void{
    this._status.set(null);
  }
  
}

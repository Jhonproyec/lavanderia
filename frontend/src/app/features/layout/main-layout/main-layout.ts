import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../../core/services/auth/auth.service';
import { BranchContextService } from '../../../core/services/branch-context/branch-context.service';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SubscriptionContextService } from '../../../core/services/subscriptions/subscription-context.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  /** Uno o varios códigos de permiso — si define varios, basta con tener
   *  UNO de ellos para ver el ítem (ej. cualquier permiso de "ordenes_estado"). */
  permission?: string | string[];
  /** Nombres de rol exactos — solo para casos de plataforma (SUPER_ADMIN). */
  roles?: string[];
}

@Component({
  selector: 'app-main-layout',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout implements OnInit {
  subscriptionContext = inject(SubscriptionContextService);
  isMobile = signal(false);

  @HostListener('window:resize')
  onResize() { this.checkMobile(); }

  ngOnInit(): void {
    this.subscriptionContext.load();
  }

  checkMobile() {
    const mobile = window.innerWidth < 768;
    this.isMobile.set(mobile);
    if (mobile) {
      this.sidebarOpen.set(false);
    }
  }

  auth: AuthService;
  branchContext: BranchContextService;
  private router: Router;

  sidebarOpen = signal(true);

  private allNavItems: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', permission: 'dashboard.ver' },
    { label: 'Recepción', icon: 'inbox', route: '/reception', permission: 'ordenes_recepcion.ver' },
    {
      label: 'Órdenes', icon: 'shopping_bag', route: '/orders',
      permission: [
        'ordenes_estado.recibido', 'ordenes_estado.lavando', 'ordenes_estado.secando',
        'ordenes_estado.doblando', 'ordenes_estado.listo', 'ordenes_estado.entregado',
      ],
    },
    { label: 'Mensajes', icon: 'chat_bubble', route: '/messaging', permission: 'mensajeria.ver' },
    { label: 'Inventario', icon: 'inventory_2', route: '/inventory', permission: 'inventario.ver' },
    { label: 'Clientes', icon: 'group', route: '/customers', permission: 'clientes.ver' },
    { label: 'Lavanderías', icon: 'local_laundry_service', route: '/laundries', permission: 'sucursales.ver' },
    { label: 'Roles y Permisos', icon: 'security', route: '/roles', permission: 'configuracion.roles' },
    { label: 'Usuarios', icon: 'manage_accounts', route: '/users', permission: 'usuarios.ver' },
    {
      label: 'Reportes', icon: 'analytics', route: '/reports',
      permission: ['reportes.ver_ventas', 'reportes.ver_ordenes', 'reportes.ver_clientes'],
    },
    { label: 'Suscripciones', icon: 'admin_panel_settings', route: '/admin/subscriptions', roles: ['SUPER_ADMIN'] },
  ];

  navItems = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return [];

    return this.allNavItems.filter(item => {
      if (item.roles) return item.roles.includes(user.role);
      if (item.permission) return this.auth.can(item.permission);
      return false;
    });
  });

  settingsRoute = computed(() => {
    const branch = this.branchContext.activeBranch();
    return branch ? ['/branches', branch.uuid, 'settings'] : null;
  });

  constructor(authService: AuthService, branchContext: BranchContextService, router: Router) {
    this.auth = authService;
    this.branchContext = branchContext;
    this.router = router;
  }

  changeBranch(): void {
    this.router.navigate(['/select-branch']);
  }

  get pageTitle(): string {
    if (this.router.url.includes('/settings')) return 'Configuración';

    const map: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/reception': 'Recepción',
      '/orders': 'Órdenes',
      '/messaging': 'Mensajes',
      '/inventory': 'Inventario',
      '/customers': 'Clientes',
      '/branches': 'Sucursales',
      '/laundries': 'Lavanderías',
      '/users': 'Usuarios',
      '/roles': 'Roles',
      '/reports': 'Reportes',
    };
    const url = '/' + this.router.url.split('/')[1];
    return map[url] ?? 'LaundroManager';
  }
  get userInitials(): string {
    const name = this.auth.currentUser()?.name ?? '';
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  logout(): void {
    this.auth.logout();
  }
}
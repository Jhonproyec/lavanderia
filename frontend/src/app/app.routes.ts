import { Routes } from '@angular/router';
import { redirectIfAuthenticatedGuardGuard } from './core/guards/redirect-if-authenticated.guard-guard';
import { onboardingAlreadyDoneGuard, onboardingGuard } from './core/guards/onboarding-guard';
import { subscriptionGuard } from './core/guards/subscription-guard.ts-guard';
import { authGuard } from './core/guards/auth.guard-guard';
import { roleGuard } from './core/guards/role-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },

  // Rutas públicas
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        canActivate: [redirectIfAuthenticatedGuardGuard],
        loadComponent: () =>
          import('./features/auth/login/login').then(m => m.Login),
      },
      {
        path: 'register',
        canActivate: [redirectIfAuthenticatedGuardGuard],
        loadComponent: () => import('./features/auth/register/register').then(m => m.Register),
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' },
    ],
  },
  {
    path: 'select-branch',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/branch-select/branch-select').then(m => m.BranchSelect),
  },
  {
    path: 'onboarding',
    canActivate: [authGuard, onboardingAlreadyDoneGuard],
    loadComponent: () => import('./features/onboarding/onboarding').then(m => m.Onboarding),
  },
  {
    path: 'subscription-expired',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/subscription-expired/subscription-expired').then(m => m.SubscriptionExpired),
  },

  // Rutas protegidas con layout
  {
    path: '',
    loadComponent: () =>
      import('./features/layout/main-layout/main-layout').then(m => m.MainLayout),
    canActivate: [authGuard, onboardingGuard, subscriptionGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then(m => m.Dashboard),
      },

      {
        path: 'laundries',
        children: [
          {
            path: '',
            loadComponent: () => import('./features/laundries/list/list').then(m => m.List),
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./features/laundries/register/register').then(m => m.Register),
          },
          { path: ':id/edit', loadComponent: () => import('./features/laundries/register/register').then(m => m.Register) },
        ],
      },
      {
        path: 'reception',
        children: [
          {
            path: '',
            loadComponent: () => import('./features/reception/list/list').then(m => m.List),
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./features/reception/new-order/new-order').then(m => m.NewOrder),
          },
        ],
      },
      {
        path: 'orders',
        children: [
          {
            path: '',
            loadComponent: () => import('./features/operator-board/operator-board').then(m => m.OperatorBoard)
          }
        ]
      },
      {
        path: 'messaging',
        loadComponent: () => import('./features/messaging/messaging').then(m => m.Messaging)
      },
      {
        path: 'roles',
        loadComponent: () => import('./features/users/roles/roles').then(m => m.Roles)
      },
      {
        path: 'users',
        children: [
          {
            path: '',
            loadComponent: () => import('./features/users/users-list/users-list').then(m => m.UsersList)
          },
          {
            path: 'new',
            loadComponent: () => import('./features/users/users-form/users-form').then(m => m.UsersForm)
          },
          {
            path: ':id/edit',
            loadComponent: () => import('./features/users/users-form/users-form').then(m => m.UsersForm)
          }
        ]
      },
      {
        path: 'inventory',
        loadComponent: () => import('./features/inventory/inventory').then(m => m.Inventory)
      },
      {
        path: 'branches/:branchUuid/settings',
        loadComponent: () => import('./features/settings/settings').then(m => m.Settings),
      },
      {
        path: 'customers',
        children: [
          {
            path: '',
            loadComponent: () => import('./features/customers/list/list').then(m => m.List),
          },
          {
            path: 'new',
            loadComponent: () => import('./features/customers/register/register').then(m => m.Register),
          }
        ]
      },
      {
        path: 'admin/subscriptions',
        canActivate: [roleGuard(['SUPER_ADMIN'])],
        loadComponent: () =>
          import('./features/subscription-admin/subscription-admin').then(m => m.SubscriptionAdmin),
      },
    ],
  },

  { path: '**', redirectTo: 'auth/login' },
];
import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {

  today = new Date().toLocaleDateString('es-GT', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  statCards: StatCard[] = [
    {
      label: 'Órdenes hoy',
      value: '42',
      change: '+12%',
      positive: true,
      icon: 'today',
      color: 'var(--color-primary)',
      bgColor: 'rgb(17 212 196 / 0.1)',
    },
    {
      label: 'En proceso',
      value: '18',
      change: '-5%',
      positive: false,
      icon: 'sync',
      color: '#3b82f6',
      bgColor: 'rgb(59 130 246 / 0.1)',
    },
    {
      label: 'Listas p/ entregar',
      value: '8',
      change: '+8%',
      positive: true,
      icon: 'check_circle',
      color: '#22c55e',
      bgColor: 'rgb(34 197 94 / 0.1)',
    },
    {
      label: 'Ingresos del día',
      value: 'Q1,240',
      change: '+15%',
      positive: true,
      icon: 'payments',
      color: '#f59e0b',
      bgColor: 'rgb(245 158 11 / 0.1)',
    },
  ];

  processSteps = [
    { label: 'Recibido', active: false },
    { label: 'Clasificado', active: false },
    { label: 'Lavando', active: false },
    { label: 'Secando', active: false },
    { label: 'Doblando', active: true },
    { label: 'Entregado', active: false },
  ];

  recentOrders: Order[] = [
    { id: '#4290', customer: 'Sarah Jenkins', service: 'Lavado y Doblado', status: 'in-progress', amount: 'Q34.50', time: 'Hace 2 min' },
    { id: '#4289', customer: 'Mark Thompson', service: 'Lavado en Seco', status: 'completed', amount: 'Q12.00', time: 'Hace 45 min' },
    { id: '#4288', customer: 'Elena Rodriguez', service: 'Solo Planchado', status: 'pending', amount: 'Q22.75', time: 'Hace 1 hora' },
    { id: '#4287', customer: 'Roberto Paz', service: 'Lavado y Doblado', status: 'ready', amount: 'Q45.00', time: 'Hace 2 horas' },
    { id: '#4286', customer: 'Ana Herrera', service: 'Edredón', status: 'in-progress', amount: 'Q55.00', time: 'Hace 3 horas' },
  ];

  activityItems: ActivityItem[] = [
    { bold: 'Nueva orden', message: '#4290 recibida de Sarah Jenkins.', time: 'Hace 2 min', color: 'var(--color-primary)' },
    { bold: 'Orden #4285', message: 'entregada exitosamente.', time: 'Hace 45 min', color: '#22c55e' },
    { bold: 'Inventario bajo:', message: 'Detergente Eco-Friendly.', time: 'Hace 2 horas', color: '#f59e0b' },
    { bold: 'Cambio de turno:', message: 'Lote A inició procesamiento.', time: 'Hace 4 horas', color: '#3b82f6' },
  ];

  orderStages = [
    { label: 'Recibidas', count: 8, icon: 'inbox', color: '#64748b' },
    { label: 'Clasificando', count: 3, icon: 'sort', color: '#8b5cf6' },
    { label: 'Lavando', count: 12, icon: 'local_laundry_service', color: '#3b82f6' },
    { label: 'Secando', count: 6, icon: 'air', color: '#f59e0b' },
    { label: 'Doblando', count: 5, icon: 'checkroom', color: '#f97316' },
    { label: 'Listas', count: 8, icon: 'check_circle', color: '#22c55e' },
  ];

  delayedOrders = [
    { id: '#4271', customer: 'Mario Solís', service: 'Lavado en Seco', dueDate: 'Ayer 18:00', delay: '+18 horas', status: 'in-progress' },
    { id: '#4265', customer: 'Carmen Ruiz', service: 'Lavado y Doblado', dueDate: 'Ayer 14:00', delay: '+22 horas', status: 'in-progress' },
    { id: '#4258', customer: 'Luis Fuentes', service: 'Edredón', dueDate: 'Ayer 10:00', delay: '+1 día', status: 'pending' },
  ];

  revenueChart = [40, 60, 35, 75, 90, 55, 100];

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      'in-progress': 'En proceso',
      'completed': 'Completado',
      'pending': 'Pendiente',
      'ready': 'Listo',
    };
    return map[status] ?? status;
  }

  getStatusColor(status: string): string {
    const map: Record<string, string> = {
      'in-progress': '#3b82f6',
      'completed': '#22c55e',
      'pending': '#f59e0b',
      'ready': 'var(--color-primary)',
    };
    return map[status] ?? '#64748b';
  }

  getStatusBg(status: string): string {
    const map: Record<string, string> = {
      'in-progress': 'rgb(59 130 246 / 0.1)',
      'completed': 'rgb(34 197 94 / 0.1)',
      'pending': 'rgb(245 158 11 / 0.1)',
      'ready': 'rgb(17 212 196 / 0.1)',
    };
    return map[status] ?? 'rgb(100 116 139 / 0.1)';
  }
}

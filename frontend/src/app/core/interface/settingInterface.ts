export type SettingsTab = 'general' | 'services' | 'board' | 'inventory_categories'; // 'notifications' | 'whatsapp' → ver TODO abajo
 
export interface DaySchedule {
  weekday: number;
  label: string;
  open: boolean;
  openTime: string;
  closeTime: string;
}
 
export interface StationConfig {
  uuid: string | null; // null = fila nueva, aún no guardada
  key: string;
  label: string;
  icon: string;
  color: string;
  enabled: boolean;
  expectedMinutes: number;
}
 
export interface ServiceItem {
  id: string; // solo para tracking local, no viaja al backend
  name: string;
  price: number;
}
 
export interface GeneralInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
}
 
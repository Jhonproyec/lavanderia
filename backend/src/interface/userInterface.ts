export type UserTypeValue = 'STAFF' | 'DRIVER';
export type GenderValue = 'MALE' | 'FEMALE' | 'OTHER';

export interface UserRow {
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  type: UserTypeValue;
  isActive: boolean;
  role: { uuid: string; name: string } | null; // null para DRIVER
  branches: { uuid: string; name: string }[];
  lastLoginAt: string | null;
}

export interface UserDetail extends UserRow {
  dni: string | null;
  birthDate: string | null;
  gender: GenderValue | null;
  address: string | null;
  hireDate: string | null;
  salary: number | null;
  shift: string | null;
  emergencyContact: string | null;
  emergencyPhone: string | null;
  emergencyRelation: string | null;
  vehicleType: string | null;
  vehiclePlate: string | null;
  licenseNumber: string | null;
  licenseExpiry: string | null;
  notes: string | null;
  boardStationUuids: string[];
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  type: UserTypeValue;
  roleUuid?: string; // requerido si type = STAFF
  branchUuids?: string[]; // vacío/omitido = todas las sucursales

  dni?: string;
  birthDate?: string;
  gender?: GenderValue;
  address?: string;

  hireDate?: string;
  salary?: number;
  shift?: string;

  emergencyContact?: string;
  emergencyPhone?: string;
  emergencyRelation?: string;

  // Solo si type = DRIVER
  vehicleType?: string;
  vehiclePlate?: string;
  licenseNumber?: string;
  licenseExpiry?: string;

  notes?: string;

  // Solo si el rol elegido tiene permisos de "ordenes_estado.*"
  boardStationUuids?: string[];
}

export interface UpdateUserInput {
  name?: string;
  phone?: string;
  roleUuid?: string;
  branchUuids?: string[];
  isActive?: boolean;

  dni?: string;
  birthDate?: string;
  gender?: GenderValue;
  address?: string;

  hireDate?: string;
  salary?: number;
  shift?: string;

  emergencyContact?: string;
  emergencyPhone?: string;
  emergencyRelation?: string;

  vehicleType?: string;
  vehiclePlate?: string;
  licenseNumber?: string;
  licenseExpiry?: string;

  notes?: string;

  boardStationUuids?: string[];
}
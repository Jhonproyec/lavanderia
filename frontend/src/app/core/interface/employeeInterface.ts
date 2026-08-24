import { GenderValue, UserTypeValue } from "./userInterface";

export interface EmployeeFormInterface {
  name: string;
  dni: string;
  birthDate: string;
  gender: GenderValue | '';
  phone: string;
  email: string;
  address: string;
  type: UserTypeValue;
  roleUuid: string | null;
  branchUuids: string[];
  boardStationUuids: string[];
  active: boolean;
  hireDate: string;
  salary: number | null;
  shift: string;
  emergencyContact: string;
  emergencyPhone: string;
  emergencyRelation: string;
  password: string;
  // Solo conductor
  vehicleType: string;
  vehiclePlate: string;
  licenseNumber: string;
  licenseExpiry: string;
  notes: string;
}
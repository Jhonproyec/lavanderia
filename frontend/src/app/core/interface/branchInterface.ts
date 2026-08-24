export interface BranchDto {
  uuid: string;
  name: string;
  email: string | null;
  address: string | null;
  city: string | null;
  zipCode: string | null;
  phone: string | null;
  isMain: boolean;
  isActive: boolean;
  manager: { uuid: string; name: string } | null;
  services: string[];
}

export interface BranchServicePayload {
  name: string;
  price: number;
}

export interface BranchSchedulePayload {
  weekday: number;
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}

export interface CreateBranchPayload {
  branchName: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
  managerUuid?: string | null;
  services?: BranchServicePayload[];
  schedule?: BranchSchedulePayload[];
  stations?: BranchStationPayload[];
}

export interface CreateBranchResponseData {
  branch: BranchDto & { servicesCopied: number; scheduleCopied: boolean; stationsCopied: number };
}

export interface BranchStationPayload {
  key: string;
  label: string;
  icon?: string | null;
  color?: string | null;
  position: number;
  enabled: boolean;
  expectedMinutes: number;
}

export interface BranchStationDto {
  uuid: string;
  key: string;
  label: string;
  icon: string | null;
  color: string | null;
  position: number;
  enabled: boolean;
  expectedMinutes: number;
}

export interface BranchDetailDto extends BranchDto {
  servicesDetailed: { name: string; price: number }[];
  scheduleDetailed: { weekday: number; isClosed: boolean; openTime: string | null; closeTime: string | null }[];
  stationsDetailed: BranchStationDto[];
}

 
export interface CreateBranchServiceInput {
  name: string;
  price: number;
}
 
export interface CreateBranchScheduleInput {
  weekday: number;
  isClosed: boolean;
  openTime?: string | null;
  closeTime?: string | null;
}
 
export interface CreateBranchInput {
  branchName: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
  managerUuid?: string;
  /** Si se mandan, se usan tal cual (no se auto-copia de la principal). */
  services?: CreateBranchServiceInput[];
  schedule?: CreateBranchScheduleInput[];
}
 
export interface BranchResult {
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
  services: string[]; // nombres de servicios activos, para mostrar como tags
  servicesCopied: number;
  scheduleCopied: boolean;
}
 
export interface UpdateBranchInput {
  branchName?: string;
  branchEmail?: string;
  branchAddress?: string;
  branchCity?: string;
  branchZipCode?: string;
  branchPhone?: string;
  managerUuid?: string | null;
  /** Si se manda (incluso vacío), REEMPLAZA la lista completa actual. */
  services?: CreateBranchServiceInput[];
  /** Si se manda (incluso vacío), REEMPLAZA el horario completo actual. */
  schedule?: CreateBranchScheduleInput[];
}
 
export interface BranchDetail extends BranchResult {
  servicesDetailed: { name: string; price: number }[];
  scheduleDetailed: { weekday: number; isClosed: boolean; openTime: string | null; closeTime: string | null }[];
}
 
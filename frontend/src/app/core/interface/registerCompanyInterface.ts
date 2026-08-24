export interface RegisterCompanyPayload {
  companyName: string;
  companyPhone?: string;
  companyEmail?: string;
  companyAddress?: string;
 
  branchName: string;
  branchAddress?: string;
  branchPhone?: string;
 
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  ownerPhone?: string;
}
 
export interface RegisterCompanyResponse {
  success: boolean;
  message: string;
  data: {
    company: { uuid: string; name: string };
    branch: { uuid: string; name: string };
    user: { uuid: string; name: string; email: string; role: string };
  };
}
export enum UserRole{
    SUPER_ADMIN = 'SUPER_ADMIN',
    OWNER = 'OWNER',
    MANAGER = 'MANAGER',
    RECEPTIONIST = 'RECEPTIONIST',
    OPERATOR = 'OPERATOR'
}

export interface UserInterface{
    uuid: string;
    name: string;
    email: string;
    role: UserRole,
    companyId: string | null;
    branchId: string | null;
    onboardingCompleted: boolean;
    subscriptionStatus: string | null; // 'TRIALING' | 'ACTIVE' | 'OVERDUE' | 'SUSPENDED' | 'CANCELLED' | null (SUPER_ADMIN)
    permissions: string[]
}

export interface LoginRequest{
    email: string;
    password: string;
    rememberMe?: boolean;
}

export interface LoginResponse{
    token: string;
    refreshToken: string;
    user: UserInterface;
}


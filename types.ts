
export interface Employee {
  id: string;
  prefix: string;
  firstName: string;
  lastName: string;
  position: string;
  department: string;
  score: number;
  baseSalary: number;
  positionAllowance: number;
  avatarUrl: string;
  signatureUrl?: string;
  noPositionAllowance?: boolean;
  pendingDeductionPoints?: number;
  password?: string;
}

export interface MasterSignatures {
    supervisor: string | null;
    asstManager: string | null;
    srManager: string | null;
    hrManager: string | null;
    evpHr: string | null;
}

export interface ApproverData {
    id: string;
    role: string;
    label: string;
    signature: string | null;
    date: string;
    status: 'approved' | 'rejected' | null;
}

export interface ApprovalsState {
    supervisor: ApproverData;
    asstManager: ApproverData;
    srManager: ApproverData;
    hrManager: ApproverData;
    evpHr: ApproverData;
}

export interface SignatureData {
  employeeId: string;
  month: string;
  signatureImage: string;
  timestamp: string;
}

export interface AppConfig {
    logoUrl: string | null;
    masterSignatures: MasterSignatures;
    approverPasswords?: Record<string, string>;
    monthlyApprovals?: Record<string, ApprovalsState>;
    monthlyEmployeeSignatures?: Record<string, SignatureData[]>;
}

export interface DeductionCode {
  id: string;
  code: string;
  category: string;
  description: string;
  points: number;
}

export interface DeductionRecord {
  id: string;
  employeeId: string;
  deductionCodeId: string;
  deductionCodeCode: string;
  deductionDescription: string;
  date: string;
  points: number;
  fineAmount: number;
  remark: string;
  carriedOverPoints?: number;
}

export interface IncentiveTier {
  id: string;
  name: string;
  minScore: number;
  maxScore: number;
  amount: number;
}

export interface UserSession {
  role: 'admin' | 'employee' | 'manager';
  employeeId?: string;
  managerRole?: string;
  name: string;
}
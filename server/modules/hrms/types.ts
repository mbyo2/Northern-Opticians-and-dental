// HRMS Types and Interfaces

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  address?: string;
}

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  branchCode?: string;
  accountType: 'savings' | 'current';
}

export interface Allowance {
  type: string;
  amount: number;
  isTaxable: boolean;
  frequency: 'monthly' | 'annual' | 'one_time';
}

export interface Employee {
  id: number;
  personalInfo: {
    firstName: string;
    lastName: string;
    nrc: string;
    dateOfBirth?: Date;
    gender?: string;
    maritalStatus?: string;
    address?: string;
    phone?: string;
    email?: string;
    emergencyContact: EmergencyContact;
  };
  employmentInfo: {
    employeeId: string;
    position: string;
    department?: string;
    locationId?: string;
    hireDate: Date;
    contractType: 'permanent' | 'contract' | 'probation';
    basicSalary: number;
    allowances: Allowance[];
    bankDetails?: BankDetails;
  };
  status: 'active' | 'inactive' | 'terminated' | 'on_leave';
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  leaveType: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate' | 'study';
  startDate: Date;
  endDate: Date;
  daysRequested: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: number;
  approvalDate?: Date;
  comments?: string;
}

export interface AssessmentScore {
  competency: string;
  score: number;
  maxScore: number;
  comments?: string;
}

export interface Goal {
  id: string;
  description: string;
  targetDate: Date;
  status: 'not_started' | 'in_progress' | 'completed';
  progress: number;
}

export interface PerformanceAppraisal {
  id: number;
  employeeId: number;
  reviewPeriod: string;
  reviewType: 'annual' | 'probation' | 'mid_year';
  selfAssessment: AssessmentScore[];
  managerAssessment: AssessmentScore[];
  goals: Goal[];
  overallRating: number;
  status: 'draft' | 'submitted' | 'completed';
}
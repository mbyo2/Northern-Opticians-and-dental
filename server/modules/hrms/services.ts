// HRMS Services - Business logic for Human Resource Management

import { db } from '../../db';
import { enhancedEmployees, leaveRequests, performanceAppraisals, type InsertEnhancedEmployee } from '../../../shared/schema';
import { Employee, LeaveRequest, PerformanceAppraisal, EmergencyContact, BankDetails, Allowance } from './types';
import { eq, and, desc } from 'drizzle-orm';

export class HRMSService {
  // Employee management methods
  async createEmployee(employeeData: Omit<Employee, 'id'>): Promise<Employee> {
    // Validate required fields
    if (!employeeData.personalInfo.firstName || !employeeData.personalInfo.lastName) {
      throw new Error('First name and last name are required');
    }
    
    if (!employeeData.personalInfo.nrc) {
      throw new Error('NRC is required');
    }
    
    if (!employeeData.employmentInfo.employeeId) {
      throw new Error('Employee ID is required');
    }
    
    if (!employeeData.employmentInfo.position) {
      throw new Error('Position is required');
    }
    
    if (!employeeData.employmentInfo.hireDate) {
      throw new Error('Hire date is required');
    }
    
    if (!employeeData.employmentInfo.basicSalary || employeeData.employmentInfo.basicSalary <= 0) {
      throw new Error('Basic salary must be greater than 0');
    }

    // Validate status
    const validStatuses = ['active', 'inactive', 'terminated', 'on_leave'];
    if (!validStatuses.includes(employeeData.status)) {
      throw new Error('Invalid employee status');
    }

    // Validate contract type
    const validContractTypes = ['permanent', 'contract', 'probation'];
    if (!validContractTypes.includes(employeeData.employmentInfo.contractType)) {
      throw new Error('Invalid contract type');
    }

    try {
      const insertData: InsertEnhancedEmployee = {
        employeeId: employeeData.employmentInfo.employeeId,
        firstName: employeeData.personalInfo.firstName,
        lastName: employeeData.personalInfo.lastName,
        nrc: employeeData.personalInfo.nrc,
        dateOfBirth: employeeData.personalInfo.dateOfBirth?.toISOString().split('T')[0],
        gender: employeeData.personalInfo.gender,
        maritalStatus: employeeData.personalInfo.maritalStatus,
        address: employeeData.personalInfo.address,
        phone: employeeData.personalInfo.phone,
        email: employeeData.personalInfo.email,
        emergencyContact: employeeData.personalInfo.emergencyContact,
        position: employeeData.employmentInfo.position,
        department: employeeData.employmentInfo.department,
        locationId: employeeData.employmentInfo.locationId,
        hireDate: employeeData.employmentInfo.hireDate.toISOString().split('T')[0],
        contractType: employeeData.employmentInfo.contractType,
        basicSalary: employeeData.employmentInfo.basicSalary.toString(),
        allowances: employeeData.employmentInfo.allowances,
        bankDetails: employeeData.employmentInfo.bankDetails,
        status: employeeData.status,
      };

      const [newEmployee] = await db.insert(enhancedEmployees).values(insertData).returning();

      return this.mapDbEmployeeToEmployee(newEmployee);
    } catch (error: any) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint?.includes('nrc')) {
          throw new Error('An employee with this NRC already exists');
        }
        if (error.constraint?.includes('employee_id')) {
          throw new Error('An employee with this employee ID already exists');
        }
      }
      throw new Error(`Failed to create employee: ${error.message}`);
    }
  }

  async getEmployee(id: number): Promise<Employee | null> {
    try {
      const [employee] = await db.select().from(enhancedEmployees).where(eq(enhancedEmployees.id, id));
      
      if (!employee) {
        return null;
      }

      return this.mapDbEmployeeToEmployee(employee);
    } catch (error: any) {
      throw new Error(`Failed to get employee: ${error.message}`);
    }
  }

  async getAllEmployees(): Promise<Employee[]> {
    try {
      const employees = await db.select().from(enhancedEmployees).orderBy(desc(enhancedEmployees.createdAt));
      
      return employees.map(emp => this.mapDbEmployeeToEmployee(emp));
    } catch (error: any) {
      throw new Error(`Failed to get employees: ${error.message}`);
    }
  }

  async getEmployeesByStatus(status: 'active' | 'inactive' | 'terminated' | 'on_leave'): Promise<Employee[]> {
    try {
      const employees = await db.select()
        .from(enhancedEmployees)
        .where(eq(enhancedEmployees.status, status))
        .orderBy(desc(enhancedEmployees.createdAt));
      
      return employees.map(emp => this.mapDbEmployeeToEmployee(emp));
    } catch (error: any) {
      throw new Error(`Failed to get employees by status: ${error.message}`);
    }
  }

  async updateEmployee(id: number, updates: Partial<Employee>): Promise<Employee> {
    // Validate that employee exists
    const existingEmployee = await this.getEmployee(id);
    if (!existingEmployee) {
      throw new Error('Employee not found');
    }

    // Validate updates
    if (updates.status && !['active', 'inactive', 'terminated', 'on_leave'].includes(updates.status)) {
      throw new Error('Invalid employee status');
    }

    if (updates.employmentInfo?.contractType && 
        !['permanent', 'contract', 'probation'].includes(updates.employmentInfo.contractType)) {
      throw new Error('Invalid contract type');
    }

    if (updates.employmentInfo?.basicSalary && updates.employmentInfo.basicSalary <= 0) {
      throw new Error('Basic salary must be greater than 0');
    }

    try {
      // Build update object
      const updateData: any = {};
      
      if (updates.personalInfo) {
        if (updates.personalInfo.firstName) updateData.firstName = updates.personalInfo.firstName;
        if (updates.personalInfo.lastName) updateData.lastName = updates.personalInfo.lastName;
        if (updates.personalInfo.nrc) updateData.nrc = updates.personalInfo.nrc;
        if (updates.personalInfo.dateOfBirth) updateData.dateOfBirth = updates.personalInfo.dateOfBirth.toISOString().split('T')[0];
        if (updates.personalInfo.gender) updateData.gender = updates.personalInfo.gender;
        if (updates.personalInfo.maritalStatus) updateData.maritalStatus = updates.personalInfo.maritalStatus;
        if (updates.personalInfo.address) updateData.address = updates.personalInfo.address;
        if (updates.personalInfo.phone) updateData.phone = updates.personalInfo.phone;
        if (updates.personalInfo.email) updateData.email = updates.personalInfo.email;
        if (updates.personalInfo.emergencyContact) updateData.emergencyContact = updates.personalInfo.emergencyContact;
      }

      if (updates.employmentInfo) {
        if (updates.employmentInfo.employeeId) updateData.employeeId = updates.employmentInfo.employeeId;
        if (updates.employmentInfo.position) updateData.position = updates.employmentInfo.position;
        if (updates.employmentInfo.department) updateData.department = updates.employmentInfo.department;
        if (updates.employmentInfo.locationId) updateData.locationId = updates.employmentInfo.locationId;
        if (updates.employmentInfo.hireDate) updateData.hireDate = updates.employmentInfo.hireDate.toISOString().split('T')[0];
        if (updates.employmentInfo.contractType) updateData.contractType = updates.employmentInfo.contractType;
        if (updates.employmentInfo.basicSalary) updateData.basicSalary = updates.employmentInfo.basicSalary.toString();
        if (updates.employmentInfo.allowances) updateData.allowances = updates.employmentInfo.allowances;
        if (updates.employmentInfo.bankDetails) updateData.bankDetails = updates.employmentInfo.bankDetails;
      }

      if (updates.status) updateData.status = updates.status;

      updateData.updatedAt = new Date();

      const [updatedEmployee] = await db.update(enhancedEmployees)
        .set(updateData)
        .where(eq(enhancedEmployees.id, id))
        .returning();

      return this.mapDbEmployeeToEmployee(updatedEmployee);
    } catch (error: any) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint?.includes('nrc')) {
          throw new Error('An employee with this NRC already exists');
        }
        if (error.constraint?.includes('employee_id')) {
          throw new Error('An employee with this employee ID already exists');
        }
      }
      throw new Error(`Failed to update employee: ${error.message}`);
    }
  }

  async deleteEmployee(id: number): Promise<boolean> {
    try {
      // Check if employee exists
      const employee = await this.getEmployee(id);
      if (!employee) {
        throw new Error('Employee not found');
      }

      // Instead of hard delete, we'll set status to terminated
      await this.updateEmployee(id, { status: 'terminated' });
      
      return true;
    } catch (error: any) {
      throw new Error(`Failed to delete employee: ${error.message}`);
    }
  }

  // Helper method to map database employee to Employee type
  private mapDbEmployeeToEmployee(dbEmployee: any): Employee {
    return {
      id: dbEmployee.id,
      personalInfo: {
        firstName: dbEmployee.firstName,
        lastName: dbEmployee.lastName,
        nrc: dbEmployee.nrc,
        dateOfBirth: dbEmployee.dateOfBirth ? new Date(dbEmployee.dateOfBirth) : undefined,
        gender: dbEmployee.gender,
        maritalStatus: dbEmployee.maritalStatus,
        address: dbEmployee.address,
        phone: dbEmployee.phone,
        email: dbEmployee.email,
        emergencyContact: dbEmployee.emergencyContact as EmergencyContact,
      },
      employmentInfo: {
        employeeId: dbEmployee.employeeId,
        position: dbEmployee.position,
        department: dbEmployee.department,
        locationId: dbEmployee.locationId,
        hireDate: new Date(dbEmployee.hireDate),
        contractType: dbEmployee.contractType,
        basicSalary: parseFloat(dbEmployee.basicSalary),
        allowances: (dbEmployee.allowances as Allowance[]) || [],
        bankDetails: dbEmployee.bankDetails as BankDetails,
      },
      status: dbEmployee.status,
    };
  }

  // Leave management methods will be implemented in subsequent tasks
  async createLeaveRequest(leaveData: Omit<LeaveRequest, 'id'>): Promise<LeaveRequest> {
    // Validate required fields
    if (!leaveData.employeeId) {
      throw new Error('Employee ID is required');
    }
    
    if (!leaveData.leaveType) {
      throw new Error('Leave type is required');
    }
    
    if (!leaveData.startDate || !leaveData.endDate) {
      throw new Error('Start date and end date are required');
    }
    
    if (leaveData.startDate >= leaveData.endDate) {
      throw new Error('End date must be after start date');
    }
    
    if (!leaveData.daysRequested || leaveData.daysRequested <= 0) {
      throw new Error('Days requested must be greater than 0');
    }

    // Validate leave type
    const validLeaveTypes = ['annual', 'sick', 'maternity', 'paternity', 'compassionate', 'study'];
    if (!validLeaveTypes.includes(leaveData.leaveType)) {
      throw new Error('Invalid leave type');
    }

    // Check if employee exists
    const employee = await this.getEmployee(leaveData.employeeId);
    if (!employee) {
      throw new Error('Employee not found');
    }

    // Check leave balance (simplified - in real implementation would check against leave types table)
    const currentBalance = await this.calculateLeaveBalance(leaveData.employeeId, leaveData.leaveType);
    if (leaveData.leaveType === 'annual' && leaveData.daysRequested > currentBalance) {
      throw new Error('Insufficient leave balance');
    }

    try {
      const insertData = {
        employeeId: leaveData.employeeId,
        leaveTypeId: this.getLeaveTypeId(leaveData.leaveType), // Simplified mapping
        startDate: leaveData.startDate.toISOString().split('T')[0],
        endDate: leaveData.endDate.toISOString().split('T')[0],
        daysRequested: leaveData.daysRequested,
        reason: leaveData.reason,
        status: leaveData.status || 'pending',
        approvedBy: leaveData.approvedBy || null,
        approvalDate: leaveData.approvalDate || null,
        comments: leaveData.comments || null,
      };

      const [newLeaveRequest] = await db.insert(leaveRequests).values(insertData).returning();
      
      return this.mapDbLeaveRequestToLeaveRequest(newLeaveRequest);
    } catch (error: any) {
      throw new Error(`Failed to create leave request: ${error.message}`);
    }
  }

  async approveLeaveRequest(id: number, approverId: number): Promise<LeaveRequest> {
    try {
      // Check if leave request exists
      const [existingRequest] = await db.select().from(leaveRequests).where(eq(leaveRequests.id, id));
      
      if (!existingRequest) {
        throw new Error('Leave request not found');
      }

      if (existingRequest.status !== 'pending') {
        throw new Error('Leave request is not in pending status');
      }

      // Check if approver exists
      const approver = await this.getEmployee(approverId);
      if (!approver) {
        throw new Error('Approver not found');
      }

      const [updatedRequest] = await db.update(leaveRequests)
        .set({
          status: 'approved',
          approvedBy: approverId,
          approvalDate: new Date(),
        })
        .where(eq(leaveRequests.id, id))
        .returning();

      return this.mapDbLeaveRequestToLeaveRequest(updatedRequest);
    } catch (error: any) {
      throw new Error(`Failed to approve leave request: ${error.message}`);
    }
  }

  async calculateLeaveBalance(employeeId: number, leaveType: string): Promise<number> {
    try {
      // Check if employee exists
      const employee = await this.getEmployee(employeeId);
      if (!employee) {
        throw new Error('Employee not found');
      }

      // Simplified leave balance calculation
      // In a real implementation, this would:
      // 1. Get the employee's hire date
      // 2. Calculate accrued leave based on employment duration
      // 3. Subtract used leave from approved requests
      // 4. Consider leave type specific rules (e.g., annual leave accrual)

      const hireDate = employee.employmentInfo.hireDate;
      const currentDate = new Date();
      const employmentYears = Math.floor((currentDate.getTime() - hireDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));

      // Zambian labour law: 24 working days annual leave per year
      let annualEntitlement = 24;
      
      // Calculate total entitlement based on employment duration
      const totalEntitlement = Math.min(employmentYears * annualEntitlement, annualEntitlement * 2); // Cap at 2 years worth

      // Get used leave for this year
      const currentYear = currentDate.getFullYear();
      const yearStart = new Date(currentYear, 0, 1);
      const yearEnd = new Date(currentYear, 11, 31);

      const usedLeaveRequests = await db.select()
        .from(leaveRequests)
        .where(
          and(
            eq(leaveRequests.employeeId, employeeId),
            eq(leaveRequests.status, 'approved'),
            // Note: In a real implementation, we'd need proper date comparison
            // This is simplified for the demo
          )
        );

      const usedDays = usedLeaveRequests
        .filter(req => req.startDate && req.startDate >= yearStart.toISOString().split('T')[0])
        .reduce((total, req) => total + (req.daysRequested || 0), 0);

      return Math.max(0, totalEntitlement - usedDays);
    } catch (error: any) {
      throw new Error(`Failed to calculate leave balance: ${error.message}`);
    }
  }

  async getLeaveRequestsByEmployee(employeeId: number): Promise<LeaveRequest[]> {
    try {
      const requests = await db.select()
        .from(leaveRequests)
        .where(eq(leaveRequests.employeeId, employeeId))
        .orderBy(desc(leaveRequests.createdAt));

      return requests.map(req => this.mapDbLeaveRequestToLeaveRequest(req));
    } catch (error: any) {
      throw new Error(`Failed to get leave requests: ${error.message}`);
    }
  }

  async getAllLeaveRequests(): Promise<LeaveRequest[]> {
    try {
      const requests = await db.select()
        .from(leaveRequests)
        .orderBy(desc(leaveRequests.createdAt));

      return requests.map(req => this.mapDbLeaveRequestToLeaveRequest(req));
    } catch (error: any) {
      throw new Error(`Failed to get leave requests: ${error.message}`);
    }
  }

  // Helper methods
  private getLeaveTypeId(leaveType: string): number {
    // Simplified mapping - in real implementation would query leave_types table
    const typeMap: Record<string, number> = {
      'annual': 1,
      'sick': 2,
      'maternity': 3,
      'paternity': 4,
      'compassionate': 5,
      'study': 6,
    };
    return typeMap[leaveType] || 1;
  }

  private mapDbLeaveRequestToLeaveRequest(dbRequest: any): LeaveRequest {
    return {
      id: dbRequest.id,
      employeeId: dbRequest.employeeId,
      leaveType: this.getLeaveTypeFromId(dbRequest.leaveTypeId),
      startDate: new Date(dbRequest.startDate),
      endDate: new Date(dbRequest.endDate),
      daysRequested: dbRequest.daysRequested,
      reason: dbRequest.reason,
      status: dbRequest.status,
      approvedBy: dbRequest.approvedBy,
      approvalDate: dbRequest.approvalDate ? new Date(dbRequest.approvalDate) : undefined,
      comments: dbRequest.comments,
    };
  }

  private getLeaveTypeFromId(leaveTypeId: number): 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate' | 'study' {
    // Simplified reverse mapping
    const typeMap: Record<number, 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate' | 'study'> = {
      1: 'annual',
      2: 'sick',
      3: 'maternity',
      4: 'paternity',
      5: 'compassionate',
      6: 'study',
    };
    return typeMap[leaveTypeId] || 'annual';
  }

  // Performance appraisal methods will be implemented in subsequent tasks
  async createPerformanceAppraisal(appraisalData: Omit<PerformanceAppraisal, 'id'>): Promise<PerformanceAppraisal> {
    // Validate required fields
    if (!appraisalData.employeeId) {
      throw new Error('Employee ID is required');
    }
    
    if (!appraisalData.reviewPeriod) {
      throw new Error('Review period is required');
    }
    
    if (!appraisalData.reviewType) {
      throw new Error('Review type is required');
    }

    // Validate review type
    const validReviewTypes = ['annual', 'probation', 'mid_year'];
    if (!validReviewTypes.includes(appraisalData.reviewType)) {
      throw new Error('Invalid review type');
    }

    // Check if employee exists
    const employee = await this.getEmployee(appraisalData.employeeId);
    if (!employee) {
      throw new Error('Employee not found');
    }

    // Check if appraisal already exists for this period
    const existingAppraisals = await db.select()
      .from(performanceAppraisals)
      .where(
        and(
          eq(performanceAppraisals.employeeId, appraisalData.employeeId),
          eq(performanceAppraisals.reviewPeriod, appraisalData.reviewPeriod)
        )
      );

    if (existingAppraisals.length > 0) {
      throw new Error('Performance appraisal already exists for this period');
    }

    try {
      const insertData = {
        employeeId: appraisalData.employeeId,
        reviewPeriod: appraisalData.reviewPeriod,
        reviewType: appraisalData.reviewType,
        selfAssessment: appraisalData.selfAssessment || null,
        managerAssessment: appraisalData.managerAssessment || null,
        goals: appraisalData.goals || null,
        overallRating: appraisalData.overallRating?.toString() || null,
        status: appraisalData.status || 'draft',
        createdBy: appraisalData.createdBy || null,
        completedAt: appraisalData.status === 'completed' ? new Date() : null,
      };

      const [newAppraisal] = await db.insert(performanceAppraisals).values(insertData).returning();
      
      return this.mapDbAppraisalToAppraisal(newAppraisal);
    } catch (error: any) {
      throw new Error(`Failed to create performance appraisal: ${error.message}`);
    }
  }

  async submitAppraisal(id: number): Promise<PerformanceAppraisal> {
    try {
      // Check if appraisal exists
      const [existingAppraisal] = await db.select().from(performanceAppraisals).where(eq(performanceAppraisals.id, id));
      
      if (!existingAppraisal) {
        throw new Error('Performance appraisal not found');
      }

      if (existingAppraisal.status === 'completed') {
        throw new Error('Performance appraisal is already completed');
      }

      // Validate that required assessments are present
      if (!existingAppraisal.selfAssessment || !existingAppraisal.managerAssessment) {
        throw new Error('Both self-assessment and manager assessment are required before submission');
      }

      // Calculate overall rating from assessments
      const selfAssessment = existingAppraisal.selfAssessment as any[];
      const managerAssessment = existingAppraisal.managerAssessment as any[];
      
      let overallRating = 0;
      if (selfAssessment.length > 0 && managerAssessment.length > 0) {
        const selfAvg = selfAssessment.reduce((sum, item) => sum + (item.score / item.maxScore), 0) / selfAssessment.length;
        const managerAvg = managerAssessment.reduce((sum, item) => sum + (item.score / item.maxScore), 0) / managerAssessment.length;
        overallRating = (selfAvg + managerAvg) / 2; // Average of self and manager ratings
      }

      const [updatedAppraisal] = await db.update(performanceAppraisals)
        .set({
          status: 'completed',
          overallRating: overallRating.toString(),
          completedAt: new Date(),
        })
        .where(eq(performanceAppraisals.id, id))
        .returning();

      return this.mapDbAppraisalToAppraisal(updatedAppraisal);
    } catch (error: any) {
      throw new Error(`Failed to submit performance appraisal: ${error.message}`);
    }
  }

  async updateAppraisal(id: number, updates: Partial<PerformanceAppraisal>): Promise<PerformanceAppraisal> {
    try {
      // Check if appraisal exists
      const [existingAppraisal] = await db.select().from(performanceAppraisals).where(eq(performanceAppraisals.id, id));
      
      if (!existingAppraisal) {
        throw new Error('Performance appraisal not found');
      }

      if (existingAppraisal.status === 'completed') {
        throw new Error('Cannot update completed performance appraisal');
      }

      // Build update object
      const updateData: any = {};
      
      if (updates.selfAssessment) updateData.selfAssessment = updates.selfAssessment;
      if (updates.managerAssessment) updateData.managerAssessment = updates.managerAssessment;
      if (updates.goals) updateData.goals = updates.goals;
      if (updates.overallRating) updateData.overallRating = updates.overallRating.toString();
      if (updates.status) updateData.status = updates.status;

      const [updatedAppraisal] = await db.update(performanceAppraisals)
        .set(updateData)
        .where(eq(performanceAppraisals.id, id))
        .returning();

      return this.mapDbAppraisalToAppraisal(updatedAppraisal);
    } catch (error: any) {
      throw new Error(`Failed to update performance appraisal: ${error.message}`);
    }
  }

  async getAppraisalsByEmployee(employeeId: number): Promise<PerformanceAppraisal[]> {
    try {
      const appraisals = await db.select()
        .from(performanceAppraisals)
        .where(eq(performanceAppraisals.employeeId, employeeId))
        .orderBy(desc(performanceAppraisals.createdAt));

      return appraisals.map(appraisal => this.mapDbAppraisalToAppraisal(appraisal));
    } catch (error: any) {
      throw new Error(`Failed to get performance appraisals: ${error.message}`);
    }
  }

  async getAllAppraisals(): Promise<PerformanceAppraisal[]> {
    try {
      const appraisals = await db.select()
        .from(performanceAppraisals)
        .orderBy(desc(performanceAppraisals.createdAt));

      return appraisals.map(appraisal => this.mapDbAppraisalToAppraisal(appraisal));
    } catch (error: any) {
      throw new Error(`Failed to get performance appraisals: ${error.message}`);
    }
  }

  async getAppraisal(id: number): Promise<PerformanceAppraisal | null> {
    try {
      const [appraisal] = await db.select().from(performanceAppraisals).where(eq(performanceAppraisals.id, id));
      
      if (!appraisal) {
        return null;
      }

      return this.mapDbAppraisalToAppraisal(appraisal);
    } catch (error: any) {
      throw new Error(`Failed to get performance appraisal: ${error.message}`);
    }
  }

  // Helper method to map database appraisal to PerformanceAppraisal type
  private mapDbAppraisalToAppraisal(dbAppraisal: any): PerformanceAppraisal {
    return {
      id: dbAppraisal.id,
      employeeId: dbAppraisal.employeeId,
      reviewPeriod: dbAppraisal.reviewPeriod,
      reviewType: dbAppraisal.reviewType,
      selfAssessment: (dbAppraisal.selfAssessment as any[]) || [],
      managerAssessment: (dbAppraisal.managerAssessment as any[]) || [],
      goals: (dbAppraisal.goals as any[]) || [],
      overallRating: dbAppraisal.overallRating ? parseFloat(dbAppraisal.overallRating) : 0,
      status: dbAppraisal.status,
      createdBy: dbAppraisal.createdBy,
      createdAt: dbAppraisal.createdAt,
      completedAt: dbAppraisal.completedAt,
    };
  }
}
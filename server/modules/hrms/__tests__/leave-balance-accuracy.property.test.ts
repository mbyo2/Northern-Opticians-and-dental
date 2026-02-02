// Property-Based Test for Leave Balance Accuracy
// **Feature: business-systems-enhancement, Property 4: Leave Balance Accuracy**
// **Validates: Requirements 3.2, 3.4**

import * as fc from 'fast-check';
import { HRMSService } from '../services';
import { Employee, LeaveRequest } from '../types';

// Mock the database
jest.mock('../../../db', () => ({
  db: {
    insert: jest.fn(),
    select: jest.fn(),
    update: jest.fn(),
  }
}));

describe('Property-Based Test: Leave Balance Accuracy', () => {
  let hrmsService: HRMSService;

  beforeEach(() => {
    hrmsService = new HRMSService();
    jest.clearAllMocks();
  });

  // Generators for property-based testing
  const employeeArb = fc.record({
    id: fc.integer({ min: 1, max: 1000 }),
    personalInfo: fc.record({
      firstName: fc.string({ minLength: 1, maxLength: 50 }),
      lastName: fc.string({ minLength: 1, maxLength: 50 }),
      nrc: fc.string({ minLength: 8, maxLength: 15 }),
      dateOfBirth: fc.date({ min: new Date('1950-01-01'), max: new Date('2005-12-31') }),
      gender: fc.constantFrom('Male', 'Female', 'Other'),
      maritalStatus: fc.constantFrom('Single', 'Married', 'Divorced', 'Widowed'),
      address: fc.string({ minLength: 10, maxLength: 100 }),
      phone: fc.string({ minLength: 10, maxLength: 15 }),
      email: fc.emailAddress(),
      emergencyContact: fc.record({
        name: fc.string({ minLength: 1, maxLength: 50 }),
        relationship: fc.constantFrom('Spouse', 'Parent', 'Sibling', 'Friend'),
        phone: fc.string({ minLength: 10, maxLength: 15 }),
        address: fc.string({ minLength: 10, maxLength: 100 })
      })
    }),
    employmentInfo: fc.record({
      employeeId: fc.string({ minLength: 3, maxLength: 10 }),
      position: fc.constantFrom('Optician', 'Dentist', 'Receptionist', 'Manager', 'Accountant'),
      department: fc.constantFrom('Clinical', 'Administration', 'Finance', 'Operations'),
      locationId: fc.constantFrom('lusaka-main', 'ndola-branch', 'kasama-clinic'),
      hireDate: fc.date({ min: new Date('2020-01-01'), max: new Date('2023-12-31') }),
      contractType: fc.constantFrom('permanent', 'contract', 'probation'),
      basicSalary: fc.float({ min: 1000, max: 50000 }),
      allowances: fc.array(fc.record({
        type: fc.constantFrom('Transport', 'Housing', 'Medical', 'Performance'),
        amount: fc.float({ min: 100, max: 5000 }),
        isTaxable: fc.boolean(),
        frequency: fc.constantFrom('monthly', 'annual', 'one_time')
      }), { maxLength: 5 }),
      bankDetails: fc.record({
        bankName: fc.constantFrom('Standard Chartered', 'Barclays', 'Zanaco', 'FNB'),
        accountNumber: fc.string({ minLength: 8, maxLength: 15 }),
        branchCode: fc.string({ minLength: 3, maxLength: 6 }),
        accountType: fc.constantFrom('savings', 'current')
      })
    }),
    status: fc.constantFrom('active', 'inactive', 'terminated', 'on_leave')
  });

  const leaveRequestArb = fc.record({
    id: fc.integer({ min: 1, max: 1000 }),
    employeeId: fc.integer({ min: 1, max: 1000 }),
    leaveTypeId: fc.integer({ min: 1, max: 6 }),
    startDate: fc.date({ min: new Date('2024-01-01'), max: new Date('2024-12-31') }).map(d => d.toISOString().split('T')[0]),
    endDate: fc.date({ min: new Date('2024-01-01'), max: new Date('2024-12-31') }).map(d => d.toISOString().split('T')[0]),
    daysRequested: fc.integer({ min: 1, max: 30 }),
    reason: fc.string({ minLength: 5, maxLength: 100 }),
    status: fc.constantFrom('pending', 'approved', 'rejected'),
    approvedBy: fc.option(fc.integer({ min: 1, max: 100 })),
    approvalDate: fc.option(fc.date({ min: new Date('2024-01-01'), max: new Date() }).map(d => d.toISOString().split('T')[0])),
    comments: fc.option(fc.string({ maxLength: 200 }))
  });

  /**
   * Property: Leave Balance Accuracy
   * For any employee leave request, the system should accurately calculate remaining 
   * leave balances according to Zambian labour law and company policies
   */
  test('Property 4: Leave Balance Accuracy - Leave balance calculation is consistent and accurate', async () => {
    await fc.assert(fc.asyncProperty(
      employeeArb,
      fc.array(leaveRequestArb, { maxLength: 10 }),
      async (employee, usedLeaveRequests) => {
        const mockDb = require('../../../db').db;
        
        // Mock employee exists
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              id: employee.id,
              firstName: employee.personalInfo.firstName,
              lastName: employee.personalInfo.lastName,
              nrc: employee.personalInfo.nrc,
              dateOfBirth: employee.personalInfo.dateOfBirth?.toISOString().split('T')[0],
              gender: employee.personalInfo.gender,
              maritalStatus: employee.personalInfo.maritalStatus,
              address: employee.personalInfo.address,
              phone: employee.personalInfo.phone,
              email: employee.personalInfo.email,
              emergencyContact: employee.personalInfo.emergencyContact,
              employeeId: employee.employmentInfo.employeeId,
              position: employee.employmentInfo.position,
              department: employee.employmentInfo.department,
              locationId: employee.employmentInfo.locationId,
              hireDate: employee.employmentInfo.hireDate.toISOString().split('T')[0],
              contractType: employee.employmentInfo.contractType,
              basicSalary: employee.employmentInfo.basicSalary.toString(),
              allowances: employee.employmentInfo.allowances,
              bankDetails: employee.employmentInfo.bankDetails,
              status: employee.status
            }])
          })
        });

        // Mock used leave requests (only approved ones count)
        const approvedLeaveRequests = usedLeaveRequests
          .filter(req => req.status === 'approved')
          .map(req => ({
            ...req,
            employeeId: employee.id, // Ensure they belong to this employee
          }));

        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue(approvedLeaveRequests)
          })
        });

        const balance = await hrmsService.calculateLeaveBalance(employee.id, 'annual');

        // Verify balance properties
        expect(typeof balance).toBe('number');
        expect(balance).toBeGreaterThanOrEqual(0); // Balance should never be negative
        
        // Calculate expected balance based on Zambian labour law
        const hireDate = employee.employmentInfo.hireDate;
        const currentDate = new Date();
        const employmentYears = Math.floor((currentDate.getTime() - hireDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        
        // Zambian labour law: 24 working days annual leave per year
        const annualEntitlement = 24;
        const totalEntitlement = Math.min(employmentYears * annualEntitlement, annualEntitlement * 2);
        
        // Calculate used days from approved requests
        const usedDays = approvedLeaveRequests
          .filter(req => req.startDate && req.startDate >= new Date().getFullYear() + '-01-01')
          .reduce((total, req) => total + (req.daysRequested || 0), 0);
        
        const expectedBalance = Math.max(0, totalEntitlement - usedDays);
        
        // Balance should match expected calculation
        expect(balance).toBe(expectedBalance);
        
        // Balance should never exceed maximum entitlement
        expect(balance).toBeLessThanOrEqual(annualEntitlement * 2);
      }
    ), { numRuns: 100 });
  });

  /**
   * Property: Leave Balance Consistency
   * For any sequence of leave operations, the balance should remain consistent
   */
  test('Property 4a: Leave Balance Consistency - Balance updates correctly after leave operations', async () => {
    await fc.assert(fc.asyncProperty(
      employeeArb,
      fc.integer({ min: 1, max: 20 }), // days to request
      async (employee, daysToRequest) => {
        const mockDb = require('../../../db').db;
        
        // Mock employee exists for initial balance calculation
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              id: employee.id,
              firstName: employee.personalInfo.firstName,
              lastName: employee.personalInfo.lastName,
              nrc: employee.personalInfo.nrc,
              dateOfBirth: employee.personalInfo.dateOfBirth?.toISOString().split('T')[0],
              gender: employee.personalInfo.gender,
              maritalStatus: employee.personalInfo.maritalStatus,
              address: employee.personalInfo.address,
              phone: employee.personalInfo.phone,
              email: employee.personalInfo.email,
              emergencyContact: employee.personalInfo.emergencyContact,
              employeeId: employee.employmentInfo.employeeId,
              position: employee.employmentInfo.position,
              department: employee.employmentInfo.department,
              locationId: employee.employmentInfo.locationId,
              hireDate: employee.employmentInfo.hireDate.toISOString().split('T')[0],
              contractType: employee.employmentInfo.contractType,
              basicSalary: employee.employmentInfo.basicSalary.toString(),
              allowances: employee.employmentInfo.allowances,
              bankDetails: employee.employmentInfo.bankDetails,
              status: employee.status
            }])
          })
        });

        // Mock no existing leave requests initially
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        });

        const initialBalance = await hrmsService.calculateLeaveBalance(employee.id, 'annual');

        // Mock employee exists for second balance calculation
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              id: employee.id,
              firstName: employee.personalInfo.firstName,
              lastName: employee.personalInfo.lastName,
              nrc: employee.personalInfo.nrc,
              dateOfBirth: employee.personalInfo.dateOfBirth?.toISOString().split('T')[0],
              gender: employee.personalInfo.gender,
              maritalStatus: employee.personalInfo.maritalStatus,
              address: employee.personalInfo.address,
              phone: employee.personalInfo.phone,
              email: employee.personalInfo.email,
              emergencyContact: employee.personalInfo.emergencyContact,
              employeeId: employee.employmentInfo.employeeId,
              position: employee.employmentInfo.position,
              department: employee.employmentInfo.department,
              locationId: employee.employmentInfo.locationId,
              hireDate: employee.employmentInfo.hireDate.toISOString().split('T')[0],
              contractType: employee.employmentInfo.contractType,
              basicSalary: employee.employmentInfo.basicSalary.toString(),
              allowances: employee.employmentInfo.allowances,
              bankDetails: employee.employmentInfo.bankDetails,
              status: employee.status
            }])
          })
        });

        // Mock one approved leave request
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              id: 1,
              employeeId: employee.id,
              daysRequested: daysToRequest,
              status: 'approved',
              startDate: new Date().getFullYear() + '-06-01'
            }])
          })
        });

        const balanceAfterLeave = await hrmsService.calculateLeaveBalance(employee.id, 'annual');

        // Balance should decrease by the number of days taken (if sufficient balance)
        if (initialBalance >= daysToRequest) {
          expect(balanceAfterLeave).toBe(initialBalance - daysToRequest);
        } else {
          // If insufficient balance, the calculation should still be consistent
          expect(balanceAfterLeave).toBe(Math.max(0, initialBalance - daysToRequest));
        }

        // Balance should never be negative
        expect(balanceAfterLeave).toBeGreaterThanOrEqual(0);
        
        // Balance should be a whole number (no fractional days)
        expect(balanceAfterLeave).toBe(Math.floor(balanceAfterLeave));
      }
    ), { numRuns: 100 });
  });

  /**
   * Property: Leave Accrual Accuracy
   * For any employee, leave accrual should follow Zambian labour law
   */
  test('Property 4b: Leave Accrual Accuracy - Leave accrual follows Zambian labour law', async () => {
    await fc.assert(fc.asyncProperty(
      fc.date({ min: new Date('2020-01-01'), max: new Date('2023-12-31') }), // hire date
      async (hireDate) => {
        const mockDb = require('../../../db').db;
        
        const employee = {
          id: 1,
          personalInfo: {
            firstName: 'Test',
            lastName: 'Employee',
            nrc: '123456/78/1',
            dateOfBirth: new Date('1990-01-01'),
            gender: 'Male',
            maritalStatus: 'Single',
            address: '123 Test St',
            phone: '+260977123456',
            email: 'test@example.com',
            emergencyContact: {
              name: 'Emergency Contact',
              relationship: 'Spouse',
              phone: '+260977654321',
              address: '456 Emergency St'
            }
          },
          employmentInfo: {
            employeeId: 'EMP001',
            position: 'Test Position',
            department: 'Test Department',
            locationId: 'lusaka-main',
            hireDate: hireDate,
            contractType: 'permanent' as const,
            basicSalary: 5000,
            allowances: [],
            bankDetails: {
              bankName: 'Test Bank',
              accountNumber: '1234567890',
              branchCode: '001',
              accountType: 'savings' as const
            }
          },
          status: 'active' as const
        };

        // Mock employee exists
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              id: employee.id,
              firstName: employee.personalInfo.firstName,
              lastName: employee.personalInfo.lastName,
              nrc: employee.personalInfo.nrc,
              dateOfBirth: employee.personalInfo.dateOfBirth.toISOString().split('T')[0],
              gender: employee.personalInfo.gender,
              maritalStatus: employee.personalInfo.maritalStatus,
              address: employee.personalInfo.address,
              phone: employee.personalInfo.phone,
              email: employee.personalInfo.email,
              emergencyContact: employee.personalInfo.emergencyContact,
              employeeId: employee.employmentInfo.employeeId,
              position: employee.employmentInfo.position,
              department: employee.employmentInfo.department,
              locationId: employee.employmentInfo.locationId,
              hireDate: hireDate.toISOString().split('T')[0],
              contractType: employee.employmentInfo.contractType,
              basicSalary: employee.employmentInfo.basicSalary.toString(),
              allowances: employee.employmentInfo.allowances,
              bankDetails: employee.employmentInfo.bankDetails,
              status: employee.status
            }])
          })
        });

        // Mock no used leave
        mockDb.select.mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        });

        const balance = await hrmsService.calculateLeaveBalance(employee.id, 'annual');

        // Calculate expected balance based on employment duration
        const currentDate = new Date();
        const employmentYears = Math.floor((currentDate.getTime() - hireDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        
        // Zambian labour law: 24 working days annual leave per year
        const expectedBalance = Math.min(employmentYears * 24, 24 * 2); // Cap at 2 years worth
        
        expect(balance).toBe(expectedBalance);
        
        // Verify Zambian labour law compliance
        if (employmentYears >= 1) {
          expect(balance).toBeGreaterThanOrEqual(24); // At least 24 days after 1 year
        }
        
        if (employmentYears >= 2) {
          expect(balance).toBeLessThanOrEqual(48); // Maximum 48 days (2 years worth)
        }
        
        // Balance should be proportional to employment duration (up to the cap)
        expect(balance).toBe(Math.min(employmentYears * 24, 48));
      }
    ), { numRuns: 100 });
  });
});
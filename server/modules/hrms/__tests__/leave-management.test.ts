// Leave Management System Tests

import { HRMSService } from '../services';
import { LeaveRequest } from '../types';

// Mock the database
jest.mock('../../../db', () => ({
  db: {
    insert: jest.fn(),
    select: jest.fn(),
    update: jest.fn(),
  }
}));

describe('Leave Management System', () => {
  let hrmsService: HRMSService;

  beforeEach(() => {
    hrmsService = new HRMSService();
    jest.clearAllMocks();
  });

  describe('Leave Request Creation', () => {
    const validLeaveRequest: Omit<LeaveRequest, 'id'> = {
      employeeId: 1,
      leaveType: 'annual',
      startDate: new Date('2024-03-01'),
      endDate: new Date('2024-03-05'),
      daysRequested: 5,
      reason: 'Family vacation',
      status: 'pending'
    };

    test('should create leave request with valid data', async () => {
      const mockDb = require('../../../db').db;
      
      // Mock employee exists for first getEmployee call
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            firstName: 'John',
            lastName: 'Doe',
            employeeId: 'EMP001',
            hireDate: '2023-01-01',
            nrc: '123456/78/1',
            dateOfBirth: '1990-01-01',
            gender: 'Male',
            maritalStatus: 'Single',
            address: '123 Main St',
            phone: '+260977123456',
            email: 'john.doe@example.com',
            emergencyContact: {
              name: 'Jane Doe',
              relationship: 'Sister',
              phone: '+260977654321'
            },
            position: 'Optician',
            department: 'Clinical',
            locationId: 'lusaka-main',
            contractType: 'permanent',
            basicSalary: '5000',
            allowances: [],
            bankDetails: {
              bankName: 'Standard Chartered',
              accountNumber: '1234567890',
              accountType: 'savings'
            },
            status: 'active'
          }])
        })
      });

      // Mock employee exists for calculateLeaveBalance call
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            firstName: 'John',
            lastName: 'Doe',
            employeeId: 'EMP001',
            hireDate: '2023-01-01',
            nrc: '123456/78/1',
            dateOfBirth: '1990-01-01',
            gender: 'Male',
            maritalStatus: 'Single',
            address: '123 Main St',
            phone: '+260977123456',
            email: 'john.doe@example.com',
            emergencyContact: {
              name: 'Jane Doe',
              relationship: 'Sister',
              phone: '+260977654321'
            },
            position: 'Optician',
            department: 'Clinical',
            locationId: 'lusaka-main',
            contractType: 'permanent',
            basicSalary: '5000',
            allowances: [],
            bankDetails: {
              bankName: 'Standard Chartered',
              accountNumber: '1234567890',
              accountType: 'savings'
            },
            status: 'active'
          }])
        })
      });

      // Mock used leave requests for balance calculation
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      // Mock leave request creation
      mockDb.insert.mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([{
            id: 1,
            employeeId: 1,
            leaveTypeId: 1,
            startDate: '2024-03-01',
            endDate: '2024-03-05',
            daysRequested: 5,
            reason: 'Family vacation',
            status: 'pending',
            approvedBy: null,
            approvalDate: null,
            comments: null
          }])
        })
      });

      const result = await hrmsService.createLeaveRequest(validLeaveRequest);

      expect(result).toBeDefined();
      expect(result.employeeId).toBe(1);
      expect(result.leaveType).toBe('annual');
      expect(result.daysRequested).toBe(5);
      expect(result.status).toBe('pending');
    });

    test('should throw error for missing employee ID', async () => {
      const invalidData = {
        ...validLeaveRequest,
        employeeId: 0
      };

      await expect(hrmsService.createLeaveRequest(invalidData)).rejects.toThrow('Employee ID is required');
    });

    test('should throw error for invalid date range', async () => {
      const invalidData = {
        ...validLeaveRequest,
        startDate: new Date('2024-03-05'),
        endDate: new Date('2024-03-01')
      };

      await expect(hrmsService.createLeaveRequest(invalidData)).rejects.toThrow('End date must be after start date');
    });

    test('should throw error for invalid leave type', async () => {
      const invalidData = {
        ...validLeaveRequest,
        leaveType: 'invalid_type' as any
      };

      await expect(hrmsService.createLeaveRequest(invalidData)).rejects.toThrow('Invalid leave type');
    });
  });

  describe('Leave Request Approval', () => {
    test('should approve pending leave request', async () => {
      const mockDb = require('../../../db').db;
      
      // Mock existing leave request
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            employeeId: 1,
            leaveTypeId: 1,
            startDate: '2024-03-01',
            endDate: '2024-03-05',
            daysRequested: 5,
            reason: 'Family vacation',
            status: 'pending',
            approvedBy: null,
            approvalDate: null,
            comments: null
          }])
        })
      });

      // Mock approver exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 2,
            firstName: 'Manager',
            lastName: 'Smith',
            // ... other fields
          }])
        })
      });

      // Mock update
      mockDb.update.mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{
              id: 1,
              employeeId: 1,
              leaveTypeId: 1,
              startDate: '2024-03-01',
              endDate: '2024-03-05',
              daysRequested: 5,
              reason: 'Family vacation',
              status: 'approved',
              approvedBy: 2,
              approvalDate: new Date().toISOString().split('T')[0],
              comments: null
            }])
          })
        })
      });

      const result = await hrmsService.approveLeaveRequest(1, 2);

      expect(result.status).toBe('approved');
      expect(result.approvedBy).toBe(2);
      expect(result.approvalDate).toBeDefined();
    });

    test('should throw error for non-existent leave request', async () => {
      const mockDb = require('../../../db').db;
      
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await expect(hrmsService.approveLeaveRequest(999, 2)).rejects.toThrow('Leave request not found');
    });
  });

  describe('Leave Balance Calculation', () => {
    test('should calculate leave balance for employee', async () => {
      const mockDb = require('../../../db').db;
      
      // Mock employee exists with hire date
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            firstName: 'John',
            lastName: 'Doe',
            employeeId: 'EMP001',
            hireDate: '2023-01-01',
            // ... other employee fields
          }])
        })
      });

      // Mock used leave requests
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([
            {
              id: 1,
              employeeId: 1,
              daysRequested: 5,
              status: 'approved',
              startDate: '2024-02-01'
            }
          ])
        })
      });

      const balance = await hrmsService.calculateLeaveBalance(1, 'annual');

      expect(typeof balance).toBe('number');
      expect(balance).toBeGreaterThanOrEqual(0);
    });

    test('should throw error for non-existent employee', async () => {
      const mockDb = require('../../../db').db;
      
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await expect(hrmsService.calculateLeaveBalance(999, 'annual')).rejects.toThrow('Employee not found');
    });
  });
});
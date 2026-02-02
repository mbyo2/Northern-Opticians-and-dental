// Employee Management System Tests

import { HRMSService } from '../services';
import { Employee } from '../types';

// Mock the database
jest.mock('../../../db', () => ({
  db: {
    insert: jest.fn(),
    select: jest.fn(),
    update: jest.fn(),
  }
}));

describe('Employee Management System', () => {
  let hrmsService: HRMSService;

  beforeEach(() => {
    hrmsService = new HRMSService();
    jest.clearAllMocks();
  });

  describe('Employee Creation', () => {
    const validEmployeeData: Omit<Employee, 'id'> = {
      personalInfo: {
        firstName: 'John',
        lastName: 'Doe',
        nrc: '123456/78/1',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'Male',
        maritalStatus: 'Single',
        address: '123 Main St',
        phone: '+260977123456',
        email: 'john.doe@example.com',
        emergencyContact: {
          name: 'Jane Doe',
          relationship: 'Sister',
          phone: '+260977654321',
          address: '456 Oak St'
        }
      },
      employmentInfo: {
        employeeId: 'EMP001',
        position: 'Optician',
        department: 'Clinical',
        locationId: 'lusaka-main',
        hireDate: new Date('2024-01-01'),
        contractType: 'permanent',
        basicSalary: 5000,
        allowances: [],
        bankDetails: {
          bankName: 'Standard Chartered',
          accountNumber: '1234567890',
          branchCode: '001',
          accountType: 'savings'
        }
      },
      status: 'active'
    };

    test('should create employee with valid data', async () => {
      const mockDb = require('../../../db').db;
      mockDb.insert.mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([{
            id: 1,
            employeeId: 'EMP001',
            firstName: 'John',
            lastName: 'Doe',
            nrc: '123456/78/1',
            dateOfBirth: new Date('1990-01-01'),
            gender: 'Male',
            maritalStatus: 'Single',
            address: '123 Main St',
            phone: '+260977123456',
            email: 'john.doe@example.com',
            emergencyContact: validEmployeeData.personalInfo.emergencyContact,
            position: 'Optician',
            department: 'Clinical',
            locationId: 'lusaka-main',
            hireDate: new Date('2024-01-01'),
            contractType: 'permanent',
            basicSalary: '5000',
            allowances: [],
            bankDetails: validEmployeeData.employmentInfo.bankDetails,
            status: 'active'
          }])
        })
      });

      const result = await hrmsService.createEmployee(validEmployeeData);

      expect(result).toBeDefined();
      expect(result.personalInfo.firstName).toBe('John');
      expect(result.personalInfo.lastName).toBe('Doe');
      expect(result.employmentInfo.employeeId).toBe('EMP001');
      expect(result.status).toBe('active');
    });

    test('should throw error for missing required fields', async () => {
      const invalidData = {
        ...validEmployeeData,
        personalInfo: {
          ...validEmployeeData.personalInfo,
          firstName: ''
        }
      };

      await expect(hrmsService.createEmployee(invalidData)).rejects.toThrow('First name and last name are required');
    });

    test('should throw error for invalid status', async () => {
      const invalidData = {
        ...validEmployeeData,
        status: 'invalid_status' as any
      };

      await expect(hrmsService.createEmployee(invalidData)).rejects.toThrow('Invalid employee status');
    });

    test('should throw error for invalid contract type', async () => {
      const invalidData = {
        ...validEmployeeData,
        employmentInfo: {
          ...validEmployeeData.employmentInfo,
          contractType: 'invalid_type' as any
        }
      };

      await expect(hrmsService.createEmployee(invalidData)).rejects.toThrow('Invalid contract type');
    });

    test('should throw error for invalid salary', async () => {
      const invalidData = {
        ...validEmployeeData,
        employmentInfo: {
          ...validEmployeeData.employmentInfo,
          basicSalary: -100
        }
      };

      await expect(hrmsService.createEmployee(invalidData)).rejects.toThrow('Basic salary must be greater than 0');
    });
  });

  describe('Employee Retrieval', () => {
    test('should return employee when found', async () => {
      const mockDb = require('../../../db').db;
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            employeeId: 'EMP001',
            firstName: 'John',
            lastName: 'Doe',
            nrc: '123456/78/1',
            dateOfBirth: new Date('1990-01-01'),
            gender: 'Male',
            maritalStatus: 'Single',
            address: '123 Main St',
            phone: '+260977123456',
            email: 'john.doe@example.com',
            emergencyContact: {
              name: 'Jane Doe',
              relationship: 'Sister',
              phone: '+260977654321',
              address: '456 Oak St'
            },
            position: 'Optician',
            department: 'Clinical',
            locationId: 'lusaka-main',
            hireDate: new Date('2024-01-01'),
            contractType: 'permanent',
            basicSalary: '5000',
            allowances: [],
            bankDetails: {
              bankName: 'Standard Chartered',
              accountNumber: '1234567890',
              branchCode: '001',
              accountType: 'savings'
            },
            status: 'active'
          }])
        })
      });

      const result = await hrmsService.getEmployee(1);

      expect(result).toBeDefined();
      expect(result?.id).toBe(1);
      expect(result?.personalInfo.firstName).toBe('John');
    });

    test('should return null when employee not found', async () => {
      const mockDb = require('../../../db').db;
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      const result = await hrmsService.getEmployee(999);

      expect(result).toBeNull();
    });
  });

  describe('Employee Status Management', () => {
    test('should filter employees by status', async () => {
      const mockDb = require('../../../db').db;
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([{
              id: 1,
              employeeId: 'EMP001',
              firstName: 'John',
              lastName: 'Doe',
              nrc: '123456/78/1',
              status: 'active',
              // ... other fields
              emergencyContact: {},
              allowances: [],
              bankDetails: {},
              basicSalary: '5000'
            }])
          })
        })
      });

      const result = await hrmsService.getEmployeesByStatus('active');

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('active');
    });
  });
});
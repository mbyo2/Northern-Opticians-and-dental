// HRMS Routes - API endpoints for Human Resource Management

import { Router } from 'express';
import { HRMSService } from './services';
import { z } from 'zod';

const router = Router();
const hrmsService = new HRMSService();

// Validation schemas
const createEmployeeSchema = z.object({
  personalInfo: z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    nrc: z.string().min(1, 'NRC is required'),
    dateOfBirth: z.string().optional().transform(val => val ? new Date(val) : undefined),
    gender: z.string().optional(),
    maritalStatus: z.string().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    emergencyContact: z.object({
      name: z.string(),
      relationship: z.string(),
      phone: z.string(),
      address: z.string().optional(),
    }),
  }),
  employmentInfo: z.object({
    employeeId: z.string().min(1, 'Employee ID is required'),
    position: z.string().min(1, 'Position is required'),
    department: z.string().optional(),
    locationId: z.string().optional(),
    hireDate: z.string().transform(val => new Date(val)),
    contractType: z.enum(['permanent', 'contract', 'probation']),
    basicSalary: z.number().positive('Basic salary must be positive'),
    allowances: z.array(z.object({
      type: z.string(),
      amount: z.number(),
      isTaxable: z.boolean(),
      frequency: z.enum(['monthly', 'annual', 'one_time']),
    })).default([]),
    bankDetails: z.object({
      bankName: z.string(),
      accountNumber: z.string(),
      branchCode: z.string().optional(),
      accountType: z.enum(['savings', 'current']),
    }).optional(),
  }),
  status: z.enum(['active', 'inactive', 'terminated', 'on_leave']).default('active'),
});

const updateEmployeeSchema = createEmployeeSchema.partial().extend({
  personalInfo: createEmployeeSchema.shape.personalInfo.partial().optional(),
  employmentInfo: createEmployeeSchema.shape.employmentInfo.partial().optional(),
});

// Employee routes
router.get('/employees', async (req, res) => {
  try {
    const { status } = req.query;
    
    let employees;
    if (status && typeof status === 'string') {
      if (!['active', 'inactive', 'terminated', 'on_leave'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status parameter' });
      }
      employees = await hrmsService.getEmployeesByStatus(status as any);
    } else {
      employees = await hrmsService.getAllEmployees();
    }
    
    res.json(employees);
  } catch (error: any) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/employees', async (req, res) => {
  try {
    const validatedData = createEmployeeSchema.parse(req.body);
    const employee = await hrmsService.createEmployee(validatedData);
    res.status(201).json(employee);
  } catch (error: any) {
    console.error('Error creating employee:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.get('/employees/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }
    
    const employee = await hrmsService.getEmployee(id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json(employee);
  } catch (error: any) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ error: error.message });
  }
});

router.put('/employees/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }
    
    const validatedData = updateEmployeeSchema.parse(req.body);
    const employee = await hrmsService.updateEmployee(id, validatedData);
    res.json(employee);
  } catch (error: any) {
    console.error('Error updating employee:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(404).json({ error: error.message });
  }
});

router.delete('/employees/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }
    
    const success = await hrmsService.deleteEmployee(id);
    if (success) {
      res.status(204).send();
    } else {
      res.status(404).json({ error: 'Employee not found' });
    }
  } catch (error: any) {
    console.error('Error deleting employee:', error);
    res.status(400).json({ error: error.message });
  }
});

// Leave management routes
router.get('/leave-requests', async (req, res) => {
  try {
    const { employeeId } = req.query;
    
    let leaveRequests;
    if (employeeId && typeof employeeId === 'string') {
      const empId = parseInt(employeeId);
      if (isNaN(empId)) {
        return res.status(400).json({ error: 'Invalid employee ID' });
      }
      leaveRequests = await hrmsService.getLeaveRequestsByEmployee(empId);
    } else {
      leaveRequests = await hrmsService.getAllLeaveRequests();
    }
    
    res.json(leaveRequests);
  } catch (error: any) {
    console.error('Error fetching leave requests:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/leave-requests', async (req, res) => {
  try {
    const leaveRequestSchema = z.object({
      employeeId: z.number().positive('Employee ID must be positive'),
      leaveType: z.enum(['annual', 'sick', 'maternity', 'paternity', 'compassionate', 'study']),
      startDate: z.string().transform(val => new Date(val)),
      endDate: z.string().transform(val => new Date(val)),
      daysRequested: z.number().positive('Days requested must be positive'),
      reason: z.string().optional(),
      status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
    });

    const validatedData = leaveRequestSchema.parse(req.body);
    const leaveRequest = await hrmsService.createLeaveRequest(validatedData);
    res.status(201).json(leaveRequest);
  } catch (error: any) {
    console.error('Error creating leave request:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.put('/leave-requests/:id/approve', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid leave request ID' });
    }

    const { approverId } = req.body;
    if (!approverId || typeof approverId !== 'number') {
      return res.status(400).json({ error: 'Approver ID is required' });
    }

    const leaveRequest = await hrmsService.approveLeaveRequest(id, approverId);
    res.json(leaveRequest);
  } catch (error: any) {
    console.error('Error approving leave request:', error);
    res.status(400).json({ error: error.message });
  }
});

router.get('/employees/:id/leave-balance', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }

    const { leaveType } = req.query;
    if (!leaveType || typeof leaveType !== 'string') {
      return res.status(400).json({ error: 'Leave type is required' });
    }

    const balance = await hrmsService.calculateLeaveBalance(id, leaveType);
    res.json({ employeeId: id, leaveType, balance });
  } catch (error: any) {
    console.error('Error calculating leave balance:', error);
    res.status(500).json({ error: error.message });
  }
});

// Performance appraisal routes (placeholder for future implementation)
router.get('/appraisals', async (req, res) => {
  // Implementation will be added in subsequent tasks
  res.status(501).json({ error: 'Not implemented yet' });
});

router.post('/appraisals', async (req, res) => {
  // Implementation will be added in subsequent tasks
  res.status(501).json({ error: 'Not implemented yet' });
});

export { router as hrmsRoutes };
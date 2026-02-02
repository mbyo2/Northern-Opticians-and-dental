// Jest setup file for global test configuration
// This file runs before each test file

// Set test timeout to 10 seconds for property-based tests
jest.setTimeout(10000);

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/test_db';
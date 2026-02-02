// Basic test to verify Jest and fast-check setup
import * as fc from 'fast-check';

describe('Testing Framework Setup', () => {
  test('Jest is working correctly', () => {
    expect(1 + 1).toBe(2);
  });

  test('fast-check property-based testing is working', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        return a + b === b + a; // Commutative property of addition
      }),
      { numRuns: 100 }
    );
  });

  test('TypeScript interfaces are properly defined', () => {
    // Test that we can import types from our modules
    const hrmsTypes = require('../hrms/types');
    const salesTypes = require('../sales-marketing/types');
    const accountingTypes = require('../enhanced-accounting/types');
    const posTypes = require('../pos/types');

    expect(hrmsTypes).toBeDefined();
    expect(salesTypes).toBeDefined();
    expect(accountingTypes).toBeDefined();
    expect(posTypes).toBeDefined();
  });
});
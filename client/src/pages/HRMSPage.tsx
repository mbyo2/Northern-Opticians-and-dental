// HRMS Page - Human Resource Management System
import React from 'react';

export default function HRMSPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Human Resource Management</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Employee Management</h2>
          <p className="text-gray-600">Manage employee records, contracts, and personal information.</p>
          {/* Implementation will be added in subsequent tasks */}
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Leave Management</h2>
          <p className="text-gray-600">Handle leave requests, approvals, and balance tracking.</p>
          {/* Implementation will be added in subsequent tasks */}
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Performance Appraisals</h2>
          <p className="text-gray-600">Conduct performance reviews and goal tracking.</p>
          {/* Implementation will be added in subsequent tasks */}
        </div>
      </div>
    </div>
  );
}
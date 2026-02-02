// Enhanced Accounting Types and Interfaces

export interface ARInvoice {
  id: number;
  invoiceId: number;
  dueDate: Date;
  amountDue: number;
  amountPaid: number;
  status: 'outstanding' | 'overdue' | 'paid' | 'partial';
  lastReminderSent?: Date;
}

export interface APBill {
  id: number;
  billNumber: string;
  supplierId: number;
  billDate: Date;
  dueDate: Date;
  amount: number;
  amountPaid: number;
  status: 'pending' | 'approved' | 'paid' | 'overdue';
}

export interface AccountsReceivable {
  customerId: number;
  invoices: ARInvoice[];
  totalOutstanding: number;
  creditLimit: number;
  paymentTerms: string;
  agingBuckets: {
    current: number;
    days30: number;
    days60: number;
    days90: number;
    over90: number;
  };
}

export interface AccountsPayable {
  supplierId: number;
  bills: APBill[];
  totalOwed: number;
  paymentTerms: string;
  nextPaymentDue: Date;
  agingBuckets: {
    current: number;
    days30: number;
    days60: number;
    days90: number;
    over90: number;
  };
}

export interface GeneralLedgerEntry {
  id: number;
  date: Date;
  accountId: number;
  description: string;
  debit: number;
  credit: number;
  referenceType: string;
  referenceId: number;
  reconciled: boolean;
  createdBy: number;
}

export interface TrialBalance {
  accountId: number;
  accountCode: string;
  accountName: string;
  accountType: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  debitBalance: number;
  creditBalance: number;
  netBalance: number;
}

export interface Supplier {
  id: number;
  supplierCode: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  paymentTerms: string;
  taxNumber?: string;
  bankDetails?: {
    bankName: string;
    accountNumber: string;
    branchCode?: string;
  };
  status: 'active' | 'inactive';
}

export interface PurchaseOrder {
  id: number;
  poNumber: string;
  supplierId: number;
  orderDate: Date;
  expectedDeliveryDate?: Date;
  totalAmount: number;
  status: 'draft' | 'sent' | 'acknowledged' | 'delivered' | 'invoiced' | 'completed';
  createdBy: number;
  approvedBy?: number;
}
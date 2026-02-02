// POS Types and Interfaces

export interface POSItem {
  catalogId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  discountAmount: number;
  taxAmount: number;
}

export interface Payment {
  id: string;
  method: 'cash' | 'card' | 'mobile_money' | 'insurance';
  amount: number;
  reference?: string;
  status: 'pending' | 'completed' | 'failed';
  processedAt?: Date;
}

export interface POSTransaction {
  id: number;
  transactionNumber: string;
  customerId?: number;
  items: POSItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  payments: Payment[];
  status: 'pending' | 'completed' | 'voided' | 'refunded';
  cashierId: number;
  locationId: string;
  timestamp: Date;
}

export interface CashMovement {
  id: string;
  type: 'cash_in' | 'cash_out' | 'float_adjustment';
  amount: number;
  reason: string;
  reference?: string;
  timestamp: Date;
  userId: number;
}

export interface CashRegister {
  id: number;
  locationId: string;
  openingBalance: number;
  currentBalance: number;
  transactions: POSTransaction[];
  cashMovements: CashMovement[];
  status: 'open' | 'closed';
  openedBy: number;
  openedAt: Date;
  closedBy?: number;
  closedAt?: Date;
}

export interface POSReturn {
  id: number;
  originalTransactionId: number;
  items: POSItem[];
  reason: string;
  refundAmount: number;
  refundMethod: 'cash' | 'card' | 'store_credit';
  processedBy: number;
  processedAt: Date;
}

export interface POSExchange {
  id: number;
  originalTransactionId: number;
  returnedItems: POSItem[];
  newItems: POSItem[];
  priceDifference: number;
  processedBy: number;
  processedAt: Date;
}

export interface PromotionalOffer {
  id: number;
  name: string;
  type: 'percentage_discount' | 'fixed_discount' | 'buy_x_get_y' | 'bundle';
  conditions: {
    minQuantity?: number;
    minAmount?: number;
    applicableItems?: number[];
    customerType?: 'retail' | 'wholesale';
  };
  discount: {
    percentage?: number;
    fixedAmount?: number;
    freeItems?: number[];
  };
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}
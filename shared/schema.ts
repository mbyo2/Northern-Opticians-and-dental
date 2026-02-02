import { pgTable, text, serial, integer, boolean, timestamp, decimal, varchar, jsonb, date } from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === LOCATIONS ===
export const locations = pgTable("locations", {
  id: text("id").primaryKey(), // 'lusaka-main', etc.
  name: text("name").notNull(),
  address: text("address").notNull(),
  services: text("services").array().notNull(), // ['optician', 'dental']
  supportsWholesale: boolean("supports_wholesale").default(true).notNull(),
});

export const locationsRelations = relations(locations, ({ many }) => ({
  users: many(users),
}));

// === USERS ===
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique().notNull(),
  password: text("password").notNull(),
  role: text("role").notNull(), // 'super_admin', 'front_desk', 'sales', 'workshop', 'accounting', 'patient'
  locationId: text("location_id").references(() => locations.id),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  location: one(locations, {
    fields: [users.locationId],
    references: [locations.id],
  }),
  invoices: many(invoices),
}));

// === CUSTOMERS ===
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").unique().notNull(), // CUST001
  type: text("type").notNull(), // 'retail', 'wholesale'
  businessName: text("business_name"),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  preferredLocation: text("preferred_location"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const customersRelations = relations(customers, ({ many }) => ({
  invoices: many(invoices),
}));

// === CATALOG ===
export const catalog = pgTable("catalog", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(), // 'eye_product', 'eye_service', 'dental_service'
  costPrice: decimal("cost_price").notNull(),
  sellPrice: decimal("sell_price").notNull(),
  wholesalePrice: decimal("wholesale_price"),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  vatRate: decimal("vat_rate").default("0").notNull(),
  allowedLocations: text("allowed_locations").array(),
  isWholesale: boolean("is_wholesale").default(false),
  isBackInventory: boolean("is_back_inventory").default(false).notNull(),
});

// === INVOICES / WORKFLOWS ===
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").unique().notNull(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  locationId: text("location_id").references(() => locations.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(), // Created by
  status: text("status").notNull(), // 'quotation', 'draft', 'pending_optician', 'pending_dentist', 'pending_sales', 'pending_workshop', 'completed', 'paid'
  targetDepartment: text("target_department"), // 'optician', 'dental', 'workshop', 'direct_sale'
  totalAmount: decimal("total_amount").notNull(),
  vatAmount: decimal("vat_amount").notNull(),
  paymentMethod: text("payment_method"), // 'cash', 'mobile_money', 'card', 'insurance'
  insuranceType: text("insurance_type"),
  insuranceNumber: text("insurance_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  customer: one(customers, {
    fields: [invoices.customerId],
    references: [customers.id],
  }),
  user: one(users, {
    fields: [invoices.userId],
    references: [users.id],
  }),
  items: many(invoiceItems),
}));

// === INVOICE ITEMS ===
export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").references(() => invoices.id).notNull(),
  catalogId: integer("catalog_id").references(() => catalog.id).notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price").notNull(),
  total: decimal("total").notNull(),
});

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
  catalogItem: one(catalog, {
    fields: [invoiceItems.catalogId],
    references: [catalog.id],
  }),
}));

// === CONTACT MESSAGES ===
export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  department: text("department").notNull().default("general"), // 'general', 'optician', 'dental'
  locationId: text("location_id").references(() => locations.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// === ACCOUNTING: EXPENSES ===
export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  amount: decimal("amount").notNull(),
  category: text("category").notNull(), // 'utilities', 'rent', 'salaries', 'inventory', 'other'
  locationId: text("location_id").references(() => locations.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  date: timestamp("date").defaultNow().notNull(),
  status: text("status").notNull(), // 'pending', 'approved', 'paid'
});

// === ACCOUNTING: PAYMENTS ===
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").references(() => invoices.id),
  expenseId: integer("expense_id").references(() => expenses.id),
  amount: decimal("amount").notNull(),
  method: text("method").notNull(), // 'cash', 'bank_transfer', 'check', 'mobile_money'
  reference: text("reference"),
  date: timestamp("date").defaultNow().notNull(),
});

// === AUDIT LOGS ===
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(), // 'invoice', 'customer', 'catalog', etc.
  entityId: integer("entity_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// === ACCOUNTING: CHART OF ACCOUNTS ===
export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  code: text("code").unique().notNull(), // e.g., '1010', '2010'
  name: text("name").notNull(),
  type: text("type").notNull(), // 'asset', 'liability', 'equity', 'revenue', 'expense'
  parentAccountId: integer("parent_account_id"),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  parent: one(accounts, {
    fields: [accounts.parentAccountId],
    references: [accounts.id],
    relationName: "parentChild",
  }),
  children: many(accounts, { relationName: "parentChild" }),
  transactions: many(ledgerEntries),
}));

// === ACCOUNTING: LEDGER ENTRIES (Double Entry) ===
export const ledgerEntries = pgTable("ledger_entries", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => accounts.id).notNull(),
  description: text("description").notNull(),
  debit: decimal("debit").notNull().default("0"),
  credit: decimal("credit").notNull().default("0"),
  referenceType: text("reference_type"), // 'invoice', 'expense', 'payment', 'manual'
  referenceId: integer("reference_id"),
  date: timestamp("date").defaultNow().notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  locationId: text("location_id").references(() => locations.id).notNull(),
});

export const ledgerEntriesRelations = relations(ledgerEntries, ({ one }) => ({
  account: one(accounts, {
    fields: [ledgerEntries.accountId],
    references: [accounts.id],
  }),
  user: one(users, {
    fields: [ledgerEntries.userId],
    references: [users.id],
  }),
}));

// === BANK RECONCILIATION ===
export const bankStatements = pgTable("bank_statements", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => accounts.id).notNull(),
  statementDate: timestamp("statement_date").notNull(),
  openingBalance: decimal("opening_balance").notNull(),
  closingBalance: decimal("closing_balance").notNull(),
  status: text("status").notNull().default("pending"), // 'pending', 'completed'
  createdAt: timestamp("created_at").defaultNow(),
});

export const bankStatementLines = pgTable("bank_statement_lines", {
  id: serial("id").primaryKey(),
  statementId: integer("statement_id").references(() => bankStatements.id).notNull(),
  date: timestamp("date").notNull(),
  description: text("description").notNull(),
  amount: decimal("amount").notNull(),
  isReconciled: boolean("is_reconciled").default(false).notNull(),
  ledgerEntryId: integer("ledger_entry_id").references(() => ledgerEntries.id),
});

// === PAYROLL ===
export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  position: text("position").notNull(),
  nrc: text("nrc").notNull(),
  basicSalary: decimal("basic_salary").notNull(),
  bankName: text("bank_name"),
  accountNumber: text("account_number"),
  locationId: text("location_id").references(() => locations.id).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const payroll = pgTable("payroll", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employees.id).notNull(),
  period: text("period").notNull(), // e.g., "2026-01"
  grossPay: decimal("gross_pay").notNull(),
  napsa: decimal("napsa").notNull(),
  paye: decimal("paye").notNull(),
  sdl: decimal("sdl").notNull().default("0"),
  nhimaEmployee: decimal("nhima_employee").notNull().default("0"),
  nhimaEmployer: decimal("nhima_employer").notNull().default("0"),
  netPay: decimal("net_pay").notNull(),
  status: text("status").default("pending").notNull(), // pending, paid
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// === CLINICAL RECORDS ===
export const clinicalRecords = pgTable("clinical_records", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(), // Provider
  type: text("type").notNull(), // 'optician_note', 'dental_note', 'prescription'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const clinicalRecordsRelations = relations(clinicalRecords, ({ one }) => ({
  customer: one(customers, {
    fields: [clinicalRecords.customerId],
    references: [customers.id],
  }),
  user: one(users, {
    fields: [clinicalRecords.userId],
    references: [users.id],
  }),
}));

// === APPOINTMENTS ===
export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  locationId: text("location_id").references(() => locations.id).notNull(),
  userId: integer("user_id").references(() => users.id), // Assigned provider
  serviceType: text("service_type").notNull(), // 'optician', 'dental'
  appointmentDate: timestamp("appointment_date").notNull(),
  status: text("status").notNull().default("scheduled"), // 'scheduled', 'completed', 'cancelled'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  customer: one(customers, {
    fields: [appointments.customerId],
    references: [customers.id],
  }),
  location: one(locations, {
    fields: [appointments.locationId],
    references: [locations.id],
  }),
  user: one(users, {
    fields: [appointments.userId],
    references: [users.id],
  }),
}));

// === ENHANCED HRMS TABLES ===

// Enhanced employees table (replacing the basic one)
export const enhancedEmployees = pgTable("enhanced_employees", {
  id: serial("id").primaryKey(),
  employeeId: varchar("employee_id", { length: 20 }).unique().notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  nrc: varchar("nrc", { length: 20 }).unique().notNull(),
  dateOfBirth: date("date_of_birth"),
  gender: varchar("gender", { length: 10 }),
  maritalStatus: varchar("marital_status", { length: 20 }),
  address: text("address"),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 100 }),
  emergencyContact: jsonb("emergency_contact"),
  position: varchar("position", { length: 100 }).notNull(),
  department: varchar("department", { length: 50 }),
  locationId: text("location_id").references(() => locations.id),
  hireDate: date("hire_date").notNull(),
  contractType: varchar("contract_type", { length: 20 }).default("permanent"),
  basicSalary: decimal("basic_salary", { precision: 10, scale: 2 }).notNull(),
  allowances: jsonb("allowances").default("[]"),
  bankDetails: jsonb("bank_details"),
  status: varchar("status", { length: 20 }).default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Leave types configuration
export const leaveTypes = pgTable("leave_types", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull(),
  daysPerYear: integer("days_per_year").notNull(),
  carryForwardDays: integer("carry_forward_days").default(0),
  isPaid: boolean("is_paid").default(true),
  requiresMedicalCertificate: boolean("requires_medical_certificate").default(false),
  isActive: boolean("is_active").default(true),
});

// Leave requests
export const leaveRequests = pgTable("leave_requests", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => enhancedEmployees.id),
  leaveTypeId: integer("leave_type_id").references(() => leaveTypes.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  daysRequested: integer("days_requested").notNull(),
  reason: text("reason"),
  status: varchar("status", { length: 20 }).default("pending"),
  approvedBy: integer("approved_by").references(() => enhancedEmployees.id),
  approvalDate: timestamp("approval_date"),
  comments: text("comments"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Performance appraisals
export const performanceAppraisals = pgTable("performance_appraisals", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => enhancedEmployees.id),
  reviewPeriod: varchar("review_period", { length: 20 }).notNull(),
  reviewType: varchar("review_type", { length: 20 }).notNull(),
  selfAssessment: jsonb("self_assessment"),
  managerAssessment: jsonb("manager_assessment"),
  goals: jsonb("goals"),
  overallRating: decimal("overall_rating", { precision: 3, scale: 2 }),
  status: varchar("status", { length: 20 }).default("draft"),
  createdBy: integer("created_by").references(() => enhancedEmployees.id),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// === SALES & MARKETING TABLES ===

// Leads management
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  leadNumber: varchar("lead_number", { length: 20 }).unique().notNull(),
  source: varchar("source", { length: 50 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  company: varchar("company", { length: 100 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 100 }),
  address: text("address"),
  requirements: text("requirements"),
  stage: varchar("stage", { length: 20 }).default("new"),
  assignedTo: integer("assigned_to").references(() => users.id),
  estimatedValue: decimal("estimated_value", { precision: 10, scale: 2 }),
  probability: integer("probability").default(0),
  expectedCloseDate: date("expected_close_date"),
  convertedToCustomerId: integer("converted_to_customer_id").references(() => customers.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Marketing campaigns
export const marketingCampaigns = pgTable("marketing_campaigns", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  budget: decimal("budget", { precision: 10, scale: 2 }),
  targetAudience: text("target_audience"),
  message: text("message"),
  metrics: jsonb("metrics").default("{}"),
  status: varchar("status", { length: 20 }).default("draft"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Lead activities
export const leadActivities = pgTable("lead_activities", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id),
  activityType: varchar("activity_type", { length: 50 }).notNull(),
  description: text("description"),
  scheduledDate: timestamp("scheduled_date"),
  completedDate: timestamp("completed_date"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// === ENHANCED ACCOUNTING TABLES ===

// Suppliers management
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  supplierCode: varchar("supplier_code", { length: 20 }).unique().notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  contactPerson: varchar("contact_person", { length: 100 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 100 }),
  address: text("address"),
  paymentTerms: varchar("payment_terms", { length: 50 }),
  taxNumber: varchar("tax_number", { length: 50 }),
  bankDetails: jsonb("bank_details"),
  status: varchar("status", { length: 20 }).default("active"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Purchase orders
export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  poNumber: varchar("po_number", { length: 20 }).unique().notNull(),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  orderDate: date("order_date").notNull(),
  expectedDeliveryDate: date("expected_delivery_date"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).default("draft"),
  createdBy: integer("created_by").references(() => users.id),
  approvedBy: integer("approved_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Accounts receivable
export const arInvoices = pgTable("ar_invoices", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").references(() => invoices.id),
  dueDate: date("due_date").notNull(),
  amountDue: decimal("amount_due", { precision: 10, scale: 2 }).notNull(),
  amountPaid: decimal("amount_paid", { precision: 10, scale: 2 }).default("0"),
  status: varchar("status", { length: 20 }).default("outstanding"),
  lastReminderSent: timestamp("last_reminder_sent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Accounts payable
export const apBills = pgTable("ap_bills", {
  id: serial("id").primaryKey(),
  billNumber: varchar("bill_number", { length: 50 }).notNull(),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  billDate: date("bill_date").notNull(),
  dueDate: date("due_date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  amountPaid: decimal("amount_paid", { precision: 10, scale: 2 }).default("0"),
  status: varchar("status", { length: 20 }).default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === POS TABLES ===

// POS transactions
export const posTransactions = pgTable("pos_transactions", {
  id: serial("id").primaryKey(),
  transactionNumber: varchar("transaction_number", { length: 20 }).unique().notNull(),
  customerId: integer("customer_id").references(() => customers.id),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).default("0"),
  discountAmount: decimal("discount_amount", { precision: 10, scale: 2 }).default("0"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).default("completed"),
  cashierId: integer("cashier_id").references(() => users.id),
  locationId: text("location_id").references(() => locations.id),
  registerId: integer("register_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// POS transaction items
export const posTransactionItems = pgTable("pos_transaction_items", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id").references(() => posTransactions.id),
  catalogId: integer("catalog_id").references(() => catalog.id),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  discountAmount: decimal("discount_amount", { precision: 10, scale: 2 }).default("0"),
});

// Cash register management
export const cashRegisters = pgTable("cash_registers", {
  id: serial("id").primaryKey(),
  registerNumber: varchar("register_number", { length: 20 }).notNull(),
  locationId: text("location_id").references(() => locations.id),
  openingBalance: decimal("opening_balance", { precision: 10, scale: 2 }).notNull(),
  currentBalance: decimal("current_balance", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).default("closed"),
  openedBy: integer("opened_by").references(() => users.id),
  openedAt: timestamp("opened_at"),
  closedBy: integer("closed_by").references(() => users.id),
  closedAt: timestamp("closed_at"),
});

// === NOTIFICATION SYSTEM TABLES ===

// Notification templates
export const notificationTemplates = pgTable("notification_templates", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // email, sms, push
  subject: varchar("subject", { length: 200 }),
  body: text("body").notNull(),
  variables: jsonb("variables").default("[]"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notification queue
export const notificationQueue = pgTable("notification_queue", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => notificationTemplates.id),
  recipientType: varchar("recipient_type", { length: 20 }).notNull(), // user, customer, employee
  recipientId: integer("recipient_id").notNull(),
  recipientContact: varchar("recipient_contact", { length: 100 }).notNull(),
  subject: varchar("subject", { length: 200 }),
  body: text("body").notNull(),
  status: varchar("status", { length: 20 }).default("pending"),
  scheduledAt: timestamp("scheduled_at").defaultNow(),
  sentAt: timestamp("sent_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === ZOD SCHEMAS ===
export const insertLocationSchema = createInsertSchema(locations);
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertCatalogSchema = createInsertSchema(catalog).omit({ id: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, invoiceNumber: true, createdAt: true });
export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({ id: true });
export const insertContactMessageSchema = createInsertSchema(contactMessages).omit({ id: true, createdAt: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, date: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, date: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertAccountSchema = createInsertSchema(accounts).omit({ id: true, createdAt: true });
export const insertLedgerEntrySchema = createInsertSchema(ledgerEntries).omit({ id: true, date: true });
export const insertBankStatementSchema = createInsertSchema(bankStatements).omit({ id: true, createdAt: true });
export const insertBankStatementLineSchema = createInsertSchema(bankStatementLines).omit({ id: true });
export const insertEmployeeSchema = createInsertSchema(employees).omit({ id: true, createdAt: true });
export const insertPayrollSchema = createInsertSchema(payroll).omit({ id: true, createdAt: true });
export const insertClinicalRecordSchema = createInsertSchema(clinicalRecords).omit({ id: true, createdAt: true });
export const insertAppointmentSchema = createInsertSchema(appointments).omit({ id: true, createdAt: true });

// Enhanced schemas for new tables
export const insertEnhancedEmployeeSchema = createInsertSchema(enhancedEmployees).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLeaveTypeSchema = createInsertSchema(leaveTypes).omit({ id: true });
export const insertLeaveRequestSchema = createInsertSchema(leaveRequests).omit({ id: true, createdAt: true });
export const insertPerformanceAppraisalSchema = createInsertSchema(performanceAppraisals).omit({ id: true, createdAt: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMarketingCampaignSchema = createInsertSchema(marketingCampaigns).omit({ id: true, createdAt: true });
export const insertLeadActivitySchema = createInsertSchema(leadActivities).omit({ id: true, createdAt: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true, createdAt: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, createdAt: true });
export const insertARInvoiceSchema = createInsertSchema(arInvoices).omit({ id: true, createdAt: true });
export const insertAPBillSchema = createInsertSchema(apBills).omit({ id: true, createdAt: true });
export const insertPOSTransactionSchema = createInsertSchema(posTransactions).omit({ id: true, createdAt: true });
export const insertPOSTransactionItemSchema = createInsertSchema(posTransactionItems).omit({ id: true });
export const insertCashRegisterSchema = createInsertSchema(cashRegisters).omit({ id: true });
export const insertNotificationTemplateSchema = createInsertSchema(notificationTemplates).omit({ id: true, createdAt: true });
export const insertNotificationQueueSchema = createInsertSchema(notificationQueue).omit({ id: true, createdAt: true });

// === TYPES ===
export type Location = typeof locations.$inferSelect;
export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type CatalogItem = typeof catalog.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type LedgerEntry = typeof ledgerEntries.$inferSelect;
export type BankStatement = typeof bankStatements.$inferSelect;
export type BankStatementLine = typeof bankStatementLines.$inferSelect;
export type Employee = typeof employees.$inferSelect;
export type Payroll = typeof payroll.$inferSelect;
export type ClinicalRecord = typeof clinicalRecords.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;

// Enhanced types for new tables
export type EnhancedEmployee = typeof enhancedEmployees.$inferSelect;
export type LeaveType = typeof leaveTypes.$inferSelect;
export type LeaveRequest = typeof leaveRequests.$inferSelect;
export type PerformanceAppraisal = typeof performanceAppraisals.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type MarketingCampaign = typeof marketingCampaigns.$inferSelect;
export type LeadActivity = typeof leadActivities.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type ARInvoice = typeof arInvoices.$inferSelect;
export type APBill = typeof apBills.$inferSelect;
export type POSTransaction = typeof posTransactions.$inferSelect;
export type POSTransactionItem = typeof posTransactionItems.$inferSelect;
export type CashRegister = typeof cashRegisters.$inferSelect;
export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type NotificationQueue = typeof notificationQueue.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type InsertCatalog = z.infer<typeof insertCatalogSchema>;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;
export type InsertContactMessage = z.infer<typeof insertContactMessageSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type InsertLedgerEntry = z.infer<typeof insertLedgerEntrySchema>;
export type InsertBankStatement = z.infer<typeof insertBankStatementSchema>;
export type InsertBankStatementLine = z.infer<typeof insertBankStatementLineSchema>;
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type InsertPayroll = z.infer<typeof insertPayrollSchema>;
export type InsertClinicalRecord = z.infer<typeof insertClinicalRecordSchema>;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;

// Enhanced insert types for new tables
export type InsertEnhancedEmployee = z.infer<typeof insertEnhancedEmployeeSchema>;
export type InsertLeaveType = z.infer<typeof insertLeaveTypeSchema>;
export type InsertLeaveRequest = z.infer<typeof insertLeaveRequestSchema>;
export type InsertPerformanceAppraisal = z.infer<typeof insertPerformanceAppraisalSchema>;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type InsertMarketingCampaign = z.infer<typeof insertMarketingCampaignSchema>;
export type InsertLeadActivity = z.infer<typeof insertLeadActivitySchema>;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type InsertARInvoice = z.infer<typeof insertARInvoiceSchema>;
export type InsertAPBill = z.infer<typeof insertAPBillSchema>;
export type InsertPOSTransaction = z.infer<typeof insertPOSTransactionSchema>;
export type InsertPOSTransactionItem = z.infer<typeof insertPOSTransactionItemSchema>;
export type InsertCashRegister = z.infer<typeof insertCashRegisterSchema>;
export type InsertNotificationTemplate = z.infer<typeof insertNotificationTemplateSchema>;
export type InsertNotificationQueue = z.infer<typeof insertNotificationQueueSchema>;

export type LoginRequest = { username: string; password: string };

// Re-export InsertLocation for backward compatibility
export type InsertLocation = z.infer<typeof insertLocationSchema>;

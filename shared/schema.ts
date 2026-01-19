import { pgTable, text, serial, integer, boolean, timestamp, decimal, varchar } from "drizzle-orm/pg-core";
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

export type LoginRequest = { username: string; password: string };

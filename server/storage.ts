import {
  type User, type InsertUser,
  type Customer, type InsertCustomer,
  type CatalogItem, type InsertCatalog,
  type Invoice, type InsertInvoice,
  type InvoiceItem, type InsertInvoiceItem,
  type Location,
  type ContactMessage, type InsertContactMessage,
  type Expense, type InsertExpense,
  type Payment, type InsertPayment,
  type AuditLog, type InsertAuditLog,
  type Account, type InsertAccount,
  type LedgerEntry, type InsertLedgerEntry,
  type BankStatement, type BankStatementLine,
  type InsertBankStatement, type InsertBankStatementLine,
  type Employee, type InsertEmployee,
  type Payroll, type InsertPayroll,
  type ClinicalRecord, type InsertClinicalRecord,
  type Appointment, type InsertAppointment,
  type InsertLocation,
  users, customers, catalog, invoices, invoiceItems, locations, contactMessages,
  expenses, payments, auditLogs, accounts, ledgerEntries, bankStatements, bankStatementLines,
  employees, payroll, clinicalRecords, appointments
} from "@shared/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { db } from "./db";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer>;

  // Catalog
  getCatalog(): Promise<CatalogItem[]>;
  createCatalogItem(item: InsertCatalog): Promise<CatalogItem>;

  // Invoices
  getInvoices(filters?: { customerId?: number, locationId?: string }): Promise<(Invoice & { customer: Customer, items: (InvoiceItem & { catalogItem: CatalogItem })[] })[]>;
  createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<Invoice>;
  updateInvoiceStatus(id: number, status: string, notes?: string, userId?: number): Promise<Invoice>;
  convertQuotationToInvoice(id: number, userId?: number): Promise<Invoice>;

  // Locations
  getLocations(): Promise<Location[]>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, location: Partial<InsertLocation>): Promise<Location>;
  seedLocations(data: Location[]): Promise<void>;

  // Clinical Records
  getClinicalRecords(customerId: number): Promise<ClinicalRecord[]>;
  createClinicalRecord(record: InsertClinicalRecord): Promise<ClinicalRecord>;

  // Appointments
  getAppointments(filters?: { customerId?: number, locationId?: string }): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointmentStatus(id: number, status: string): Promise<Appointment>;

  // Contact Messages
  createContactMessage(message: InsertContactMessage): Promise<ContactMessage>;
  getContactMessages(filters?: { locationId?: string }): Promise<ContactMessage[]>;

  // Expenses
  getExpenses(): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpenseStatus(id: number, status: string): Promise<Expense>;

  // Payments
  getPayments(): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;

  // Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(): Promise<(AuditLog & { user: User })[]>;

  // Accounting: Chart of Accounts
  getAccounts(): Promise<Account[]>;
  createAccount(account: InsertAccount): Promise<Account>;

  // Accounting: Ledger Entries
  getLedgerEntries(filters?: { accountId?: number, locationId?: string }): Promise<(LedgerEntry & { account: Account })[]>;
  createLedgerEntry(entry: InsertLedgerEntry): Promise<LedgerEntry>;

  // Accounting: Bank Recon
  getBankStatements(): Promise<BankStatement[]>;
  createBankStatement(statement: InsertBankStatement, lines: InsertBankStatementLine[]): Promise<BankStatement>;

  // Payroll
  getEmployees(): Promise<Employee[]>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: number, employee: Partial<InsertEmployee>): Promise<Employee>;
  getPayroll(period?: string, locationId?: string): Promise<(Payroll & { employee: Employee })[]>;
  createPayroll(payroll: InsertPayroll, userId: number): Promise<Payroll>;
  updatePayrollStatus(id: number, status: string): Promise<Payroll>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getCustomers(filters?: { locationId?: string }): Promise<Customer[]> {
    let query = db.select().from(customers);
    if (filters?.locationId) {
      query = query.where(eq(customers.preferredLocation, filters.locationId)) as any;
    }
    return await query.orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: number, updates: Partial<InsertCustomer>): Promise<Customer> {
    const [updated] = await db.update(customers).set(updates).where(eq(customers.id, id)).returning();
    return updated;
  }

  async getCatalog(): Promise<CatalogItem[]> {
    return await db.select().from(catalog);
  }

  async createCatalogItem(item: InsertCatalog): Promise<CatalogItem> {
    const [newItem] = await db.insert(catalog).values(item).returning();
    return newItem;
  }

  async getFrontInventory(): Promise<CatalogItem[]> {
    return await db.select().from(catalog).where(eq(catalog.isBackInventory, false));
  }

  async getBackInventory(): Promise<CatalogItem[]> {
    return await db.select().from(catalog).where(eq(catalog.isBackInventory, true));
  }

  async getInvoices(filters?: { customerId?: number, locationId?: string }): Promise<(Invoice & { customer: Customer, items: (InvoiceItem & { catalogItem: CatalogItem })[] })[]> {
    let query = db.select().from(invoices);
    const conditions = [];
    if (filters?.customerId) conditions.push(eq(invoices.customerId, filters.customerId));
    if (filters?.locationId) conditions.push(eq(invoices.locationId, filters.locationId));

    if (conditions.length > 0) {
      // @ts-ignore
      query = query.where(and(...conditions));
    }
    const allInvoices = await query.orderBy(desc(invoices.createdAt));
    const results = [];
    for (const invoice of allInvoices) {
      const [customer] = await db.select().from(customers).where(eq(customers.id, invoice.customerId));
      const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoice.id));
      const itemsWithCatalog = [];
      for (const item of items) {
        const [catalogItem] = await db.select().from(catalog).where(eq(catalog.id, item.catalogId));
        itemsWithCatalog.push({ ...item, catalogItem });
      }
      results.push({ ...invoice, customer, items: itemsWithCatalog });
    }
    return results;
  }

  async createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<Invoice> {
    const count = await db.select({ count: sql<number>`count(*)` }).from(invoices);
    const invoiceNumber = `${invoice.status === 'quotation' ? 'QT' : 'INV'}-${new Date().getFullYear()}-${String(Number(count[0].count) + 1).padStart(4, '0')}`;

    const [newInvoice] = await db.insert(invoices).values({ ...invoice, invoiceNumber }).returning();
    for (const item of items) {
      await db.insert(invoiceItems).values({
        invoiceId: newInvoice.id,
        catalogId: item.catalogId,
        quantity: item.quantity,
        price: item.price.toString(),
        total: item.total.toString()
      });
    }

    await this.createAuditLog({
      userId: invoice.userId,
      action: `Created ${invoice.status}`,
      entityType: 'invoice',
      entityId: newInvoice.id,
      details: `Created new ${invoice.status} for customer ${invoice.customerId}`
    });

    // Auto-ledger for non-quotations
    if (invoice.status !== 'quotation') {
      const [arAcc] = await db.select().from(accounts).where(eq(accounts.code, "1200"));
      const [revAcc] = await db.select().from(accounts).where(eq(accounts.code, "4010"));

      if (arAcc && revAcc) {
        await this.createLedgerEntry({
          accountId: arAcc.id,
          description: `Accounts Receivable - ${invoiceNumber}`,
          debit: invoice.totalAmount.toString(),
          credit: "0",
          referenceType: "invoice",
          referenceId: newInvoice.id,
          userId: invoice.userId,
          locationId: invoice.locationId
        });

        await this.createLedgerEntry({
          accountId: revAcc.id,
          description: `Revenue - ${invoiceNumber}`,
          debit: "0",
          credit: invoice.totalAmount.toString(),
          referenceType: "invoice",
          referenceId: newInvoice.id,
          userId: invoice.userId,
          locationId: invoice.locationId
        });
      }
    }

    return newInvoice;
  }

  async convertQuotationToInvoice(id: number, userId?: number): Promise<Invoice> {
    const [quotation] = await db.select().from(invoices).where(eq(invoices.id, id));
    if (!quotation) throw new Error("Quotation not found");

    const count = await db.select({ count: sql<number>`count(*)` }).from(invoices);
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(Number(count[0].count) + 1).padStart(4, '0')}`;

    const [invoice] = await db.update(invoices)
      .set({
        status: 'draft',
        invoiceNumber,
        createdAt: new Date()
      })
      .where(eq(invoices.id, id))
      .returning();

    await this.createAuditLog({
      userId: userId || invoice.userId,
      action: 'Converted Quotation',
      entityType: 'invoice',
      entityId: invoice.id,
      details: `Converted quotation ${quotation.invoiceNumber} to invoice ${invoiceNumber}`
    });

    // Auto-ledger for converted invoice
    const [arAcc] = await db.select().from(accounts).where(eq(accounts.code, "1200"));
    const [revAcc] = await db.select().from(accounts).where(eq(accounts.code, "4010"));

    if (arAcc && revAcc) {
      await this.createLedgerEntry({
        accountId: arAcc.id,
        description: `Accounts Receivable - ${invoiceNumber}`,
        debit: invoice.totalAmount.toString(),
        credit: "0",
        referenceType: "invoice",
        referenceId: invoice.id,
        userId: invoice.userId,
        locationId: invoice.locationId
      });

      await this.createLedgerEntry({
        accountId: revAcc.id,
        description: `Revenue - ${invoiceNumber}`,
        debit: "0",
        credit: invoice.totalAmount.toString(),
        referenceType: "invoice",
        referenceId: invoice.id,
        userId: invoice.userId,
        locationId: invoice.locationId
      });
    }

    return invoice;
  }

  async updateInvoiceStatus(id: number, status: string, notes?: string, userId?: number): Promise<Invoice> {
    const [oldInvoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    const [updated] = await db.update(invoices).set({ status }).where(eq(invoices.id, id)).returning();

    // Logic for inventory and payments
    if (status === 'pending_workshop') {
      const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
      for (const item of items) {
        const [product] = await db.select().from(catalog).where(eq(catalog.id, item.catalogId));
        if (product && product.category === 'eye_product') {
          await db.update(catalog)
            .set({ stockQuantity: Math.max(0, product.stockQuantity - item.quantity) })
            .where(eq(catalog.id, item.catalogId));
        }
      }
    }

    if (status === 'paid') {
      const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
      await db.insert(payments).values({
        invoiceId: id,
        amount: updated.totalAmount,
        method: invoice.paymentMethod || 'cash',
        reference: invoice.insuranceNumber || null,
        date: new Date()
      });

      // Auto-ledger for payment
      const [cashAcc] = await db.select().from(accounts).where(eq(accounts.code, "1010"));
      const [arAcc] = await db.select().from(accounts).where(eq(accounts.code, "1200"));

      if (cashAcc && arAcc) {
        await this.createLedgerEntry({
          accountId: cashAcc.id,
          description: `Payment Received - ${invoice.invoiceNumber}`,
          debit: updated.totalAmount.toString(),
          credit: "0",
          referenceType: "payment",
          referenceId: id,
          userId: updated.userId,
          locationId: invoice.locationId
        });

        await this.createLedgerEntry({
          accountId: arAcc.id,
          description: `Payment Applied - ${invoice.invoiceNumber}`,
          debit: "0",
          credit: updated.totalAmount.toString(),
          referenceType: "payment",
          referenceId: id,
          userId: updated.userId,
          locationId: invoice.locationId
        });
      }
    }

    await this.createAuditLog({
      userId: userId || updated.userId,
      action: `Updated status to ${status}`,
      entityType: 'invoice',
      entityId: updated.id,
      details: `${notes ? `Notes: ${notes}. ` : ''}Status changed from ${oldInvoice.status} to ${status}`
    });

    return updated;
  }

  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations);
  }

  async seedLocations(data: Location[]): Promise<void> {
    await db.insert(locations).values(data).onConflictDoNothing();
  }

  async createContactMessage(message: InsertContactMessage): Promise<ContactMessage> {
    const [newMessage] = await db.insert(contactMessages).values(message).returning();
    return newMessage;
  }

  async getContactMessages(filters?: { locationId?: string }): Promise<ContactMessage[]> {
    let query = db.select().from(contactMessages);
    if (filters?.locationId) {
      query = query.where(eq(contactMessages.locationId, filters.locationId)) as any;
    }
    return await query.orderBy(desc(contactMessages.createdAt));
  }

  async getExpenses(): Promise<Expense[]> {
    return await db.select().from(expenses).orderBy(desc(expenses.date));
  }

  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db.insert(expenses).values(expense).returning();
    return newExpense;
  }

  async updateExpenseStatus(id: number, status: string): Promise<Expense> {
    const [updated] = await db.update(expenses).set({ status }).where(eq(expenses.id, id)).returning();
    return updated;
  }

  async getPayments(): Promise<Payment[]> {
    return await db.select().from(payments).orderBy(desc(payments.date));
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [newLog] = await db.insert(auditLogs).values(log).returning();
    return newLog;
  }

  async getAuditLogs(): Promise<(AuditLog & { user: User })[]> {
    const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt));
    const results = [];
    for (const log of logs) {
      const [user] = await db.select().from(users).where(eq(users.id, log.userId));
      results.push({ ...log, user });
    }
    return results;
  }

  // Accounting Implementations
  async getAccounts(): Promise<Account[]> {
    return await db.select().from(accounts).orderBy(accounts.code);
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const [newAccount] = await db.insert(accounts).values(account).returning();
    return newAccount;
  }

  async getLedgerEntries(filters?: { accountId?: number, locationId?: string }): Promise<(LedgerEntry & { account: Account })[]> {
    let query = db.select().from(ledgerEntries);
    if (filters?.accountId) query = query.where(eq(ledgerEntries.accountId, filters.accountId)) as any;
    if (filters?.locationId) query = query.where(eq(ledgerEntries.locationId, filters.locationId)) as any;

    const entries = await query.orderBy(desc(ledgerEntries.date));
    const results = [];
    for (const entry of entries) {
      const [account] = await db.select().from(accounts).where(eq(accounts.id, entry.accountId));
      results.push({ ...entry, account });
    }
    return results;
  }

  async createLedgerEntry(entry: InsertLedgerEntry): Promise<LedgerEntry> {
    const [newEntry] = await db.insert(ledgerEntries).values(entry).returning();
    return newEntry;
  }

  async getBankStatements(): Promise<BankStatement[]> {
    return await db.select().from(bankStatements).orderBy(desc(bankStatements.statementDate));
  }

  async createBankStatement(statement: InsertBankStatement, lines: InsertBankStatementLine[]): Promise<BankStatement> {
    const [newStatement] = await db.insert(bankStatements).values(statement).returning();
    for (const line of lines) {
      await db.insert(bankStatementLines).values({ ...line, statementId: newStatement.id });
    }
    return newStatement;
  }

  // Payroll Implementations
  async getEmployees(filters?: { locationId?: string }): Promise<Employee[]> {
    let query = db.select().from(employees);
    if (filters?.locationId) {
      query = query.where(eq(employees.locationId, filters.locationId)) as any;
    }
    return await query.orderBy(employees.name);
  }

  async createEmployee(employee: InsertEmployee): Promise<Employee> {
    const [newEmployee] = await db.insert(employees).values(employee).returning();
    return newEmployee;
  }

  async updateEmployee(id: number, updates: Partial<InsertEmployee>): Promise<Employee> {
    const [updated] = await db.update(employees).set(updates).where(eq(employees.id, id)).returning();
    return updated;
  }

  async getPayroll(period?: string, locationId?: string): Promise<(Payroll & { employee: Employee })[]> {
    let query = db.select().from(payroll);
    if (period) query = query.where(eq(payroll.period, period)) as any;

    const records = await query.orderBy(desc(payroll.createdAt));
    const results = [];
    for (const record of records) {
      const [employee] = await db.select().from(employees).where(eq(employees.id, record.employeeId));
      if (locationId && employee?.locationId !== locationId) continue;
      results.push({ ...record, employee });
    }
    return results;
  }

  async createPayroll(data: InsertPayroll, userId: number): Promise<Payroll> {
    const [newPayroll] = await db.insert(payroll).values(data).returning();

    // Auto-ledger for payroll
    const [expenseAcc] = await db.select().from(accounts).where(eq(accounts.code, "5010")); // Salaries Expense
    const [cashAcc] = await db.select().from(accounts).where(eq(accounts.code, "1010")); // Cash/Bank

    if (expenseAcc && cashAcc) {
      const [employee] = await db.select().from(employees).where(eq(employees.id, data.employeeId));

      // 1. Gross Salary Expense
      await this.createLedgerEntry({
        accountId: expenseAcc.id,
        description: `Salary Payment - ${employee?.name} (${data.period})`,
        debit: data.grossPay.toString(),
        credit: "0",
        referenceType: "manual",
        userId: userId,
        locationId: employee?.locationId || "lusaka-main"
      });

      // 2. SDL Employer Expense (0.5%)
      await this.createLedgerEntry({
        accountId: expenseAcc.id,
        description: `SDL Employer Contribution - ${employee?.name} (${data.period})`,
        debit: (data.sdl || "0").toString(),
        credit: "0",
        referenceType: "manual",
        userId: userId,
        locationId: employee?.locationId || "lusaka-main"
      });

      // 3. NHIMA Employer Expense (1%)
      await this.createLedgerEntry({
        accountId: expenseAcc.id,
        description: `NHIMA Employer Contribution - ${employee?.name} (${data.period})`,
        debit: (data.nhimaEmployer || "0").toString(),
        credit: "0",
        referenceType: "manual",
        userId: userId,
        locationId: employee?.locationId || "lusaka-main"
      });

      // 4. Net Pay Credit
      await this.createLedgerEntry({
        accountId: cashAcc.id,
        description: `Salary Payment - ${employee?.name} (${data.period})`,
        debit: "0",
        credit: data.netPay.toString(),
        referenceType: "manual",
        userId: userId,
        locationId: employee?.locationId || "lusaka-main"
      });
    }

    return newPayroll;
  }

  async updatePayrollStatus(id: number, status: string): Promise<Payroll> {
    const [updated] = await db.update(payroll).set({ status, paidAt: status === 'paid' ? new Date() : null }).where(eq(payroll.id, id)).returning();
    return updated;
  }

  // Locations Implementation
  async createLocation(locationData: InsertLocation): Promise<Location> {
    const [newLocation] = await db.insert(locations).values(locationData).returning();
    return newLocation;
  }

  async updateLocation(id: string, locationData: Partial<InsertLocation>): Promise<Location> {
    const [updated] = await db.update(locations).set(locationData).where(eq(locations.id, id)).returning();
    return updated;
  }

  // Clinical Records Implementation
  async getClinicalRecords(customerId: number): Promise<ClinicalRecord[]> {
    return await db.select().from(clinicalRecords).where(eq(clinicalRecords.customerId, customerId)).orderBy(desc(clinicalRecords.createdAt));
  }

  async createClinicalRecord(recordData: InsertClinicalRecord): Promise<ClinicalRecord> {
    const [newRecord] = await db.insert(clinicalRecords).values(recordData).returning();
    return newRecord;
  }

  // Appointments Implementation
  async getAppointments(filters?: { customerId?: number, locationId?: string }): Promise<Appointment[]> {
    let query = db.select().from(appointments);
    const conditions = [];
    if (filters?.customerId) conditions.push(eq(appointments.customerId, filters.customerId));
    if (filters?.locationId) conditions.push(eq(appointments.locationId, filters.locationId));

    if (conditions.length > 0) {
      // @ts-ignore
      return await query.where(and(...conditions)).orderBy(desc(appointments.appointmentDate));
    }
    return await query.orderBy(desc(appointments.appointmentDate));
  }

  async createAppointment(appointmentData: InsertAppointment): Promise<Appointment> {
    const [newAppointment] = await db.insert(appointments).values(appointmentData).returning();
    return newAppointment;
  }

  async updateAppointmentStatus(id: number, status: string): Promise<Appointment> {
    const [updated] = await db.update(appointments).set({ status }).where(eq(appointments.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();

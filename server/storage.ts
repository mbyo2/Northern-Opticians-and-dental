import { type User, type InsertUser, type Customer, type InsertCustomer, type CatalogItem, type InsertCatalog, type Invoice, type InsertInvoice, type InvoiceItem, type InsertInvoiceItem, type Location, type ContactMessage, type InsertContactMessage, type Expense, type InsertExpense, type Payment, type InsertPayment, type AuditLog, type InsertAuditLog, type Account, type InsertAccount, type LedgerEntry, type InsertLedgerEntry, type BankStatement, type BankStatementLine, type InsertBankStatement, type InsertBankStatementLine, users, customers, catalog, invoices, invoiceItems, locations, contactMessages, expenses, payments, auditLogs, accounts, ledgerEntries, bankStatements, bankStatementLines } from "@shared/schema";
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
  getInvoices(filters?: { customerId?: number }): Promise<(Invoice & { customer: Customer, items: (InvoiceItem & { catalogItem: CatalogItem })[] })[]>;
  createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<Invoice>;
  updateInvoiceStatus(id: number, status: string, notes?: string): Promise<Invoice>;
  convertQuotationToInvoice(id: number): Promise<Invoice>;
  
  // Locations
  getLocations(): Promise<Location[]>;
  seedLocations(data: Location[]): Promise<void>;

  // Contact Messages
  createContactMessage(message: InsertContactMessage): Promise<ContactMessage>;
  getContactMessages(): Promise<ContactMessage[]>;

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

  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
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

  async getInvoices(filters?: { customerId?: number }): Promise<(Invoice & { customer: Customer, items: (InvoiceItem & { catalogItem: CatalogItem })[] })[]> {
    let query = db.select().from(invoices);
    if (filters?.customerId) {
      query = query.where(eq(invoices.customerId, filters.customerId)) as any;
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

    return newInvoice;
  }

  async convertQuotationToInvoice(id: number): Promise<Invoice> {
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
      userId: invoice.userId,
      action: 'Converted Quotation',
      entityType: 'invoice',
      entityId: invoice.id,
      details: `Converted quotation ${quotation.invoiceNumber} to invoice ${invoiceNumber}`
    });

    return invoice;
  }

  async updateInvoiceStatus(id: number, status: string, notes?: string): Promise<Invoice> {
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
    }

    await this.createAuditLog({
      userId: updated.userId, // This should ideally be the current user's ID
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

  async getContactMessages(): Promise<ContactMessage[]> {
    return await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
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
}

export const storage = new DatabaseStorage();

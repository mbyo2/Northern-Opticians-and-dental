import { type User, type InsertUser, type Customer, type InsertCustomer, type CatalogItem, type InsertCatalog, type Invoice, type InsertInvoice, type InvoiceItem, type InsertInvoiceItem, type Location, type ContactMessage, type InsertContactMessage, type Expense, type InsertExpense, type Payment, type InsertPayment, users, customers, catalog, invoices, invoiceItems, locations, contactMessages, expenses, payments } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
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
  getInvoices(): Promise<(Invoice & { customer: Customer, items: (InvoiceItem & { catalogItem: CatalogItem })[] })[]>;
  createInvoice(invoice: InsertInvoice, items: InsertInvoiceItem[]): Promise<Invoice>;
  updateInvoiceStatus(id: number, status: string): Promise<Invoice>;
  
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

  async getFrontInventory(): Promise<CatalogItem[]> {
    return await db.select().from(catalog).where(eq(catalog.isBackInventory, false));
  }

  async getBackInventory(): Promise<CatalogItem[]> {
    return await db.select().from(catalog).where(eq(catalog.isBackInventory, true));
  }

  async getFrontInventory(): Promise<CatalogItem[]> {
    return await db.select().from(catalog).where(eq(catalog.isBackInventory, false));
  }

  async getBackInventory(): Promise<CatalogItem[]> {
    return await db.select().from(catalog).where(eq(catalog.isBackInventory, true));
  }

  async createCatalogItem(item: InsertCatalog): Promise<CatalogItem> {
    const [newItem] = await db.insert(catalog).values(item).returning();
    return newItem;
  }

  async getInvoices(): Promise<(Invoice & { customer: Customer, items: (InvoiceItem & { catalogItem: CatalogItem })[] })[]> {
    const allInvoices = await db.select().from(invoices).orderBy(desc(invoices.createdAt));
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
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    for (const item of items) {
      await db.insert(invoiceItems).values({ ...item, invoiceId: newInvoice.id });
    }
    return newInvoice;
  }

  async updateInvoiceStatus(id: number, status: string): Promise<Invoice> {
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
}

export const storage = new DatabaseStorage();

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
  vatRate: decimal("vat_rate").default("0.16").notNull(),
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

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type InsertCatalog = z.infer<typeof insertCatalogSchema>;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;
export type InsertContactMessage = z.infer<typeof insertContactMessageSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

export type LoginRequest = { username: string; password: string };

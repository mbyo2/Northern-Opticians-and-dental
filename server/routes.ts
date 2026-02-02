import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { insertEmployeeSchema, insertPayrollSchema } from "@shared/schema";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePassword(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function registerRoutes(app: Express): Promise<Server> {
  // === AUTH SETUP ===
  app.use(session({
    secret: process.env.SESSION_SECRET || "northern-opticians-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: process.env.NODE_ENV === "production" }
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      if (!user) return done(null, false, { message: "Incorrect username." });

      const isValid = await comparePassword(password, user.password);
      if (!isValid) return done(null, false, { message: "Incorrect password." });

      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // === SEED DATA ===
  const existingUsers = await storage.getUserByUsername("admin");
  if (!existingUsers) {
    console.log("Seeding database...");

    // Seed Locations
    await storage.seedLocations([
      { id: 'lusaka-main', name: 'Lusaka Main Branch', address: 'Plot 123 Cairo Road', services: ['optician', 'dental', 'wholesale'], supportsWholesale: true },
      { id: 'ndola-branch', name: 'Ndola Branch', address: 'Plot 456 Ndola', services: ['optician', 'dental', 'wholesale'], supportsWholesale: true },
      { id: 'kasama-clinic', name: 'Kasama Clinic', address: 'Plot 789 Kasama', services: ['optician', 'wholesale'], supportsWholesale: true },
    ]);

    // Seed Users
    const passwordHash = await hashPassword("password123");

    await storage.createUser({ username: "admin", password: passwordHash, role: "super_admin", locationId: "lusaka-main", name: "Super Admin" });
    await storage.createUser({ username: "desk", password: passwordHash, role: "front_desk", locationId: "lusaka-main", name: "Front Desk" });
    await storage.createUser({ username: "optician", password: passwordHash, role: "sales", locationId: "lusaka-main", name: "Optician User" });
    await storage.createUser({ username: "dentist", password: passwordHash, role: "sales", locationId: "lusaka-main", name: "Dentist User" });
    await storage.createUser({ username: "sales", password: passwordHash, role: "sales", locationId: "lusaka-main", name: "Sales User" });
    await storage.createUser({ username: "workshop", password: passwordHash, role: "workshop", locationId: "lusaka-main", name: "Workshop User" });
    await storage.createUser({ username: "accounts", password: passwordHash, role: "accounting", locationId: "lusaka-main", name: "Accounts User" });
    await storage.createUser({ username: "patient", password: passwordHash, role: "patient", locationId: "lusaka-main", name: "John Doe" });

    // Seed Catalog
    await storage.createCatalogItem({ name: "Premium Eye Frames", category: "eye_product", costPrice: "120", sellPrice: "300", wholesalePrice: "250", vatRate: "0", allowedLocations: ['lusaka-main', 'ndola-branch', 'kasama-clinic'], isWholesale: false, isBackInventory: false });
    await storage.createCatalogItem({ name: "Standard Eye Lenses", category: "eye_product", costPrice: "80", sellPrice: "200", wholesalePrice: "160", vatRate: "0", allowedLocations: ['lusaka-main', 'ndola-branch', 'kasama-clinic'], isWholesale: false, isBackInventory: false });
    await storage.createCatalogItem({ name: "Complete Eye Exam", category: "eye_service", costPrice: "0", sellPrice: "150", wholesalePrice: "120", vatRate: "0", allowedLocations: ['lusaka-main', 'ndola-branch', 'kasama-clinic'], isWholesale: false, isBackInventory: false });
    await storage.createCatalogItem({ name: "Dental Cleaning", category: "dental_service", costPrice: "0", sellPrice: "180", wholesalePrice: "140", vatRate: "0", allowedLocations: ['lusaka-main', 'ndola-branch'], isWholesale: false, isBackInventory: false });
    await storage.createCatalogItem({ name: "Bulk Eye Frames (50+)", category: "eye_product", costPrice: "100", sellPrice: "250", wholesalePrice: "200", vatRate: "0", allowedLocations: ['lusaka-main', 'ndola-branch', 'kasama-clinic'], isWholesale: true, isBackInventory: false });

    // Seed Accounting
    const cashAcc = await storage.createAccount({ code: "1010", name: "Cash on Hand", type: "asset", description: "Cash in clinic registers", isActive: true });
    const salesAcc = await storage.createAccount({ code: "4010", name: "Service Revenue", type: "revenue", description: "Income from dental and optician services", isActive: true });
    const arAcc = await storage.createAccount({ code: "1200", name: "Accounts Receivable", type: "asset", description: "Money owed by patients", isActive: true });
    const salaryAcc = await storage.createAccount({ code: "5010", name: "Salaries Expense", type: "expense", description: "Employee salaries and benefits", isActive: true });

    await storage.createLedgerEntry({ accountId: cashAcc.id, description: "Initial balance", debit: "1000", credit: "0", userId: 1, locationId: "lusaka-main" });

    // Seed Customer
    await storage.createCustomer({ customerId: "CUST001", type: "retail", firstName: "John", lastName: "Doe", phone: "0977000000", email: "patient1@example.com", preferredLocation: "lusaka-main" });

    console.log("Database seeded successfully!");
  }

  // === API ROUTES ===

  // Auth
  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      res.json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Not authenticated" });
    res.json(req.user);
  });

  // Customers
  app.get(api.customers.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user.role);

    const customers = await storage.getCustomers(isGlobalRole ? {} : { locationId: user.locationId });
    res.json(customers);
  });

  app.get(api.customers.get.path, async (req, res) => {
    const customer = await storage.getCustomer(Number(req.params.id));
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  });

  app.post(api.customers.create.path, async (req, res) => {
    try {
      const input = api.customers.create.input.parse(req.body);
      const customer = await storage.createCustomer(input);
      res.status(201).json(customer);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  // Catalog
  app.get(api.catalog.list.path, async (req, res) => {
    const items = await storage.getCatalog();
    res.json(items);
  });

  app.post(api.catalog.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.status(403).json({ message: "Forbidden" });

    try {
      const input = api.catalog.create.input.parse(req.body);
      const item = await storage.createCatalogItem(input);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create catalog item" });
    }
  });

  // Invoices
  app.get(api.invoices.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user.role);

    const invoices = await storage.getInvoices(isGlobalRole ? {} : { locationId: user.locationId });
    res.json(invoices);
  });

  app.post(api.invoices.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const { items, ...invoiceData } = req.body;
      const user = req.user as any;

      const newInvoice = await storage.createInvoice(
        { ...invoiceData, userId: user.id },
        items
      );
      res.status(201).json(newInvoice);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to create invoice" });
    }
  });

  app.patch(api.invoices.updateStatus.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    const { status, notes } = req.body;
    const updated = await storage.updateInvoiceStatus(Number(req.params.id), status, notes, user.id);
    res.json(updated);
  });

  app.post("/api/invoices/:id/convert", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const id = parseInt(req.params.id);
    const invoice = await storage.convertQuotationToInvoice(id, user.id);
    res.json(invoice);
  });

  app.get("/api/audit-logs", async (req, res) => {
    if (!req.isAuthenticated() || (req.user as any).role !== 'super_admin') return res.sendStatus(403);
    const logs = await storage.getAuditLogs();
    res.json(logs);
  });

  // Accounting: Expenses
  app.get("/api/expenses", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const expenses = await storage.getExpenses();
    res.json(expenses);
  });

  app.post("/api/expenses", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const user = req.user as any;
      const expense = await storage.createExpense({ ...req.body, userId: user.id });
      res.status(201).json(expense);
    } catch (err) {
      res.status(500).json({ message: "Failed to create expense" });
    }
  });

  app.patch("/api/expenses/:id/status", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const updated = await storage.updateExpenseStatus(Number(req.params.id), req.body.status);
    res.json(updated);
  });

  // Accounting: Payments
  app.get("/api/payments", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const payments = await storage.getPayments();
    res.json(payments);
  });

  app.post("/api/payments", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const payment = await storage.createPayment(req.body);
      res.status(201).json(payment);
    } catch (err) {
      res.status(500).json({ message: "Failed to create payment" });
    }
  });

  app.get("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.status(403).json({ message: "Forbidden" });

    const allUsers = await storage.getUsers();
    res.json(allUsers);
  });

  app.post("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const currentUser = req.user as any;

    // RBAC: Only super_admin can create admin/super_admin
    const targetRole = req.body.role;
    if (currentUser.role === 'admin' && (targetRole === 'admin' || targetRole === 'super_admin')) {
      return res.status(403).json({ message: "Admins cannot create other Admins or Super Admins" });
    }

    if (currentUser.role !== 'super_admin' && currentUser.role !== 'admin') {
      return res.status(403).json({ message: "Forbidden" });
    }

    try {
      const passwordHash = await hashPassword(req.body.password || "password123");
      const newUser = await storage.createUser({ ...req.body, password: passwordHash });
      res.status(201).json(newUser);
    } catch (err) {
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Locations
  app.get(api.locations.list.path, async (req, res) => {
    const locs = await storage.getLocations();
    res.json(locs);
  });

  // Contact Messages
  app.post(api.contact.submit.path, async (req, res) => {
    try {
      const input = req.body; // Use raw body since we updated schema
      await storage.createContactMessage(input);
      res.status(201).json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to submit contact message" });
    }
  });

  app.get(api.contact.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;

    // Global roles see all messages
    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user.role);
    const messages = await storage.getContactMessages(isGlobalRole ? {} : { locationId: user.locationId });

    if (isGlobalRole || user.role === 'front_desk') {
      return res.json(messages);
    }

    const filtered = messages.filter(msg => {
      if (user.role === 'sales') return msg.department === 'optician' || msg.department === 'dental';
      if (user.role === 'workshop') return msg.department === 'workshop';
      return msg.department === 'general';
    });

    res.json(filtered);
  });

  // Clinical Records API
  app.get("/api/clinical-records/:customerId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const records = await storage.getClinicalRecords(Number(req.params.customerId));
    res.json(records);
  });

  app.post("/api/clinical-records", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const record = await storage.createClinicalRecord({ ...req.body, userId: user.id });
    res.status(201).json(record);
  });

  // Appointments API
  app.get("/api/appointments", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { customerId, locationId } = req.query;
    const appointments = await storage.getAppointments({
      customerId: customerId ? Number(customerId) : undefined,
      locationId: locationId as string
    });
    res.json(appointments);
  });

  app.post("/api/appointments", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const appointment = await storage.createAppointment(req.body);
    res.status(201).json(appointment);
  });

  app.patch("/api/appointments/:id/status", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const appointment = await storage.updateAppointmentStatus(Number(req.params.id), req.body.status);
    res.json(appointment);
  });

  // Locations Management API
  app.post("/api/locations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const location = await storage.createLocation(req.body);
    res.status(201).json(location);
  });

  app.patch("/api/locations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const location = await storage.updateLocation(req.params.id, req.body);
    res.json(location);
  });

  // Accounting API
  app.get("/api/accounts", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const accounts = await storage.getAccounts();
    res.json(accounts);
  });

  app.post("/api/accounts", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const account = await storage.createAccount(req.body);
    res.status(201).json(account);
  });

  app.get("/api/ledger", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user.role);

    const { accountId, locationId } = req.query;
    const entries = await storage.getLedgerEntries({
      accountId: accountId ? Number(accountId) : undefined,
      locationId: isGlobalRole ? (locationId as string) : user.locationId
    });
    res.json(entries);
  });

  app.post("/api/ledger", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const entry = await storage.createLedgerEntry({
      ...req.body,
      userId: user.id,
      locationId: user.locationId
    });
    res.status(201).json(entry);
  });

  app.get("/api/bank-statements", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const statements = await storage.getBankStatements();
    res.json(statements);
  });

  // Payroll API
  app.get("/api/employees", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user.role);

    const employees = await storage.getEmployees(isGlobalRole ? {} : { locationId: user.locationId });
    res.json(employees);
  });

  app.post("/api/employees", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const data = insertEmployeeSchema.parse(req.body);
    const employee = await storage.createEmployee(data);
    res.status(201).json(employee);
  });

  app.patch("/api/employees/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const employee = await storage.updateEmployee(Number(req.params.id), req.body);
    res.json(employee);
  });

  app.get("/api/payroll", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user.role);
    const records = await storage.getPayroll(
      req.query.period as string,
      isGlobalRole ? undefined : user.locationId
    );
    res.json(records);
  });

  app.post("/api/payroll", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const data = insertPayrollSchema.parse(req.body);
    const record = await storage.createPayroll(data, user.id);
    res.status(201).json(record);
  });

  app.patch("/api/payroll/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    if (user.role !== 'super_admin' && user.role !== 'admin') return res.sendStatus(403);
    const record = await storage.updatePayrollStatus(Number(req.params.id), req.body.status);
    res.json(record);
  });

  // Enhanced HRMS Routes
  const { hrmsRoutes } = await import('./modules/hrms');
  app.use('/api/hrms', hrmsRoutes);

  const httpServer = createServer(app);
  return httpServer;
}

import { z } from 'zod';
import { 
  insertUserSchema, 
  insertCustomerSchema, 
  insertCatalogSchema, 
  insertInvoiceSchema,
  insertInvoiceItemSchema,
  insertContactMessageSchema,
  users,
  customers,
  catalog,
  invoices,
  invoiceItems,
  locations,
  contactMessages
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// Extended schemas
const invoiceWithItemsSchema = insertInvoiceSchema.extend({
  items: z.array(z.object({
    catalogId: z.number(),
    quantity: z.number(),
    price: z.coerce.number(),
    total: z.coerce.number(),
  }))
});

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  users: {
    list: {
      method: 'GET' as const,
      path: '/api/users',
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
  },
  customers: {
    list: {
      method: 'GET' as const,
      path: '/api/customers',
      input: z.object({ search: z.string().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof customers.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/customers/:id',
      responses: {
        200: z.custom<typeof customers.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/customers',
      input: insertCustomerSchema,
      responses: {
        201: z.custom<typeof customers.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/customers/:id',
      input: insertCustomerSchema.partial(),
      responses: {
        200: z.custom<typeof customers.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    }
  },
  catalog: {
    list: {
      method: 'GET' as const,
      path: '/api/catalog',
      responses: {
        200: z.array(z.custom<typeof catalog.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/catalog',
      input: insertCatalogSchema,
      responses: {
        201: z.custom<typeof catalog.$inferSelect>(),
      },
    }
  },
  invoices: {
    list: {
      method: 'GET' as const,
      path: '/api/invoices',
      input: z.object({ status: z.string().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof invoices.$inferSelect & { customer: typeof customers.$inferSelect, items: typeof invoiceItems.$inferSelect[] }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/invoices',
      input: invoiceWithItemsSchema,
      responses: {
        201: z.custom<typeof invoices.$inferSelect>(),
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/invoices/:id/status',
      input: z.object({ status: z.string() }),
      responses: {
        200: z.custom<typeof invoices.$inferSelect>(),
      },
    }
  },
  locations: {
    list: {
      method: 'GET' as const,
      path: '/api/locations',
      responses: {
        200: z.array(z.custom<typeof locations.$inferSelect>()),
      }
    }
  },
  contact: {
    submit: {
      method: 'POST' as const,
      path: '/api/contact',
      input: insertContactMessageSchema,
      responses: {
        201: z.object({ success: z.boolean() }),
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/contact',
      responses: {
        200: z.array(z.custom<typeof contactMessages.$inferSelect>()),
        403: z.object({ message: z.string() }),
        401: errorSchemas.unauthorized,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

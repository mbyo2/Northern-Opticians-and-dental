# Northern Opticians & Dental Services

## Overview

This is a full-stack web application for "Northern Opticians & Dental Services" - a multi-location clinic management system serving optician and dental services across Zambia. The system handles patient management, invoicing with multi-stage approval workflows, inventory/catalog management, expense tracking, and role-based access control across three clinic locations (Lusaka, Ndola, Kasama).

The application follows a client-server architecture with React frontend and Express backend, using PostgreSQL for data persistence. It implements a workflow-based invoice system where documents flow through stages: Front Desk → Sales → Workshop → Accounting.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query (React Query) for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens following Carbon Design System principles
- **Forms**: React Hook Form with Zod validation
- **Animations**: Framer Motion for page transitions

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Authentication**: Passport.js with local strategy using session-based auth
- **Sessions**: Express-session (configurable for PostgreSQL session store)
- **Password Security**: scrypt hashing with timing-safe comparison
- **API Design**: RESTful endpoints under `/api/*` prefix

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` - contains all table definitions
- **Migrations**: Drizzle Kit for schema management (`db:push` command)
- **Validation**: Drizzle-Zod for automatic schema-to-validator generation

### Key Design Patterns
- **Shared Types**: The `shared/` directory contains schema and route definitions used by both client and server, ensuring type safety across the stack
- **Role-Based Access**: User roles (super_admin, front_desk, sales, workshop, accounting, patient) control navigation visibility and API access
- **Multi-Location Support**: Locations table with service flags (optician, dental, wholesale) controls feature availability per branch
- **Invoice Workflow**: Status-based state machine (draft → pending_sales → pending_workshop → completed → paid)

### Build System
- **Development**: Vite dev server with HMR, proxied through Express
- **Production**: Vite builds client to `dist/public`, esbuild bundles server to `dist/index.cjs`
- **Path Aliases**: `@/` for client source, `@shared/` for shared code

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **connect-pg-simple**: PostgreSQL session store for production

### Third-Party Services
- No external API integrations currently implemented
- Email sending capability available via nodemailer (configured but not actively used)
- Stripe integration available in dependencies for future payment processing

### Key NPM Packages
- **drizzle-orm/drizzle-kit**: Database ORM and migration tooling
- **@tanstack/react-query**: Async state management
- **react-hook-form + @hookform/resolvers**: Form handling with Zod integration
- **date-fns**: Date formatting for invoices and appointments
- **framer-motion**: UI animations
- **lucide-react**: Icon library
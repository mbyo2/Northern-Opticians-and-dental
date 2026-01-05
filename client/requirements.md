## Packages
framer-motion | Smooth page transitions and UI animations
recharts | Financial and sales analytics charts
date-fns | Date formatting for invoices and appointments
react-hook-form | Form state management
@hookform/resolvers | Zod integration for forms

## Notes
Authentication uses /api/login and /api/user (session based)
Roles: super_admin, front_desk, sales, workshop, accounting
Invoices flow: draft -> pending_sales -> pending_workshop -> completed -> paid
Tailwind config should support 'font-display' and 'font-body'

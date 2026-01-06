# Accounting System Design Guidelines

## Design Approach
**System:** Carbon Design System (IBM) - Purpose-built for data-heavy enterprise applications with excellent financial data presentation patterns.

**Rationale:** Accounting systems require information density, clear data hierarchies, and robust table/form components. Carbon excels at professional business interfaces with strong accessibility and data visualization support.

## Typography System
- **Primary Font:** IBM Plex Sans (via Google Fonts CDN)
- **Monospace Font:** IBM Plex Mono (for financial figures, account numbers)
- **Hierarchy:**
  - Page titles: text-3xl font-semibold
  - Section headers: text-xl font-medium
  - Data labels: text-sm font-medium uppercase tracking-wide
  - Body text: text-base
  - Financial figures: text-lg font-mono font-semibold
  - Table data: text-sm font-mono

## Layout & Spacing System
**Spacing Units:** Tailwind units 2, 4, 6, 8, 12, 16 (p-4, gap-6, mb-8, etc.)

**Layout Structure:**
- Fixed sidebar: 256px (w-64) for navigation
- Main content area: Dynamic with max-w-7xl container
- Card-based sections with p-6 standard padding
- Data tables: Full-width within containers
- Form sections: max-w-3xl for optimal readability

## Core Components

### Navigation
**Sidebar (Fixed Left, 256px):**
- Company logo/name at top (h-16)
- Role indicator badge below logo
- Hierarchical menu with parent/child items
- Active state: Subtle background with left border accent
- Icon + label format using Heroicons (via CDN)
- Bottom section: User profile, settings, logout

**Top Bar (Fixed, h-16):**
- Breadcrumb navigation (left)
- Global search (center)
- Notifications + user dropdown (right)

### Dashboard Components

**Metric Cards (Grid: grid-cols-1 md:grid-cols-2 lg:grid-cols-4):**
- Large monospace numbers (text-3xl)
- Label above, change indicator below
- Trend sparkline mini-charts (optional)
- Border-left accent for categorization

**Financial Summary Tables:**
- Sticky headers with sort indicators
- Alternating row backgrounds for readability
- Right-aligned numeric columns (monospace)
- Row hover states
- Expandable rows for transaction details
- Dense spacing (py-3, px-4)

**Report Sections:**
- Tabbed interface for different report types
- Date range picker (top-right)
- Export/print actions (top-right)
- Hierarchical data with indent levels
- Subtotal/total rows with stronger visual weight

### Forms & Input Areas

**Transaction Entry:**
- Two-column layout on desktop (grid-cols-2 gap-6)
- Clear labels above inputs (not floating)
- Input groups for currency (symbol + field)
- Date pickers for all date fields
- Autocomplete dropdowns for accounts/categories
- Running balance calculator visible
- Validation messages inline

**Bulk Operations:**
- Multi-select checkboxes in tables
- Sticky action bar when items selected
- Batch actions: Delete, Export, Categorize

### Data Visualization
- Simple bar/line charts for trends (Chart.js via CDN)
- Donut charts for expense breakdowns
- Always include legends and axis labels
- Muted backgrounds, prominent data

### Modal Dialogs
- Standard widths: max-w-2xl for forms, max-w-4xl for reports
- Clear header with close button
- Action buttons right-aligned (Cancel left, Primary right)
- Overlay backdrop with backdrop-blur-sm

## Role-Specific Views

**Admin Dashboard:**
- User management table
- System activity logs
- Permission matrix
- Company settings access

**Accountant Dashboard:**
- Journal entries
- Reconciliation workflows
- Approval queues
- Report generation tools

**User Dashboard:**
- Expense submission forms
- Receipt uploads (drag-drop zone)
- Reimbursement status
- Personal financial summary

## Icons
**Library:** Heroicons (via CDN) - Clean, professional iconography
- Navigation: outline style
- Actions: solid style for primary actions
- Data tables: mini size (w-4 h-4)

## Images
**No large hero image** - This is a utility application focused on data entry and display, not marketing.

**Profile/User Images:**
- Avatar placeholders in sidebar and user dropdowns
- Company logo in sidebar header (recommend: 120px × 40px, uploaded by admin)
- Small icons for document types (PDF, Excel indicators)

## Accessibility
- All form inputs with visible labels
- Keyboard navigation for tables (arrow keys)
- Focus indicators on all interactive elements
- ARIA labels for icon-only buttons
- Screen reader friendly table structures

## Responsive Behavior
- Mobile: Collapsible sidebar (hamburger menu)
- Tablet: Maintain sidebar, adjust grid columns
- Desktop: Full layout with optimized column counts
- Tables: Horizontal scroll on mobile with sticky first column

## Key UX Patterns
- Autosave indicators for long forms
- Inline editing in tables (double-click)
- Keyboard shortcuts for common actions (displayed in tooltips)
- Toast notifications for actions (top-right)
- Loading skeletons for async data
- Empty states with actionable CTAs
# Go3Axe Task Manager (GTM)

## Overview

Go3Axe Task Manager is an internal web application for managing client projects and team collaboration. The system provides a centralized platform for managing client companies (shared across all users) and collaborative task management with assignment capabilities. Built with a modern tech stack featuring React, Express, and PostgreSQL, the application emphasizes real-time collaboration through WebSocket integration and a dark-mode focused user interface with emerald green accents.

## Product Phases Completed

### Phase 1: Basic Task Management ✅
- FR01: Automatic user authentication with session-based system
- FR02: User identification display (UID in sidebar)
- FR03: Company management (CRUD for client companies)
- FR04: Task creation with company linkage
- FR05: Task editing and deletion
- FR06: Status-based filtering (To Do, In Progress, Completed)

### Phase 2: Multi-User Collaboration ✅
- FR07: Task assignment to users with dropdown selection
- FR08: Team task visualization (all tasks viewable by all users)
- FR09: Advanced filtering (Status, Company, Assigned User)

### Phase 3: Administration and Reports ✅
- FR10: Management Dashboard with aggregated metrics (tasks by status, by user, by company)
- FR11: Safe cascading deletion (deleting a company automatically deletes all linked tasks)

### Phase 4: Usability and Productivity ✅
- FR15: Global Search with Command Palette (Cmd+K/Ctrl+K) - searches tasks and companies by title, description, tags
- FR16: Real-time Notifications and Comments
  - Comments system with user attribution and timestamps
  - Notification system with bell icon, unread badge, and real-time updates
  - WebSocket integration for instant notification delivery
  - Auto-notifications when tasks are commented
- FR17: Task Sorting with 4 options (Due Date, Created At, Title A-Z, Status)
- FR18: Tags/Categories system with suggested tags, badges display, and tag filtering

### Phase 5: Governance and Security ✅
- FR19: User Profiles
  - Profile modal with firstName, lastName, and avatar upload
  - Avatar upload with file input (2MB limit, base64 storage)
  - Real-time preview with fallback to user initials
  - Sidebar displays avatar, full name, and role badge
  - Secure profile updates (users can only update their own profiles)
- FR20: User and Team Management
  - Admin-only Users Management page (/users)
  - User cards showing avatar, name, role, and join date
  - Role management dropdown (admin can change user roles)
  - Access control: page hidden for non-admin users
- FR21: Role-Based Permissions
  - Two roles: admin and member
  - Admin-only routes protected by requireAdmin middleware
  - Dashboard metrics restricted to admins
  - Company deletion restricted to admins
  - User role management restricted to admins
  - Security: Separate schemas prevent privilege escalation (updateOwnProfileSchema vs updateUserSchema)

## Non-Functional Requirements (NFR) ✅

### NFR01 - Data Persistence ✅
- All data (Companies, Tasks, Users) persisted in PostgreSQL via Drizzle ORM
- Neon serverless PostgreSQL with connection pooling
- Type-safe database operations with schema validation

### NFR02 - Scalability ✅
- Database indices on foreign keys (userId, companyId, assignedToUserId) and status column
- Connection pooling with Neon Pool for efficient resource usage
- Optimized queries with selective JOINs and aggregations
- Horizontal scaling ready with stateless backend architecture

### NFR03 - Responsiveness ✅
- Fully responsive design using Tailwind CSS breakpoints (sm:, md:, lg:)
- Mobile-first approach with flex-wrap and grid layouts
- Shadcn Sidebar component with mobile drawer support
- Tested across mobile (320px+), tablet (768px+), and desktop (1024px+)

### NFR04 - Performance ✅
- Fast initial load with Vite build optimization and code splitting
- TanStack Query with aggressive caching (staleTime: Infinity)
- Real-time updates via WebSocket with < 500ms latency
- Selective cache invalidation for efficient data synchronization
- Database indices for query performance at scale

### NFR05 - Smooth Interactions ✅
- Custom shadcn Dialog and AlertDialog components for all confirmations
- No usage of native alert() or window.confirm() functions
- Toast notifications for feedback using shadcn Toast
- Modal-based workflows for all CRUD operations

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, using Vite as the build tool and development server.

**UI Component System**: shadcn/ui component library (New York style variant) built on Radix UI primitives, providing accessible and customizable components. The design system strictly enforces a dark mode theme with emerald-500 (verde neon) as the primary accent color throughout the application.

**Styling Approach**: Tailwind CSS with CSS variables for theming. Custom design tokens defined for backgrounds (slate-900, slate-800), text hierarchy (white, slate-300, slate-400), and the signature emerald accent color. The styling system uses elevation patterns (hover-elevate, active-elevate-2) for interactive elements.

**State Management**: TanStack Query (React Query) for server state management with custom query client configuration. Queries are set to never refetch automatically (staleTime: Infinity) to optimize performance and reduce unnecessary network calls. WebSocket integration triggers selective cache invalidation.

**Routing**: Wouter for lightweight client-side routing, supporting pages for:
- My Tasks (/) - User's personal tasks
- Team Tasks (/team-tasks) - All team tasks with advanced filters
- Dashboard (/dashboard) - Management dashboard with metrics and charts (admin only)
- Companies (/companies) - Company management
- Users (/users) - User and role management (admin only)

**Form Handling**: React Hook Form with Zod validation using @hookform/resolvers for type-safe form management.

### Backend Architecture

**Server Framework**: Express.js with TypeScript, running in ESM mode.

**Session Management**: Express-session with MemoryStore for development. Sessions persist for 30 days and automatically create users on first visit, providing seamless authentication without traditional login.

**Real-time Communication**: WebSocket server implemented using the 'ws' library, broadcasting changes to all connected clients. Events include company and task CRUD operations, triggering client-side query invalidation.

**API Design**: RESTful API structure with routes for:
- User authentication (auto-creation on session start)
- User listing (GET /api/users) for assignment dropdowns
- User profile updates (PUT /api/users/:id) - own profile only, role excluded
- User role management (PUT /api/users/:id/role) - admin only
- Company CRUD operations (shared global resource with cascading delete - admin only for deletion)
- Task CRUD operations with company and user associations
- Team task viewing (GET /api/team/tasks) for collaborative task management
- Dashboard metrics (GET /api/dashboard/metrics) - admin only
- Comments and notifications (POST /api/tasks/:id/comments, GET /api/notifications)

**Middleware Pipeline**: JSON body parsing with raw body preservation, request logging with duration tracking, session authentication on all requests, and requireAdmin middleware for admin-only endpoints.

### Database Architecture

**ORM**: Drizzle ORM with Neon serverless PostgreSQL adapter, providing type-safe database operations.

**Schema Design**:
- **Users Table**: UUID-based user records with firstName, lastName, avatar (text field for URLs or base64), role enum (admin/member), created automatically on first session
- **Companies Table**: Global shared resource with name and description, not user-scoped
- **Tasks Table**: Records with foreign keys to users (creator) and companies (with CASCADE on delete), includes status enum (todo, in_progress, completed), due dates, assigned user (nullable), tags array, and timestamps. Both the creator and assigned user can edit/delete tasks. When a company is deleted, all linked tasks are automatically deleted.
- **Comments Table**: Task comments with foreign keys to tasks and users, supports WebSocket real-time updates
- **Notifications Table**: User notifications (task_assigned, task_commented, task_status_changed) with read status and WebSocket delivery

**Performance Indices**:
- tasks.userId (for creator-based filtering)
- tasks.companyId (for company-based filtering and JOINs)
- tasks.assignedToUserId (for assignee-based filtering)
- tasks.status (for status-based filtering)

**Migration Strategy**: Drizzle Kit for schema management with migrations stored in /migrations directory.

**Connection Pooling**: Uses Neon serverless connection pool with WebSocket constructor for compatibility.

### Design System Principles

**Dark Mode Only**: Application exclusively uses dark backgrounds (slate-900, gray-900) with no light mode toggle, as specified in product requirements.

**Typography**: Inter font family from Google Fonts CDN, with clear hierarchy (2xl-3xl for page titles, xl for sections, lg for cards, monospace for user IDs).

**Spacing System**: Consistent Tailwind spacing units (2, 4, 6, 8) for padding, gaps, and margins.

**Layout Patterns**: Fixed sidebar (w-64 on desktop, full-width drawer on mobile) with flex-based main content area. Card grids use responsive columns (1 on mobile, 2 on tablet, 3 on desktop).

**Interaction Patterns**: Modal-based workflows for create/edit operations to maintain user context, avoiding full-page navigation for common actions.

## External Dependencies

### Core Framework Dependencies
- **React 18**: Frontend UI framework
- **Express**: Node.js web server framework
- **TypeScript**: Type safety across the entire stack
- **Vite**: Frontend build tool and development server with HMR

### Database & ORM
- **@neondatabase/serverless**: Neon serverless PostgreSQL client with WebSocket support
- **drizzle-orm**: TypeScript ORM for database operations
- **drizzle-kit**: Database migration and schema management tool

### UI Component Libraries
- **@radix-ui/***: Comprehensive set of unstyled, accessible UI primitives (accordion, dialog, dropdown, select, tabs, toast, tooltip, etc.)
- **shadcn/ui**: Pre-built component library built on Radix UI
- **Tailwind CSS**: Utility-first CSS framework
- **class-variance-authority**: Utility for managing component variants
- **lucide-react**: Icon library

### Form Management
- **react-hook-form**: Performant form state management
- **@hookform/resolvers**: Validation resolvers for react-hook-form
- **zod**: TypeScript-first schema validation
- **drizzle-zod**: Zod schema generation from Drizzle schemas

### State Management & Data Fetching
- **@tanstack/react-query**: Server state management with caching and synchronization
- **ws**: WebSocket implementation for real-time updates

### Session & Authentication
- **express-session**: Session middleware for Express
- **memorystore**: In-memory session store (development/simple deployments)

### Routing
- **wouter**: Minimalist routing library for React

### Utilities
- **date-fns**: Date manipulation and formatting
- **clsx** & **tailwind-merge**: Utility for merging Tailwind classes
- **nanoid**: Compact unique ID generation

### Development Tools
- **tsx**: TypeScript execution for development
- **esbuild**: JavaScript bundler for production builds
- **@replit/vite-plugin-***: Replit-specific development plugins (runtime error overlay, cartographer, dev banner)
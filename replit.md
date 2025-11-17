# Go3Axe Task Manager (GTM)

## Overview

Go3Axe Task Manager is an internal web application designed for managing client projects and fostering team collaboration. It provides a centralized platform for managing client companies and offers collaborative task management with assignment capabilities. The application features real-time collaboration via WebSockets and a dark-mode user interface accented with emerald green. Key capabilities include comprehensive task and company management, multi-user collaboration with role-based permissions, and robust administration features.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite.
- **UI Component System**: shadcn/ui (New York style) built on Radix UI, enforcing a dark mode theme with `emerald-500` as the primary accent.
- **Styling**: Tailwind CSS with CSS variables for theming, using elevation patterns for interactive elements.
- **State Management**: TanStack Query for server state management, optimized with `staleTime: Infinity` and selective cache invalidation via WebSockets.
- **Routing**: Wouter for client-side routing, supporting various pages based on authentication and approval status (Landing, Pending Approval, Rejected, My Tasks, Team Tasks, Dashboard, Companies, Users).
- **Form Handling**: React Hook Form with Zod validation.

### Backend Architecture
- **Server Framework**: Express.js with TypeScript in ESM mode.
- **Authentication & Session Management**: Replit Auth integration using Passport.js (OpenID Connect strategy), sessions stored in PostgreSQL via `connect-pg-simple`. Supports Google, GitHub, Apple, and email OAuth providers. Features a middleware chain (`isAuthenticated` → `requireApproved` → `requireAdmin`) and an initial admin promotion mechanism using a PostgreSQL advisory lock (ID: 123456789). Subsequent users require admin approval.
- **Real-time Communication**: WebSocket server (`ws` library) broadcasting real-time updates for CRUD operations and notifications.
- **API Design**: RESTful API for authentication, user approval workflow, user/profile management, company/task CRUD, dashboard metrics, comments, and notifications.
- **Middleware**: JSON body parsing, request logging, Passport authentication, and authorization middleware.

### Database Architecture
- **ORM**: Drizzle ORM with Neon serverless PostgreSQL adapter for type-safe operations.
- **Schema Design**:
    - **Users**: Replit Auth user ID, email, names, profile image, role (admin/member), status (pending_approval/approved/rejected).
    - **Sessions**: PostgreSQL-backed sessions for Passport.js.
    - **Companies**: Global shared resource, name, description.
    - **Tasks**: Links to users (creator) and companies, includes status, due dates, assigned user, tags, and timestamps.
    - **Comments**: Task comments with user and task foreign keys.
    - **Notifications**: User notifications with read status.
- **Performance Indices**: Indices on `userId`, `companyId`, `assignedToUserId`, and `status` for optimized queries.
- **Migration Strategy**: Drizzle Kit for schema management.
- **Connection Pooling**: Neon serverless connection pool.

### Design System Principles
- **Dark Mode Only**: Exclusive dark mode with `slate-900`/`gray-900` backgrounds and `emerald-500` accents.
- **Typography**: Inter font family with clear hierarchy.
- **Spacing**: Consistent Tailwind spacing units.
- **Layout**: Fixed sidebar (desktop), mobile drawer, responsive card grids.
- **Interaction**: Modal-based workflows for CRUD operations, avoiding full-page navigation.

## External Dependencies

### Core Framework Dependencies
- **React 18**: Frontend UI.
- **Express**: Node.js web server.
- **TypeScript**: Type safety.
- **Vite**: Frontend build tool.

### Database & ORM
- **@neondatabase/serverless**: Neon PostgreSQL client.
- **drizzle-orm**: TypeScript ORM.
- **drizzle-kit**: Database migration.

### UI Component Libraries
- **@radix-ui/***: UI primitives.
- **shadcn/ui**: Component library.
- **Tailwind CSS**: Styling.
- **lucide-react**: Icon library.

### Form Management
- **react-hook-form**: Form state.
- **@hookform/resolvers**: Validation resolvers.
- **zod**: Schema validation.
- **drizzle-zod**: Zod schema generation.

### State Management & Data Fetching
- **@tanstack/react-query**: Server state management.
- **ws**: WebSocket implementation.

### Session & Authentication
- **express-session**: Session middleware for Express
- **connect-pg-simple**: PostgreSQL session store for express-session
- **passport**: Authentication middleware for Node.js
- **passport-local**: Local authentication strategy for Passport
- **openid-client**: OpenID Connect client for Replit Auth integration

### Routing
- **wouter**: React routing.

### Utilities
- **date-fns**: Date manipulation.
- **clsx** & **tailwind-merge**: CSS class utilities.
- **nanoid**: Unique ID generation.
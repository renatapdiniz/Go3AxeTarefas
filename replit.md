# Go3Axe Task Manager (GTM)

## Overview

Go3Axe Task Manager is an internal web application designed for managing client projects and fostering team collaboration. It provides a centralized platform for managing client companies and offers collaborative task management with assignment capabilities. The application features real-time collaboration via WebSockets and a dark-mode user interface accented with emerald green. Key capabilities include comprehensive task and company management, multi-user collaboration with role-based permissions, and robust administration features.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (November 2025)

### Logout System & Production Fixes (November 20, 2025)
- **New Feature**: Robust logout system implemented
  - **Location**: Logout button added to sidebar footer (always visible)
  - **Security**: Destroys server session + clears all client cache
  - **UX Features**:
    - LogOut icon with "Sair" text
    - Loading state during logout ("Saindo...")
    - Success toast on completion
    - Error toast with retry option on failure
    - Disabled state prevents double-clicks
    - Automatic redirect to Landing Page (/)
  - **Implementation**: `handleLogout` function in `app-sidebar.tsx`
  - **File Modified**: `client/src/components/app-sidebar.tsx`

### Production Session Fix & UX Improvements (November 20, 2025)
- **Production Fix**: Company creation 401 error resolved
  - **Root Cause**: Session cookies not working in production environment
  - **Solution**: Added `trust proxy` and `sameSite: 'none'` configuration for production
  - **File Modified**: `server/index.ts` - session configuration
- **UX Improvement**: Task assignment dropdown now displays user names
  - **Change**: Shows `firstName lastName` instead of truncated user IDs
  - **Fallback**: If no name, displays email; if no email, shows `ID: xxx...`
  - **File Modified**: `client/src/components/task-modal.tsx`
- **UX Improvement**: Task cards now show assigned user names in emerald green
  - **Change**: "Atribuído" field displays `firstName lastName` in `text-emerald-500`
  - **Before**: Showed truncated ID in primary color with mono font
  - **After**: Shows readable name in emerald green with medium font weight
  - **Icon**: UserCircle icon also styled in emerald-500 for consistency
  - **File Modified**: `client/src/components/task-card.tsx`
- **Bug Fix**: Delete mutations now show correct success/error messages
  - **Root Cause**: Frontend tried to parse JSON from 204 No Content responses, causing errors even on successful deletions
  - **Solution**: Added `res.ok` validation without JSON parsing for delete operations
  - **Files Modified**: `companies.tsx`, `team-tasks.tsx`, `my-tasks.tsx`
  - **Before**: Error toast "Falha ao excluir" even when deletion succeeded
  - **After**: Success toast "Excluída com sucesso!" for successful deletions, error toast only on real failures
- **Result**: Application now works correctly in production with improved usability

### Password Reset System Implementation (November 19, 2025)
- **Feature**: Complete "Esqueci minha senha" (Forgot Password) system implemented
- **Database**: Added `password_reset_tokens` table with secure token storage
  - Tokens expire in 1 hour
  - Tokens are single-use only
  - Automatic cleanup of expired tokens
- **Backend Routes**:
  - `POST /api/forgot-password`: Request password reset (public endpoint)
  - `POST /api/reset-password`: Reset password with token (public endpoint)
  - Secure token generation using crypto.randomBytes (32 bytes)
  - Protection against email enumeration attacks
- **Frontend Pages**:
  - `/forgot-password`: Request password reset page
  - `/reset-password/:token`: Set new password page
  - Link "Esqueci minha senha?" added to login page
- **Security**: 
  - Cryptographically secure tokens
  - Password hashing with bcrypt
  - Token validation (expiry, used status)
  - Minimum 6-character password requirement
- **Development Mode**: Reset links logged to console for testing
- **Production Note**: Email integration pending (Resend/SendGrid)
- **Files Modified**:
  - `shared/schema.ts`: Added passwordResetTokens table schema
  - `server/storage.ts`: Added password reset CRUD operations
  - `server/routes.ts`: Added forgot/reset password endpoints
  - `client/src/pages/login.tsx`: Added "Esqueci minha senha?" link
  - `client/src/pages/forgot-password.tsx`: New forgot password page
  - `client/src/pages/reset-password.tsx`: New reset password page
  - `client/src/App.tsx`: Added routes for forgot/reset password

## Recent Changes (November 2025)

### Critical Mutation Fix
- **Issue**: All mutations using `apiRequest` were not parsing the Response body, causing silent failures and crashes
- **Root Cause**: `apiRequest` returns `Promise<Response>`, not the parsed JSON directly
- **Solution**: Updated all 15+ mutations across the application to call `.json()` on Response objects
- **Files Corrected**:
  - `team-tasks.tsx`, `my-tasks.tsx`: Task CRUD operations
  - `companies.tsx`: Company CRUD operations
  - `user-profile-modal.tsx`: Profile updates
  - `notifications-bell.tsx`: Notification management
  - `task-comments.tsx`: Comment creation
  - `users-management.tsx`: User management operations

### Standard Mutation Pattern
```typescript
mutationFn: async (data) => {
  const res = await apiRequest("POST", "/api/endpoint", data);
  return res.json();
}
```

### Login Authentication Fix (November 18, 2025)
- **Issue**: After successful login, user was redirected back to Landing Page instead of staying on protected pages
- **Root Cause**: `invalidateQueries` only marks query as stale without updating cache before navigation, causing redirect loop
- **Solution**: Use `queryClient.setQueryData(['/api/auth/user'], user)` to immediately update cache with authenticated user, then invalidate for background refetch
- **File Modified**: `client/src/pages/login.tsx`
- **Result**: Login now works correctly with welcome toast and persistent authentication across pages

### Performance Optimizations (November 18, 2025)
- **React.memo**: Added memoization to `GlobalSearch` and `NotificationsBell` components to prevent unnecessary re-renders
- **Cache Strategy**: Maintained `staleTime: Infinity` with WebSocket-based selective cache invalidation for optimal performance
- **Pattern**: Infinite cache + precise invalidations via WebSocket = minimal refetches + real-time updates

### Authentication 401 Loop Fix (November 18, 2025)
- **Issue**: Authenticated queries were firing before user login, causing continuous 401 errors and potential performance issues
- **Root Cause**: React Query queries were executing without checking authentication state first
- **Solution**: Implemented authentication guards using `enabled: !!userId` or `enabled: isAdmin` in all authenticated queries
- **Files Modified**:
  - Components: `notifications-bell.tsx`, `global-search.tsx`, `task-comments.tsx`
  - Pages: `users-management.tsx`, `companies.tsx`, `my-tasks.tsx`, `team-tasks.tsx`, `dashboard.tsx`
  - Fixed: `user-profile-modal.tsx` - corrected cache invalidation key from `/api/auth/me` to `/api/auth/user`
  - Seed Script: `server/seed.ts` - added `.onConflictDoNothing()` for idempotent reruns
- **Result**: Only `/api/auth/user` query executes before login (expected behavior), all other authenticated queries wait for authentication
- **Pattern**: All queries requiring authentication now follow this pattern:
```typescript
const { userId } = useAuth();
const { data } = useQuery({
  queryKey: ["/api/endpoint"],
  enabled: !!userId, // Guard prevents query execution until authenticated
});
```

### Future Improvements
- Consider centralizing response parsing inside `apiRequest` helper
- Monitor endpoints returning 204 status for empty body handling
- Monitor server logs to ensure 401s are only from pre-login requests

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite.
- **UI Component System**: shadcn/ui (New York style) built on Radix UI, enforcing a dark mode theme with `emerald-500` as the primary accent.
- **Styling**: Tailwind CSS with CSS variables for theming, using elevation patterns for interactive elements.
- **State Management**: TanStack Query for server state management, optimized with `staleTime: Infinity` and selective cache invalidation via WebSockets.
- **Routing**: Wouter for client-side routing, supporting public pages (Landing, Login, Register) and authenticated pages based on approval status (Pending Approval, Rejected, My Tasks, Team Tasks, Dashboard, Companies, Users).
- **Form Handling**: React Hook Form with Zod validation.

### Backend Architecture
- **Server Framework**: Express.js with TypeScript in ESM mode.
- **Authentication & Session Management**: Traditional email/password authentication with bcrypt for password hashing. Sessions managed with express-session using memorystore. Features a middleware chain (`isAuthenticated` → `requireApproved` → `requireAdmin`) and an initial admin promotion mechanism using a PostgreSQL advisory lock (ID: 123456789). First user becomes admin automatically. Subsequent users require admin approval.
- **Real-time Communication**: WebSocket server (`ws` library) broadcasting real-time updates for CRUD operations and notifications. All broadcasts automatically sanitized to remove sensitive data (passwords).
- **API Design**: RESTful API for authentication (register/login/logout), user approval workflow, user/profile management, company/task CRUD, dashboard metrics, comments, and notifications. All responses sanitized to prevent password hash exposure.
- **Middleware**: JSON body parsing, request logging, session-based authentication, and authorization middleware.

### Database Architecture
- **ORM**: Drizzle ORM with Neon serverless PostgreSQL adapter for type-safe operations.
- **Schema Design**:
    - **Users**: Auto-generated UUID, email (unique), password hash (bcrypt), names, avatar, role (admin/member), status (pending_approval/approved/rejected), timestamps.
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
- **memorystore**: In-memory session store for express-session
- **bcrypt**: Password hashing library for secure password storage

### Routing
- **wouter**: React routing.

### Utilities
- **date-fns**: Date manipulation.
- **clsx** & **tailwind-merge**: CSS class utilities.
- **nanoid**: Unique ID generation.
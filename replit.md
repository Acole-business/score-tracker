# Score Tracker - High School Bowling

## Overview

Score Tracker is a web application for managing high school bowling scores across multiple schools. It supports tracking baker games and individual games, with separate categories for boys/girls varsity teams. The application features a public-facing view for scores and standings, plus an admin panel for score entry and school management. The system includes tournament management with isolated standings for pre-conference, post-conference, invitational, regional, and state tournaments. Multi-year season support allows filtering all data by season (e.g., "2025-2026") with a footer-based season selector on all public pages.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework:** React with TypeScript using Vite as the build tool
- **Routing:** Wouter for lightweight client-side routing
- **State Management:** TanStack React Query for server state and caching
- **UI Components:** shadcn/ui component library built on Radix UI primitives
- **Styling:** Tailwind CSS with custom theme configuration supporting light/dark modes
- **Design System:** Material Design 3 principles for information-dense data entry

### Backend Architecture
- **Runtime:** Node.js with Express
- **API Pattern:** RESTful JSON API with routes under `/api/*`
- **Build:** esbuild for server bundling, Vite for client bundling
- **Server:** Single Express server serving both API routes and static client files

### Data Storage
- **Database:** PostgreSQL via Drizzle ORM
- **Schema Location:** `shared/schema.ts` contains all table definitions
- **Migrations:** Drizzle Kit manages database migrations in `/migrations`
- **Connection:** Pool-based connection using `pg` driver

### Authentication
- **Pattern:** Server-side session authentication with express-session
- **Admin Access:** Controlled via an `ADMIN_EMAILS` list in shared schema (aaron@aaroncole.dev, ccoledj12@gmail.com)
- **No passwords:** Users authenticate with email only; admin privileges determined by email matching
- **Security:** SameSite strict cookies, httpOnly, CSRF protection via same-site policy
- **Protected Routes:** All write operations (POST, PATCH, DELETE) require admin session

### Project Structure
```
client/           # React frontend application
  src/
    components/   # UI components including shadcn/ui
    pages/        # Route page components
    lib/          # Utilities, auth, theme, query client
    hooks/        # Custom React hooks
server/           # Express backend
  index.ts        # Server entry point
  routes.ts       # API route definitions
  storage.ts      # Database access layer
  db.ts           # Database connection
shared/           # Code shared between client and server
  schema.ts       # Drizzle database schema and Zod validation
```

## External Dependencies

### Database
- **PostgreSQL:** Primary data store, connection via `DATABASE_URL` environment variable
- **Drizzle ORM:** Type-safe database queries and schema management

### UI Libraries
- **Radix UI:** Headless accessible component primitives
- **shadcn/ui:** Pre-built component implementations
- **Lucide React:** Icon library
- **date-fns:** Date formatting utilities

### Build Tools
- **Vite:** Frontend development server and bundler
- **esbuild:** Server bundling for production
- **TypeScript:** Type checking across the codebase

### Session Storage
- **connect-pg-simple:** PostgreSQL session store (available but not currently active)
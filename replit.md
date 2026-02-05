# Wordle Studio

## Overview

A Wordle-style word guessing game built with a React frontend and Express backend. The application provides a clean, minimal interface with rich visual feedback and smooth animations. Players guess 5-letter words with up to 6 attempts, receiving color-coded feedback for each letter (correct position, present in word, or absent).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with CSS variables for theming
- **UI Components**: shadcn/ui component library (Radix UI primitives)
- **Build Tool**: Vite with HMR support

The frontend follows a pages-based structure under `client/src/pages/` with reusable components in `client/src/components/`. Custom hooks in `client/src/hooks/` handle game logic (`use-wordle.ts`) and UI utilities.

### Backend Architecture
- **Framework**: Express 5 on Node.js
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod validation
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains table definitions and types

Key API endpoints:
- `POST /api/wordle/games` - Create a new game
- `GET /api/wordle/games/:id` - Retrieve game state
- `POST /api/wordle/games/:id/guesses` - Submit a guess

### Shared Code Pattern
The `shared/` directory contains code used by both frontend and backend:
- `schema.ts` - Database schema, Zod schemas, and TypeScript types
- `routes.ts` - API route definitions with input/output schemas

### Data Storage
- **Database**: PostgreSQL (connection via `DATABASE_URL` environment variable)
- **ORM**: Drizzle ORM with `drizzle-kit` for migrations
- **Tables**: 
  - `games` - Stores game ID, solution word, and creator
  - `guesses` - Stores guess attempts linked to games

### Build System
- Development: Vite dev server with Express middleware (`server/vite.ts`)
- Production: esbuild bundles server to `dist/index.cjs`, Vite builds client to `dist/public/`
- Scripts: `npm run dev` for development, `npm run build` then `npm start` for production

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, provisioned via Replit
- **Drizzle ORM**: Database toolkit with type-safe queries
- **connect-pg-simple**: Session storage (available but sessions not currently implemented)

### Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **Radix UI**: Accessible component primitives (dialog, tooltip, toast, etc.)
- **Tailwind CSS**: Utility-first styling
- **Lucide React**: Icon library

### Validation
- **Zod**: Schema validation for API requests/responses on both client and server
- **drizzle-zod**: Generates Zod schemas from Drizzle table definitions

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Server bundling for production
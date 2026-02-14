# replit.md

## Overview

This is an interactive 3D particle playground built with React Three Fiber and WebGL shaders. Users can view and manipulate particle systems rendered as different templates (hearts, flowers, Saturn, Buddha, fireworks) using an on-screen control panel or hand gestures detected via webcam using MediaPipe. The application features real-time 3D rendering with customizable particle properties like count, size, color, noise, and spread.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, bundled by Vite
- **3D Rendering**: React Three Fiber (`@react-three/fiber`) with Three.js, using custom GLSL vertex and fragment shaders for particle rendering
- **State Management**: Zustand stores with `subscribeWithSelector` middleware. Key stores:
  - `useParticlePlayground` — Central state for particle settings, camera/gesture state, and all control actions
  - `useGame` — Simple phase state machine (ready → playing → ended), appears to be legacy/unused
  - `useAudio` — Audio playback controls, appears to be legacy/unused
- **UI Components**: shadcn/ui component library built on Radix UI primitives, styled with Tailwind CSS. Components live in `client/src/components/ui/`
- **Hand Tracking**: MediaPipe Hands library (`@mediapipe/hands`) processes webcam input to detect hand gestures (openness, distance between hands) which map to particle system parameters
- **Styling**: Tailwind CSS with dark mode (class-based), CSS variables for theming, Inter font
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`
- **Entry Point**: `client/src/main.tsx` → `App.tsx` → `ParticlePlayground` component

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript, executed via `tsx`
- **API Pattern**: All API routes prefixed with `/api`, registered in `server/routes.ts` (currently no custom routes defined)
- **Dev Server**: Vite dev server integrated as Express middleware (`server/vite.ts`) with HMR support
- **Production**: Static files served from `dist/public` via `server/static.ts`
- **Build**: Custom build script (`script/build.ts`) using Vite for client and esbuild for server, with selective dependency bundling

### Data Storage
- **Schema**: Defined in `shared/schema.ts` using Drizzle ORM with PostgreSQL dialect
- **Current Schema**: Single `users` table with `id`, `username`, `password` fields
- **Validation**: Zod schemas generated from Drizzle schema via `drizzle-zod`
- **Runtime Storage**: Currently uses in-memory storage (`MemStorage` class in `server/storage.ts`) with a `Map`, not connected to PostgreSQL
- **Migration**: Drizzle Kit configured for PostgreSQL migrations via `drizzle.config.ts`, uses `DATABASE_URL` env var
- **Storage Interface**: `IStorage` interface in `server/storage.ts` defines the contract — swap `MemStorage` for a DB-backed implementation when needed

### Key Design Decisions
- **Shader-based particles**: Custom GLSL shaders handle particle positioning, animation, and rendering for GPU-accelerated performance rather than CPU-side computation
- **Gesture-driven interaction**: MediaPipe hand tracking allows touchless control of 3D visualizations — hand openness controls spread/scale, hand distance controls other parameters
- **Monorepo structure**: Client, server, and shared code coexist in one repo with shared TypeScript types via the `shared/` directory
- **In-memory storage as default**: The storage layer uses an interface pattern so it can be easily swapped from `MemStorage` to a database-backed implementation (e.g., Drizzle + PostgreSQL)

## External Dependencies

### Core Libraries
- **React Three Fiber / Three.js / Drei**: 3D rendering engine and helpers
- **MediaPipe Hands**: Real-time hand tracking via webcam (`@mediapipe/hands`, `@mediapipe/camera_utils`, `@mediapipe/drawing_utils`)
- **Drizzle ORM + Drizzle Kit**: Database ORM and migration tool configured for PostgreSQL
- **Express**: HTTP server framework
- **Zod**: Runtime schema validation
- **TanStack React Query**: Server state management (configured but minimally used)

### UI Libraries
- **Radix UI**: Headless accessible UI primitives (dialog, popover, tabs, select, etc.)
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Pre-built component patterns on top of Radix + Tailwind
- **class-variance-authority (CVA)**: Component variant management
- **Lucide React**: Icon library
- **Vaul**: Drawer component
- **embla-carousel-react**: Carousel component
- **Recharts**: Chart components

### Build & Dev Tools
- **Vite**: Frontend bundler with HMR, GLSL shader plugin (`vite-plugin-glsl`)
- **esbuild**: Server-side bundling for production
- **tsx**: TypeScript execution for development

### Database
- **PostgreSQL**: Target database (via `DATABASE_URL` environment variable)
- Database must be provisioned and `DATABASE_URL` set before running migrations (`npm run db:push`)
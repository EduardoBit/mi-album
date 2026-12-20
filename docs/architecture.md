# Architecture

Our Little Universe is a React + TypeScript + Vite SPA backed by Supabase (PostgreSQL + Storage + Auth).

## Layers
- `src/app` routing and guards
- `src/features/*` feature modules (services, hooks, pages, components)
- `src/experiences/book` editorial book experience
- `supabase/migrations` schema

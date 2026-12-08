# santarita — Claude Instructions

## Status
portfolio, published online | Branch: main
Started by the user, later improved with LLMs. Confirm before modifying.
Phone numbers and e-mail addresses on the site are fictitious.

## Machine
These projects live on `arch01` (Arch Linux, ext4) under `/home/mrc/dev/web/` (since 2026-12-04).
Notes written on other machines or disks may be outdated; check them here before relying on them.

## Git
- Commit and push only when asked.
- No `Co-Authored-By` or tool signature in commits and pull requests.
- If the SSH push fails with `Permission denied (publickey)`, ask for the key to be loaded with `ssh-add`.

## Structure
```
santarita/
├── frontend/        # React 18 + TypeScript + Vite + Tailwind + Stripe
│   └── src/         # components, contexts, data (parish.ts), hooks, pages, services, utils
├── backend/         # TypeScript + Express + Prisma + PostgreSQL
│   ├── src/         # controllers, services, repositories, middlewares, routes, utils, types
│   ├── test/        # node:test
│   ├── prisma/      # schema.prisma + seed.sql
│   └── uploads/     # User uploaded images
└── tasks/
```

## Key Commands
```bash
# Backend development (TypeScript, port 3001)
cd backend && npm run dev           # ts-node + nodemon
cd backend && npm run type-check    # check types without building
cd backend && npm run build:prod    # compile to dist/
cd backend && npm start             # run dist/server.js (production)
cd backend && npm test              # build, then node:test

# DB management
cd backend && npx prisma studio
cd backend && npx prisma db push

# Frontend (port 3000)
cd frontend && npm run dev
cd frontend && npm run build
cd frontend && npm run lint
cd frontend && npx tsc -p tsconfig.app.json --noEmit

# Tests (frontend)
cd frontend && npm run test:run
cd frontend && npm run test:coverage
```

## Rules
- Backend is 100% TypeScript — never add .js files to src/
- Always run type-check before building for production
- Prisma schema changes require `npx prisma db push` and client regeneration
- Stripe keys must be set or payment routes will fail
- Build command for Render: `npm install && npm run build:render`
- uploads/ directory contains user images — do not delete
- Uploads live on the Render disk and can be lost on deploy (move to Cloudflare R2 is pending)
- Database is Supabase; Render hosts only the backend. Keep Row Level Security enabled on every table
- The Render build does not apply schema changes
- New frontend domains go in `backend/src/utils/origins.ts` or `FRONTEND_URL`
- Rate limits are strict (5 login attempts/15min) — don't bypass in dev

## Environment
```
# backend/.env
PORT=3001
FRONTEND_URL=http://localhost:3000   # prod: https://igrejasantaritaourofino.vercel.app
BACKEND_URL=http://localhost:3001    # prod: https://santa-rita-backend.onrender.com
DATABASE_URL=postgresql://...        # Supabase PostgreSQL
JWT_SECRET=
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NODE_ENV=development

# frontend/.env (copy from .env.example)
VITE_API_URL=http://localhost:3001
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

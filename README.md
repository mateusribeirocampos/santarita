# Santa Rita de Cássia Church Website

[![GitHub License](https://img.shields.io/github/license/mateusribeirocampos/santarita)](LICENSE)

Full-stack website and admin panel for a Catholic parish in Ouro Fino, MG (Brazil). The site content is in Portuguese.

> **Portfolio project.** Phone numbers and e-mail addresses shown on the site are fictitious.

- **Website:** <https://igrejasantaritaourofino.vercel.app>
- **API health check:** <https://santa-rita-backend.onrender.com/api/health>

---

## Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API](#api)
- [Security](#security)
- [Tests](#tests)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [License](#license)

---

## Features

**Public site**

- Upcoming events, with a calendar download (`.ics`)
- News with search and category filter
- Mass schedule
- Church history and the life of Saint Rita
- Donations through Stripe Checkout (one-time or monthly) and a Pix QR code
- Newsletter sign-up

**Admin panel** (`/login`, `/admin`)

- Create, edit and delete events and news
- Published news and drafts
- Image upload with drag and drop
- `ADMIN` and `EDITOR` roles

---

## Technology Stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite 8, Tailwind CSS 3, React Router 7 |
| Backend | Node.js, Express 4, TypeScript |
| Data | PostgreSQL (Supabase), Prisma 6 |
| Auth | JWT, bcrypt, express-rate-limit |
| Payments | Stripe Checkout and webhooks |
| Tests | Vitest and React Testing Library (frontend), `node:test` (backend) |
| Hosting | Vercel (frontend), Render (backend), Supabase (database) |

---

## Project Structure

```text
santarita/
├── backend/
│   ├── prisma/          # schema.prisma
│   ├── src/
│   │   ├── controllers/ # HTTP handlers
│   │   ├── services/    # business rules
│   │   ├── repositories/# database access
│   │   ├── middlewares/ # authentication, rate limiting
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── test/
│   └── uploads/         # uploaded images
├── frontend/
│   ├── public/assets/
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── data/        # parish.ts: contacts and mass schedule
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       └── utils/
└── .github/             # scheduled Supabase and Render ping
```

---

## Getting Started

### Requirements

- Node.js 24 (the version used in development)
- A PostgreSQL database
- A Stripe test account (optional, only for donations)

### 1. Install

```bash
git clone https://github.com/mateusribeirocampos/santarita.git
cd santarita
(cd backend && npm install)
(cd frontend && npm install)
```

### 2. Configure

`backend/.env`:

```bash
PORT=3001
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001      # used to build image URLs
DATABASE_URL="postgresql://user:password@localhost:5432/santa_rita_db"
JWT_SECRET=                            # generate with: openssl rand -base64 48
NODE_ENV=development
STRIPE_SECRET_KEY=sk_test_...          # optional
STRIPE_WEBHOOK_SECRET=whsec_...        # optional
```

`frontend/.env`:

```bash
VITE_API_URL=http://localhost:3001
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

Never commit `.env` files.

### 3. Create the tables

```bash
cd backend
npx prisma db push
```

Point `DATABASE_URL` to a development database. Do not run development commands against production data.

### 4. Create the first administrator

The registration endpoint requires an existing administrator, so the first one is inserted directly in the database.

Generate a password hash (the password is not shown or saved in the shell history; this uses zsh syntax):

```bash
cd backend
read -rs "NEW_PASSWORD?Password: "; echo
NEW_PASSWORD="$NEW_PASSWORD" node -e "console.log(require('bcrypt').hashSync(process.env.NEW_PASSWORD,12))"
unset NEW_PASSWORD
```

In bash, replace the `read` line with `read -rsp "Password: " NEW_PASSWORD; echo`.

Then run this SQL, replacing the e-mail and the hash:

```sql
INSERT INTO users (id, name, email, password, role, "updatedAt")
VALUES (gen_random_uuid()::text, 'Admin', 'admin@example.com', 'PASTE_HASH_HERE', 'ADMIN', now());
```

Events and news need a category. Create them with `POST /api/categories` (body: `name`, and `type` set to `EVENT` or `NEWS`). The news page filters by these names: `Anúncios`, `Notícias da Paróquia`, `Jovens`, `Comunidade`, `Eventos`.

### 5. Run

```bash
# terminal 1
cd backend && npm run dev     # http://localhost:3001

# terminal 2
cd frontend && npm run dev    # http://localhost:3000
```

---

## API

Base URL in development: `http://localhost:3001`. "Editor" means an `ADMIN` or `EDITOR` account, sent as `Authorization: Bearer <token>`.

| Method and path | Access |
|---|---|
| `POST /api/auth/login` | Public |
| `POST /api/auth/register` | Admin |
| `POST /api/auth/verify`, `/refresh`, `/logout` | Signed in |
| `POST /api/auth/change-password` (`oldPassword`, `newPassword`) | Signed in |
| `GET /api/events`, `GET /api/events/:id` | Public |
| `POST /api/events`, `PUT` and `DELETE /api/events/:id` | Editor |
| `GET /api/news`, `GET /api/news/:id` | Public (published only) |
| `GET /api/news?published=false` or `all` | Editor |
| `POST /api/news`, `PUT` and `DELETE /api/news/:id` | Editor |
| `GET /api/categories` | Public |
| `POST /api/categories` | Editor |
| `POST /api/upload/image`, `DELETE /api/upload/image/:filename` | Editor |
| `GET /uploads/:filename` | Public |
| `POST /api/newsletter` (`email`) | Public |
| `POST /api/create-checkout-session` (`amount`, `donationType`: `once` or `monthly`) | Public |
| `GET /api/checkout-session?sessionId=...` | Public |
| `POST /webhook` | Stripe signature |
| `GET /api/health` | Public |

### Rate limits (per IP)

| Scope | Limit |
|---|---|
| Login and token refresh | 5 per 15 minutes |
| Registration | 3 per hour |
| Create, update, delete, upload, newsletter | 20 per minute |
| Public reads of events, news, categories | 100 per minute |
| All requests (except the webhook) | 200 per minute |

### Stripe webhook

Point the webhook to `/webhook` and subscribe to:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `invoice.paid`

Donations must be between R$ 1 and R$ 10,000 and are stored in the `donations` table.

---

## Security

- Passwords are hashed with bcrypt.
- Uploads are limited to 5 MB and validated by file content (JPG, PNG, GIF, WEBP).
- Draft news is visible only to editors.
- Stripe webhook signatures are verified.
- On Supabase, keep Row Level Security enabled on every table: Supabase also exposes the `public` schema through its own API.

See [SECURITY.md](SECURITY.md) to report a vulnerability.

---

## Tests

```bash
cd backend
npm run type-check
npm test               # builds, then runs node:test

cd ../frontend
npx tsc -p tsconfig.app.json --noEmit
npm run lint
npm run test:run
npm run build
```

---

## Deployment

| Service | Settings |
|---|---|
| Vercel (`frontend/`) | Build `npm run build`, output `dist`. Set `VITE_API_URL` and `VITE_STRIPE_PUBLIC_KEY`. |
| Render (`backend/`) | Build `npm install && npm run build:render`, start `npm start`. Set the backend variables above, with production values. |
| Supabase | Use its PostgreSQL connection string as `DATABASE_URL`. The build does not apply schema changes. |

A GitHub Actions workflow reads from Supabase and calls the API health check four times a day.

A new frontend domain must be added to `backend/src/utils/origins.ts` or set as `FRONTEND_URL`.

---

## Known Limitations

- Uploaded images are stored on the Render disk and can be lost on a new deploy. Moving them to object storage is planned.
- The newsletter only stores addresses: there is no sending or unsubscribe.
- There is no password recovery screen.

---

## License

MIT. See [LICENSE](LICENSE).

Developed by Mateus Campos.

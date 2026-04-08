# e-Shop Management SaaS

Monorepo for a multi-tenant shop management SaaS product.

## Packages

- `server` - backend API with Express, Prisma, PostgreSQL
- `web` - frontend app with React, Vite, Tailwind
- `packages/shared` - shared types and enums

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the backend and frontend separately:
   ```bash
   npm run dev:server
   npm run dev:web
   ```

3. Backend environment variables:
   - `DATABASE_URL`
   - `JWT_SECRET`

4. Run Prisma migrations from `server`:
   ```bash
   npm --workspace @eshop/server run prisma migrate dev
   ```

## Docker Setup

Start the database, backend, and frontend in containers:

```bash
docker compose up --build
```

Then seed the database from the `server` package:

```bash
npm --workspace @eshop/server run seed
```

## Demo Credentials

- Admin: `admin@demo.com` / `Password123!`
- POS User: `pos@demo.com` / `Password123!`

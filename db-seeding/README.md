# db-seeding — Python seeding for Supabase

Seeds the Kernel Blog API database (Supabase Postgres) with the same data as
`blog-backend/prisma/seed.js`: admin account, demo authors, tags, posts,
comments, reactions, and a discussion.

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

## Usage

```bash
export DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
export SEED_ADMIN_EMAIL="you@example.com"
export SEED_ADMIN_PASSWORD="change-me"
export SEED_DEMO_DATA=true   # default: true outside production
python seed.py
```

- `DATABASE_URL` — Supabase connection string (session pooler or direct).
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — admin bootstrap account
  (password required when `NODE_ENV=production`).
- `SEED_DEMO_DATA` — `false` seeds only the admin.

The script is idempotent: users upsert on `email`, tags on `slug`, posts on
`slug`, reactions skip duplicates. Re-run safely.

## Notes

- No covers are seeded — posts fall back to the frontend's deterministic
  token covers (`src/components/article-cover.tsx`).
- Schema must exist first (run backend `prisma db push` or `prisma migrate`).
- Passwords hashed with bcrypt cost 10, matching the backend default.
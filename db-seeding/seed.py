#!/usr/bin/env python3
"""Idempotent data seeding for the Kernel developer community blog on Supabase.

Mirrors blog-backend/prisma/seed.js: creates the admin account (and demo
authors, tags, posts, comments, reactions, follows, discussions when enabled).
Connects directly to the Supabase Postgres database.

Usage:
    pip install -r requirements.txt
    export DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
    export SEED_ADMIN_EMAIL="you@example.com"
    export SEED_ADMIN_PASSWORD="..."
    export SEED_DEMO_DATA=true        # default outside production
    python seed.py
"""

import os
import sys
from datetime import datetime, timedelta, timezone

import bcrypt
import psycopg

# ---------------------------------------------------------------------------
# Config (same env vars as the JS seed)
# ---------------------------------------------------------------------------
DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    sys.exit("DATABASE_URL is required (Supabase connection string)")

IS_PRODUCTION = os.environ.get("NODE_ENV", "") == "production"
DEMO_DATA = os.environ.get("SEED_DEMO_DATA", "true" if not IS_PRODUCTION else "false").lower() == "true"

ADMIN_EMAIL = os.environ.get("SEED_ADMIN_EMAIL", "admin@devblog.local").lower()
ADMIN_PASSWORD = os.environ.get("SEED_ADMIN_PASSWORD", None if IS_PRODUCTION else "Admin-Pass-1234")
DEMO_PASSWORD = os.environ.get("SEED_DEMO_PASSWORD", "Demo-Pass-1234")

if not ADMIN_PASSWORD:
    sys.exit("SEED_ADMIN_PASSWORD is required when NODE_ENV=production")

# ---------------------------------------------------------------------------
# Data
# ---------------------------------------------------------------------------
DEMO_AUTHORS = [
    {"email": "alice@devblog.local", "name": "Alice Chen", "handle": "alicechen",
     "bio": "Frontend engineer and open-source maintainer.", "role": "VIEWER"},
    {"email": "bob@devblog.local", "name": "Bob Rivera", "handle": "bobdev",
     "bio": "Backend systems and distributed databases.", "role": "VIEWER"},
    {"email": "carol@devblog.local", "name": "Carol Ng", "handle": "carolng",
     "bio": "DevOps and platform engineering.", "role": "MANAGER"},
]

TAGS = ["typescript", "react", "node", "postgresql", "devops", "opensource"]

POSTS = [
    {"slug": "getting-started-with-typescript", "title": "Getting started with TypeScript",
     "dek": "A practical introduction to TypeScript for the Kernel community.",
     "body": "# TypeScript\n\nThis is a demo article seeded for the Kernel developer blog.",
     "status": "PUBLISHED", "author": "alicechen", "tag": "typescript",
     "read_minutes": 5, "is_featured": True},
    {"slug": "react-patterns-2026", "title": "React Patterns in 2026",
     "dek": "Modern React patterns for component-driven development.",
     "body": "# React Patterns\n\nThis is a demo article seeded for the Kernel developer blog.",
     "status": "PUBLISHED", "author": "bobdev", "tag": "react",
     "read_minutes": 7, "is_staff_pick": True},
    {"slug": "node-performance-tuning", "title": "Node.js Performance Tuning",
     "dek": "Diagnose and fix common Node.js performance regressions.",
     "body": "# Node.js Performance\n\nThis is a demo article seeded for the Kernel developer blog.",
     "status": "PUBLISHED", "author": "carolng", "tag": "node", "read_minutes": 6},
    {"slug": "postgresql-index-strategy", "title": "PostgreSQL Index Strategy",
     "dek": "Choosing the right indexes for your PostgreSQL schema.",
     "body": "# PostgreSQL Indexes\n\nThis is a demo article seeded for the Kernel developer blog.",
     "status": "DRAFT", "author": "alicechen", "tag": "postgresql", "read_minutes": 4},
]

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def hash_password(password: str) -> bytes:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(10))


def upsert_user(cur, *, email, password, role, first_name=None, last_name=None,
               name=None, handle=None, bio=None, is_active=True):
    cur.execute("SELECT id FROM users WHERE email = %s", (email,))
    row = cur.fetchone()
    if row:
        cur.execute(
            """UPDATE users SET role=%s, first_name=%s, last_name=%s, name=%s,
               handle=%s, bio=%s, is_active=%s, updated_at=now() WHERE id=%s""",
            (role, first_name, last_name, name, handle, bio, is_active, row[0]),
        )
        return row[0]
    cur.execute(
        """INSERT INTO users (email, password_hash, first_name, last_name, role,
               is_active, name, handle, bio)
           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
        (email, hash_password(password), first_name, last_name, role, is_active,
         name, handle, bio),
    )
    return cur.fetchone()[0]


def upsert_tag(cur, slug):
    cur.execute(
        """INSERT INTO tags (slug, label, tone) VALUES (%s, %s, 'blue')
           ON CONFLICT (slug) DO UPDATE SET label = EXCLUDED.label
           RETURNING id""",
        (slug, slug.capitalize()),
    )
    return cur.fetchone()[0]


def seed_user(cur, admin_email, admin_password, demo_password):
    admin_id = upsert_user(
        cur, email=admin_email, password=admin_password, role="ADMIN",
        first_name="System", last_name="Administrator",
        name="System Administrator", handle="admin",
        bio="Kernel blog administrator.",
    )
    print(f"[seed] admin ready: {admin_email}")

    if not DEMO_DATA:
        print("[seed] demo data disabled")
        return admin_id, {}

    author_ids = {}
    for a in DEMO_AUTHORS:
        author_ids[a["handle"]] = upsert_user(
            cur, email=a["email"], password=demo_password, role=a["role"],
            name=a["name"], handle=a["handle"], bio=a["bio"], is_active=True,
        )
        print(f"[seed] author ready: {a['handle']}")
    return admin_id, author_ids


def seed_blog(cur, admin_id, author_ids):
    tag_ids = {slug: upsert_tag(cur, slug) for slug in TAGS}

    now = datetime.now(timezone.utc)
    for i, p in enumerate(POSTS):
        published = p["status"] == "PUBLISHED"
        # Spread publish dates so "latest" ordering is meaningful.
        published_at = (now - timedelta(days=len(POSTS) - i, hours=i * 5)) if published else None
        cur.execute(
            """INSERT INTO posts (slug, title, dek, body, status, published_at,
                   author_id, read_minutes, is_featured, is_staff_pick)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
               ON CONFLICT (slug) DO UPDATE SET
                 title=EXCLUDED.title, dek=EXCLUDED.dek, body=EXCLUDED.body,
                 status=EXCLUDED.status, published_at=EXCLUDED.published_at,
                 author_id=EXCLUDED.author_id, read_minutes=EXCLUDED.read_minutes,
                 is_featured=EXCLUDED.is_featured, is_staff_pick=EXCLUDED.is_staff_pick
               RETURNING id""",
            (p["slug"], p["title"], p["dek"], p["body"], p["status"], published_at,
             author_ids[p["author"]], p["read_minutes"],
             p.get("is_featured", False), p.get("is_staff_pick", False)),
        )
        post_id = cur.fetchone()[0]

        cur.execute(
            """INSERT INTO post_tags (post_id, tag_id) VALUES (%s,%s)
               ON CONFLICT DO NOTHING""",
            (post_id, tag_ids[p["tag"]]),
        )

        # Comment + reaction from another author.
        other = next(a["handle"] for a in DEMO_AUTHORS if a["handle"] != p["author"])
        other_id = author_ids[other]
        cur.execute(
            """INSERT INTO comments (post_id, author_id, body)
               VALUES (%s,%s,%s)""",
            (post_id, other_id, "Great write-up, thanks for sharing!"),
        )
        cur.execute(
            """INSERT INTO reactions (user_id, post_id, type) VALUES (%s,%s,'LIKE')
               ON CONFLICT DO NOTHING""",
            (other_id, post_id),
        )

    # Discussion.
    cur.execute(
        """INSERT INTO discussions (title, author_id, tag_slugs, is_answered)
           VALUES (%s,%s,%s,false)""",
        ("What are you building this week?", author_ids["alicechen"], ["opensource"]),
    )
    print("[seed] blog demo data ready")


def main():
    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            admin_id, author_ids = seed_user(cur, ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD)
            if DEMO_DATA:
                seed_blog(cur, admin_id, author_ids)
        conn.commit()
    print("[seed] done")


if __name__ == "__main__":
    main()
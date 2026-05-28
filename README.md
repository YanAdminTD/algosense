# AlgoSense — Trading Signal & Journal MVP

> ⚠️ **Educational demo trading tool. NOT financial advice. No profit guaranteed.**

AI-powered trading assistant for manual trading education, signal tracking, and trade journaling.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind CSS 4 |
| Database | Supabase (PostgreSQL + RLS + Realtime) |
| Auth | Supabase Auth |
| AI Review | OpenAI GPT-4o (server-side only) |
| Signal Engine | Python FastAPI (optional, separate service) |
| Deployment | Vercel |

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/your-username/algosense.git
cd algosense
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in your values:

```
NEXT_PUBLIC_SUPABASE_URL=      → Supabase Dashboard → Settings → API → Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY= → Supabase Dashboard → Settings → API → anon/public key
SUPABASE_SERVICE_ROLE_KEY=     → Supabase Dashboard → Settings → API → service_role key
OPENAI_API_KEY=                → platform.openai.com/api-keys
NEXT_PUBLIC_API_URL=           → http://localhost:8000 (local) or your Railway URL
NEXT_PUBLIC_DEMO_MODE=true     → use mock data without Supabase
```

### 3. Set up Supabase database

**Option A — Supabase Dashboard:**
1. Go to your Supabase project → SQL Editor → New Query
2. Paste the entire contents of `supabase/migrations/001_initial_schema.sql`
3. Click Run

**Option B — Supabase CLI:**
```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push
```

### 4. Enable Supabase Realtime

In Supabase Dashboard → Database → Replication:
- Toggle ON: `signals` table
- Toggle ON: `trades` table

### 5. Enable Supabase Auth

In Supabase Dashboard → Authentication → Providers → Email:
- Enable email provider
- For development, disable email confirmation (Confirm email → OFF)

### 6. Run locally

```bash
npm run dev
# → http://localhost:3000
```

---

## Available Scripts

```bash
npm run dev        # Start dev server (http://localhost:3000)
npm run build      # Production build
npm run start      # Start production server
npm run typecheck  # TypeScript check — zero errors required
npm run lint       # ESLint check
npm run check      # TypeScript + ESLint combined
```

---

## Project Structure

```
algosense/
├── app/
│   ├── (dashboard)/              # Route group — shared sidebar layout
│   │   ├── layout.tsx            # Sidebar + topbar navigation
│   │   ├── dashboard/page.tsx    # Market overview + active signals
│   │   ├── signals/page.tsx      # Signal engine output
│   │   ├── journal/page.tsx      # Trade journal CRUD
│   │   ├── risk/page.tsx         # Position size calculator
│   │   ├── ai-review/page.tsx    # OpenAI trade analysis
│   │   └── settings/page.tsx     # Account + API configuration
│   ├── api/
│   │   ├── signals/route.ts      # GET/POST signals
│   │   ├── trades/route.ts       # GET/POST trades
│   │   └── ai-review/route.ts    # OpenAI proxy (key never exposed)
│   ├── layout.tsx
│   ├── page.tsx                  # Redirects → /dashboard
│   └── globals.css
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser client (@supabase/ssr)
│   │   ├── server.ts             # Server client (service_role)
│   │   ├── helpers.ts            # safeQuery, auth helpers
│   │   └── index.ts              # Barrel export
│   ├── signals.ts                # Signal CRUD + realtime
│   ├── trades.ts                 # Trade CRUD + realtime
│   ├── profiles.ts               # Profile CRUD
│   └── constants.ts              # Symbols, mock data, disclaimer
├── hooks/
│   └── useSupabase.ts            # useSignals + useTrades React hooks
├── types/
│   └── database.ts               # TypeScript types (mirrors DB schema)
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── .env.example                  # Template — copy to .env.local
├── .gitignore
├── next.config.ts
├── vercel.json
└── package.json
```

---

## API Keys — Where to Paste

| Key | Where to get it | Where to paste |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL | `.env.local` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon key | `.env.local` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role | `.env.local` (server only) |
| `OPENAI_API_KEY` | platform.openai.com/api-keys | `.env.local` (server only) |

⚠️ `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` are **server-side only**. They are never prefixed with `NEXT_PUBLIC_` and are never sent to the browser.

---

## Deploy to Vercel

### Method 1 — Vercel CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

### Method 2 — GitHub + Vercel Dashboard

1. Push code to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) → Import Git Repository
3. Select your repo
4. Add environment variables (Vercel Dashboard → Project → Settings → Environment Variables):

| Variable | Environment | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | All | Your Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | All | Your anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview | Your service role key |
| `OPENAI_API_KEY` | Production, Preview | Your OpenAI key |
| `NEXT_PUBLIC_API_URL` | All | Your FastAPI URL |
| `NEXT_PUBLIC_DEMO_MODE` | Production | `false` |

5. Click Deploy

---

## Supabase Setup Checklist

- [ ] Create Supabase project at [supabase.com](https://supabase.com)
- [ ] Run `supabase/migrations/001_initial_schema.sql` in SQL Editor
- [ ] Enable Realtime for `signals` and `trades` tables
- [ ] Enable Email Auth provider
- [ ] Copy URL + keys to `.env.local`
- [ ] Verify RLS is active (done automatically by migration)

---

## GitHub Deployment Checklist

- [ ] `.env.local` is in `.gitignore` ✓
- [ ] No API keys in any committed file ✓
- [ ] `npm run typecheck` passes (0 errors) ✓
- [ ] `npm run build` passes ✓
- [ ] README has setup instructions ✓
- [ ] `git init && git add . && git commit -m "Initial commit"`
- [ ] Create repo on GitHub, push

---

## Safety Guardrails

- Every page shows an educational disclaimer
- No language guaranteeing profits anywhere in the codebase
- `OPENAI_API_KEY` is strictly server-side (API route only)
- `SUPABASE_SERVICE_ROLE_KEY` is strictly server-side
- RLS policies ensure users only access their own data
- Demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) works without any API keys

---

*AlgoSense is an educational tool for demo trading only. It does not provide financial advice and does not guarantee trading profits.*

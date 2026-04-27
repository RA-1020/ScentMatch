<div align="center">

<br />

```
███████╗ ██████╗███████╗███╗   ██╗████████╗███╗   ███╗ █████╗ ████████╗ ██████╗██╗  ██╗
██╔════╝██╔════╝██╔════╝████╗  ██║╚══██╔══╝████╗ ████║██╔══██╗╚══██╔══╝██╔════╝██║  ██║
███████╗██║     █████╗  ██╔██╗ ██║   ██║   ██╔████╔██║███████║   ██║   ██║     ███████║
╚════██║██║     ██╔══╝  ██║╚██╗██║   ██║   ██║╚██╔╝██║██╔══██║   ██║   ██║     ██╔══██║
███████║╚██████╗███████╗██║ ╚████║   ██║   ██║ ╚═╝ ██║██║  ██║   ██║   ╚██████╗██║  ██║
╚══════╝ ╚═════╝╚══════╝╚═╝  ╚═══╝   ╚═╝   ╚═╝     ╚═╝╚═╝  ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝
```

### Find your scent. Not the price tag.

**Discover affordable dupes for luxury fragrances — powered by 70,000+ scents.**

<br />

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

<br />

</div>

---

## What is ScentMatch?

ScentMatch is a **fragrance dupe discovery platform** built for people who love great scents but won't pay luxury prices. Search from a database of 70,000+ fragrances, find algorithmically matched dupes, compare side-by-side, and let the community validate what actually smells the same.

No ads. No affiliate spam. Just scent.

---

## Features

```
🔍  Smart Search          — Autocomplete across 70K+ fragrances with instant results
🧬  Algo Dupes            — Weighted similarity scoring across notes, accords & DNA
🤝  Community Dupes       — Upvote / downvote community-submitted matches
⚖️   Side-by-Side Compare  — Full fragrance comparison with note diff highlighting
💰  Price Intel           — See what dupes actually cost across retailers
🗂️   Collections           — Save your wishlist, wardrobe, and dupes to your profile
👤  Auth                  — Email + Google OAuth via Supabase
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16.2 — App Router, Server Components, TypeScript |
| **Styling** | Tailwind CSS v4 (CSS-first `@theme`) + shadcn/ui v4 |
| **Animation** | GSAP 3, Motion (Framer), Lenis smooth scroll |
| **Database** | Supabase PostgreSQL — 18 tables, RLS, stored procedures |
| **Auth** | Supabase Auth — email/password + Google OAuth |
| **ORM / Client** | `@supabase/ssr` 0.10.2 — server + browser clients |
| **Validation** | Zod v4 |
| **Deployment** | Vercel |

---

## Project Structure

```
scentmatch/
├── src/
│   ├── app/
│   │   ├── (app)/              # Authenticated routes
│   │   │   ├── fragrance/[id]/ # Fragrance detail + dupes
│   │   │   ├── compare/        # Side-by-side compare
│   │   │   ├── discover/       # Browse & explore
│   │   │   ├── collections/    # Saved fragrances
│   │   │   └── profile/        # User profile
│   │   ├── (auth)/             # Login / Register
│   │   ├── (marketing)/        # Public pages + search
│   │   └── api/                # API route handlers
│   ├── components/
│   │   ├── ui/                 # shadcn primitives
│   │   ├── features/           # App-specific shared components
│   │   ├── homepage/           # Landing page sections
│   │   └── layout/             # Nav + Footer
│   ├── lib/
│   │   ├── supabase/           # Browser + server clients
│   │   ├── api/                # Fetch utils + schemas
│   │   └── validations/        # Zod schemas
│   └── types/                  # Database + domain types
└── public/                     # Static assets + fonts
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project with the schema applied
- (Optional) Google OAuth credentials for social login

### 1. Clone & Install

```bash
git clone https://github.com/RA-1020/ScentMatch.git
cd ScentMatch/scentmatch
npm install
```

### 2. Environment Variables

Create `scentmatch/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Available Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run lint         # ESLint
npm run type-check   # TypeScript check (no emit)
npm run gen:types    # Regenerate Supabase types from linked project
```

---

## Database

ScentMatch runs on a 18-table PostgreSQL schema in Supabase:

```
brands → fragrances → notes / accords / perfumers / seasons / occasions
                   → fragrance_notes / fragrance_accords (junction)
                   → price_listings → retailers
                   → dupe_pairs → dupe_votes
users → collections → collection_items
```

Similarity scoring is computed via weighted stored procedures across note overlap, accord alignment, gender classification, and concentration type.

---

<div align="center">

Built with obsession, not budget.


**[Rohaanahmad1020@gmail.com](mailto:Rohaanahmad1020@gmail.com)**




</div>

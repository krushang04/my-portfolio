# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A full-stack personal portfolio built on the Next.js App Router. The public site renders portfolio content (profile, projects, skills, experience, education, quotes, about) sourced from a PostgreSQL database via Prisma. An authenticated admin dashboard at `/admin` provides CRUD management of all that content. Images are stored on Cloudinary.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # prisma generate + next build (Prisma client is generated as part of build)
npm run start    # Serve the production build
npm run lint     # next lint (ESLint 9, eslint-config-next)

# Database (Prisma + PostgreSQL)
npx prisma migrate dev --name <name>   # Create + apply a migration in dev
npx prisma generate                    # Regenerate the Prisma client after schema changes
npx prisma studio                      # Browse/edit the DB in a GUI

# Create the admin user (edit credentials inside the script first)
node scripts/create-admin.js
```

There is no test suite. Node version is pinned via Volta to 20.20.2.

Required env vars (`.env.local`): `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL`, and Cloudinary credentials — `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (the README's `CLOUDINARY_URL` form is not what the server code reads).

## Architecture

**Data flow.** For each content type there is a Prisma model → a REST route under `src/app/api/<resource>/` (collection `route.ts` for GET/POST, `[id]/route.ts` for GET/PUT/DELETE) → a typed client wrapper in [src/lib/api.ts](src/lib/api.ts) (axios instance with `baseURL: '/api'`, exposes `projectsApi`, `skillsApi`, `generalSkillsApi`, `profileApi`) → consumed by public section components and admin forms. When adding a resource, follow this full chain.

**Prisma schema** ([prisma/schema.prisma](prisma/schema.prisma)) is the source of truth for the data model. Notable shapes: `Project` ↔ `Skill` is many-to-many (skills auto-created on project save if they don't exist by name); `GeneralSkill` is a separate model for the standalone Skills section (with `level`/`order`); singleton rows `About` and `SiteSettings` both use a hardcoded `id = "1"`. `SiteSettings` (title/description/keywords/darkModeDefault/animationsEnabled) drives site metadata and defaults.

**Prisma client — two patterns exist, prefer the singleton.** [src/lib/prisma.ts](src/lib/prisma.ts) exports a global singleton that avoids exhausting connections during dev hot-reload. Some older API routes (e.g. [src/app/api/projects/route.ts](src/app/api/projects/route.ts)) instead call `new PrismaClient()` directly at module scope — do not copy that; import the singleton from `@/lib/prisma`.

**Auth.** NextAuth with the Credentials provider and JWT session strategy ([src/lib/auth.ts](src/lib/auth.ts)). Passwords are bcrypt-hashed. The user `role` is threaded into the JWT and session via callbacks. Sign-in page is `/admin/login`. Route protection is enforced by [src/middleware.ts](src/middleware.ts), which applies `withAuth` to `/admin/:path*` — any new admin page is protected automatically; **API routes are NOT covered by the middleware and are unauthenticated unless they check the session themselves.**

**App structure.** `src/app/` — public pages (`/`, `about`, `projects`), the `admin/` dashboard, and `api/` routes. The root [src/app/layout.tsx](src/app/layout.tsx) is a server component that fetches `SiteSettings` + `Profile` directly via Prisma to build `generateMetadata`, and wraps children in `AuthProvider` (NextAuth session), `ClientLayout`, and a `sonner` Toaster.

**Components.** `src/components/sections/` — public homepage sections (Hero, Projects, Skills, Experience, Education, Quotes, Contact). `src/components/admin/` — dashboard layout + entity forms (ProjectForm, ExperienceForm, etc.). `src/components/ui/` — shadcn-style primitives (config in `components.json`; Radix + `class-variance-authority` + `tailwind-merge`, see the `cn` helper in [src/lib/utils.ts](src/lib/utils.ts)). Profile data is shared client-side via [src/lib/context/ProfileContext.tsx](src/lib/context/ProfileContext.tsx) (`useProfile` hook).

**Images.** Uploaded through the admin UI to Cloudinary. Server-side upload/delete logic in [src/lib/cloudinary-server.ts](src/lib/cloudinary-server.ts), exposed via `api/upload` and `api/upload/delete`. `next.config.ts` sets `images.unoptimized: true` and allows any HTTPS remote host, so Next.js image optimization is bypassed.

## Conventions

- Path alias `@/*` → `./src/*`.
- `"use client"` is required for any component using hooks/context/state; sections and forms are client components, layouts and API routes are server-side.
- Styling is Tailwind (config `tailwind.config.js`, v3); theming via `next-themes` with a `ThemeProvider` and dark mode default controlled by `SiteSettings.darkModeDefault`.

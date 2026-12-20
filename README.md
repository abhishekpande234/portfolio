# Abhishek Pande, portfolio

A static portfolio built with Astro, TypeScript and Tailwind CSS. No backend. Fonts are self-hosted.

## Run it locally

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
npm run check      # type-check Astro and TypeScript
```

Node 20.3 or newer is required (`.nvmrc` says 20).

## Where things live

| What | Where |
|---|---|
| Name, links, jobs, education, skills, about text | `src/site.ts` |
| Projects and case studies | `src/content/projects/*.md` |
| Home page | `src/pages/index.astro` |
| Case study page template | `src/pages/projects/[slug].astro` |
| Shared canvas demo (two phones) | `src/components/CanvasDemo.astro` |
| Spider-Man Easter eggs | `src/components/EasterEggs.astro` and the end of `src/styles/global.css` |
| Colours and type | `src/styles/global.css` (CSS variables, light and dark) |
| Resume PDF, social image, favicon | `public/` |

## Add a project

Add one file in `src/content/projects/`, for example `my-app.md`:

```md
---
title: My App
order: 4                 # lower numbers come first; the first project is shown large
kind: Personal           # or Professional
stack: Flutter, Firebase
summary: One or two sentences for the card.
note: One honest line under the summary (optional).
description: SEO description for the case study page.
role: Your role (optional).
links:                   # optional
  - label: Play Store
    href: https://play.google.com/store/apps/details?id=...
screenshots:             # optional; images go in src/assets/projects/<name>/
  - src: ../../assets/projects/my-app/home.png
    alt: What the screen shows.
---

## Problem
...
## What I built
...
## My role
...
## Architecture
...
## The hard problem
...
## What I would improve
...
```

Every `##` heading becomes an entry in the "On this page" list. Leave a section out and it simply does not appear.

Set `draft: true` to hide a project everywhere (home page, sitemap, its own page). `ind-niyam.md` is a draft. When the package is live on pub.dev, delete `draft: true` and add a pub.dev link under `links`.

## Screenshots

Put images in `src/assets/projects/<project>/` and list them under `screenshots:`. Astro resizes them, serves modern formats and lazy-loads them. Use real screenshots of the app only.

## Deploy

1. Push this repo to GitHub.
2. **Vercel:** import the repo. Framework preset "Astro". No settings to change.
   **Cloudflare Pages:** create a project from the repo. Build command `npm run build`, output directory `dist`, and set the environment variable `NODE_VERSION=20`.
3. The live address is `https://abhishekpande.vercel.app`, set as the default in `astro.config.mjs`. When you move to a custom domain, set the environment variable `SITE_URL` (for example `https://abhishekpande.dev`) and redeploy. It feeds the canonical links, sitemap, Open Graph tags and structured data.

## The resume PDF

`public/abhishek-pande-resume.pdf` is a copy of the resume without a phone number, because anything in `public/` is downloadable by anyone. Do not put the original resume there. The original is git-ignored.

## Easter eggs

- A spider hangs from a thread at the right edge. The thread lengthens as you scroll.
- Press the spider to arm its web-shooter, then click anywhere to shoot a web. Press Esc or the spider again to stop.
- Buttons show spider-sense tingle lines on hover and keyboard focus.
- The Konami code (up, up, down, down, left, right, left, right, B, A) spreads webs over the corners.
- The tab title changes when you switch away, and the console has a message.

All of it is original artwork in the site's own colours. With "reduce motion" on, nothing animates.

## Checks

Lighthouse mobile on the home page: 100 performance, 100 accessibility, 100 best practices, 100 SEO (measured locally against `npm run preview`).

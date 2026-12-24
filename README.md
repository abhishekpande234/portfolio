# Abhishek Pande, portfolio

A static portfolio built with Astro and TypeScript, designed as a code editor. No backend. Fonts are self-hosted.

## Run it locally

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
npm run check      # type-check Astro and TypeScript
npm test           # check the ported rules against the apps' own fixtures, and the editor's lists
```

Node 20.3 or newer is required (`.nvmrc` says 20).

## Two versions

- **Version 1** is kept on the branch `version-1`: one long page, warm colours.
- **Version 2** is the portfolio as a code editor. It is live, on `main`. New work on it happens on `version-2` and is merged into `main`.

Vercel puts whatever is on `main` online. The words live in `src/content/projects/` and `src/site.ts` in both versions.

## Where things live

| What | Where |
|---|---|
| Name, links, jobs, education, skills, about text | `src/site.ts` |
| Projects and case studies | `src/content/projects/` (`.md`, or `.mdx` when a page uses demos) |
| The list of files in the explorer | `src/files.ts` (projects are added by themselves) |
| Known issues, live demo list, skill search words | `src/data/editor.ts` |
| System diagrams and debugger journeys | `src/data/architecture.ts` |
| The editor window around every page | `src/layouts/Editor.astro`, `src/styles/editor.css` |
| The pages inside it | `src/pages/`, `src/components/`, `src/styles/pages.css` |
| Tabs, links and the back button | `src/scripts/pages.ts` |
| Side bar, debugger, terminal, search box, spider | `side.ts`, `debug.ts`, `terminal.ts`, `palette.ts`, `spider.ts` in `src/scripts/` |
| Demos | `src/scripts/demos/`, with their rules in `src/lib/` |
| Colours (dark, light, friendly neighbourhood) | the top of `src/styles/editor.css`. Dark is the default |
| Resume PDF, social image, favicon | `public/` |

Every file in the explorer is a real page with its own address, complete in HTML. Inside the editor, a link fetches the next page and keeps the open ones, so a drawing or a paused film is still there when you come back.

On phones the side bar is a drawer, the activity bar sits at the bottom, and the debugger docks above it. The query that decides this is in two places, `compact` in `src/scripts/util.ts` and the phone section of `src/styles/editor.css`. Keep them the same.

## Add a project

Add one file in `src/content/projects/`, for example `my-app.md`:

```md
---
title: My App
order: 4                 # lower numbers come first
kind: Personal           # or Professional
stack: Flutter, Firebase
summary: One or two sentences for the card.
note: One honest line under the summary (optional).
only: What makes it different, in one sentence. Shown highlighted (optional).
flow:                    # optional, drawn as steps on the project page
  - title: You draw
    text: One short sentence.
    icon: touch          # used by version 1 only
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

Every `##` heading becomes an entry in the outline at the left. Leave a section out and it simply does not appear.

Set `draft: true` to hide a project everywhere (home page, sitemap, its own page). `ind-niyam.md` is a draft. When the package is live on pub.dev, delete `draft: true` and add a pub.dev link under `links`.

## Screenshots

Put images in `src/assets/projects/<project>/` and list them under `screenshots:`. Astro resizes them, serves modern formats and lazy-loads them. Use real screenshots of the app only.

## The Stet film

`public/video/stet-demo.mp4` is a smaller copy (1080p, about 5 MB) of `demo-video/out/stet-wide.mp4` in the Stet Android repo. It only downloads when someone presses play. After rendering a new version, replace the file, and update the captions in `stet-demo.en.vtt` and the chapter times in `StetVideo.astro` if the scenes moved.

## The demos run the real rules

`src/lib/stet-rules.ts` and `src/lib/canvas-order.ts` are ports of the apps' own code. `tests/` holds copies of the fixtures those apps test against. When a rule changes in an app, copy the fixture again and run `npm test`.

## Deploy

1. Push this repo to GitHub.
2. **Vercel:** import the repo. Framework preset "Astro". No settings to change.
   **Cloudflare Pages:** create a project from the repo. Build command `npm run build`, output directory `dist`, and set the environment variable `NODE_VERSION=20`.
3. The live address is `https://abhishekpande.vercel.app`, set as the default in `astro.config.mjs`. When you move to a custom domain, set the environment variable `SITE_URL` (for example `https://abhishekpande.dev`) and redeploy. It feeds the canonical links, sitemap, Open Graph tags and structured data.

## The resume PDF

`public/abhishek-pande-resume.pdf` is a copy of the resume without a phone number, because anything in `public/` is downloadable by anyone. Do not put the original resume there. The original is git-ignored.

## Easter eggs

- A spider hangs from a thread at the right edge. On wide screens the thread lengthens as you scroll.
- Press the spider to arm its web-shooter, then click anywhere to shoot a web. Press Esc or the spider again to stop.
- The Konami code (up, up, down, down, left, right, left, right, B, A) shoots webs everywhere and switches to the red and blue theme. The terminal command `web` arms the web-shooter too.
- The tab title changes when you switch away, and the console has a message.

All of it is original artwork in the site's own colours. With "reduce motion" on, nothing animates.

## Checks

Lighthouse mobile, measured locally against `npm run preview`: 100 for performance, accessibility, best practices and SEO on the home, Stet, Snuggle Sync and skills pages.

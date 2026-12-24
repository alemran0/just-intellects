# JUST ResearchBrain

An independent, student-native research discovery and institutional directory platform for **Jashore University of Science and Technology (যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়)** — featuring a real multi-layer 3D parallax centerpiece of the iconic **Odommo '71 (অদম্য'৭১)** monument.

## Features

- **Odommo '71 3D Parallax Hero** — Multi-layer alpha-transparent cutout extracted from the user-supplied artwork (`public/odommo/`), rendered with pointer-driven 3D tilt, scroll parallax, dynamic drop shadows, reduced-motion support, and a full monument symbolism modal.
- **Faculty & Supervisor Directory** (`/faculty`, `/faculty/:username`) — All **378 faculty profiles** across **8 faculties & 38 departments**, filterable by department, rank, research topic, and study leave status, with linked publications, funded projects, education, academic roles, and 1-click cold email draft.
- **Indexed Publications, Projects & Theses** (`/papers`) — **4,343 journal articles**, **736 conference papers**, **138 books/chapters**, **7 patents**, **OpenAlex high-impact & OA works**, **346 funded projects**, **122 academic projects**, and **143 student theses** with APA/BibTeX citation export.
- **Domains, Trends & Analytics** (`/domains`) — Interactive Recharts dashboard from OpenAlex (`I923003605`) & JUST data: yearly works/citations, open-access share, department leaderboard, top 25 research topics, top venues, and global collaborating institutions.
- **Open Research & Thesis Gaps** (`/gaps`) — 12 curated B.Sc./M.Sc./Ph.D. research directions grounded directly in real JUST faculty supervisors and anchor literature.
- **Faculties, Departments, Labs & Clubs** (`/departments`, `/departments/:slug`) — All 8 faculties with dean messages, 38 departments, **105 research labs**, 19 academic clubs, 2 institutes, 3 research centers, and 7 industry collaborations.
- **Complete Campus Hub** (`/campus`) — Vision & Mission, Odommo '71 heritage, 23 administrative offices, 6 residential halls, 180 live notices, 85 events, 104 seminars, 172 workshops, 80 news items, academic calendar, 76 downloads, and official student portals.
- **Smart Topic Matcher, Compare & Grounded Brief** (`/planner`) — Client-side keyword matcher across supervisors/papers/labs/gaps, `localStorage` shortlist & outreach checklist, side-by-side 4-supervisor comparison table, and printable/copyable grounded research brief generator.

## Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Refresh live data from api.v2.just.edu.bd + OpenAlex
npm run scrape

# Type-check and build for production
npm run build
```

## Privacy & Data Sources

All data is fetched strictly from public endpoints (`https://api.v2.just.edu.bd/api` and `https://api.openalex.org/institutions/I923003605`). Personal fields (fingerprints, signatures, private home addresses) are explicitly excluded during scraping (`scripts/scrape_just.py`).

## Developers

- **MALEK AHMED**
- **AL EMRAN**

## Deploying to Vercel

This project includes `vercel.json` for client-side SPA routing rewrites. Deploy directly via `vercel` or by importing this repository on Vercel with build command `npm run build` and output directory `dist`.

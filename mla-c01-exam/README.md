# WhoJoshi examprep

Exam-style practice site for the questions in this repository. Built with
React, Vite, Tailwind and shadcn/ui.

```bash
npm install
npm run dev
```

The first `npm run dev` converts the raw JSON in the parent folder into
`public/exams` (not committed) and `src/data/catalog.json`. Run `npm run data`
to refresh both after the source data changes.

Questions without gradable options (hotspot, drag and drop, simulations) are
left out. The MLA-C01 hotspots are the exception: their answers are transcribed
in `scripts/build-questions.mjs`.

## Deploying to Vercel

Import the repository. The Root Directory can be the repository root or this
folder; each has its own `vercel.json`. With this folder, keep "Include files
outside the root directory in the Build Step" enabled, because the build reads
the exam JSON from the folders next to it.

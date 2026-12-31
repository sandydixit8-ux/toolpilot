# Blog publishing queue

Drop the 20 pillar articles here as Markdown files, then publish them in daily
batches with `scripts/publish-blog-batch.ts`. The script stores each post in the
database, adds the FAQ rows that render as `FAQPage` JSON-LD, and can deploy and
ping IndexNow. See the main repo `README` / script header for the full flag list.

Files starting with `_` or `.` are ignored (so `_TEMPLATE.md` is not queued).

## File format

One `.md` file per post. The filename becomes the slug if `slug:` is omitted,
but setting it explicitly is recommended.

```markdown
---
title: "How to Edit AI-Drafted Articles So They Read Naturally and Clearly"
slug: "how-to-edit-ai-drafted-articles-so-they-read-naturally-and-clearly"
excerpt: "A 1-2 sentence summary shown on cards, search results and as the Quick Answer."
seoTitle: "How to Edit AI-Drafted Articles So They Read Naturally and Clearly"
seoDescription: "Meta description, around 150-160 characters."
category: "AI Tools"
author: "Sandeep Dixit"
order: 20
publishedAt: "2026-12-31"
image: "/blog-images/example.jpg"
faqs:
  - question: "First question?"
    answer: "Direct answer in 1-2 sentences."
  - question: "Second question?"
    answer: "Direct answer in 1-2 sentences."
---

## First section

Article body in Markdown. The renderer supports headings (## and ###),
paragraphs, bullet/numbered lists, tables, bold, links and blockquotes.
```

`publishedAt`, `order`, `image` and `author` are optional. `author` defaults to
`Sandeep Dixit`.

## Supported values

- **category**: any of the blog category names or slugs —
  `Guides`, `Calculators`, `PDF Tools`, `Image Tools`, `Career Tools`,
  `Business Tools`, `Developer Tools`, `AI Tools`, `Translation Tools`,
  `Video Tools` (or their slugs `guides`, `calculators`, `pdf`, `image`,
  `career`, `business`, `developer`, `ai`, `translation`, `video`).
  Unknown names are created as new categories; prefer the list above.
- **faqs**: YAML list as shown above, or a single-line JSON array:
  `faqs: [{"question":"...","answer":"..."}]`
- **publishedAt**: ISO date (`2026-12-31`) or full timestamp. If omitted, the
  script uses the run time (or `--date`). When publishing a batch, posts are
  spaced one minute apart so their order on `/blog` is deterministic.
- **order**: lower numbers publish first. If omitted, files are queued
  alphabetically by filename.
- **seoTitle / seoDescription**: optional; fall back to `title` / `excerpt`.
- **image**: optional; stored as `featuredImage`.

A `.json` file with the same fields (plus `content` for the Markdown body) is
also accepted.

## Validation rules

Every file is checked before anything is written:

- Required: `title`, `slug`, `excerpt`, `seoDescription`, `category`, body,
  at least one FAQ with both question and answer.
- Slug must be lowercase letters, numbers and hyphens.
- Body must be at least 600 words to be indexable (`isBlogIndexable` in
  `src/lib/indexing.ts`). Below 1,000 words prints a warning against the
  pillar target, but still publishes.

If any file fails validation, the script exits without changing the database.

## Publishing workflow (2-3 posts/day)

```powershell
# Preview the next 3 without writing to the DB
npm run blog:publish:dry

# Publish the next 3 posts
npm run blog:publish

# Publish the next 3, deploy to production, then ping IndexNow
npx tsx scripts/publish-blog-batch.ts --limit 3 --deploy

# Check the queue again (already published posts are skipped)
npm run blog:publish:dry
```

Useful variations:

```powershell
npx tsx scripts/publish-blog-batch.ts --limit 2 --date 2026-12-31
npx tsx scripts/publish-blog-batch.ts --all           # publish everything
npx tsx scripts/publish-blog-batch.ts --update        # refresh published posts
npx tsx scripts/publish-blog-batch.ts --ping          # ping IndexNow after manual deploy
npx tsx scripts/publish-blog-batch.ts --dir some/dir  # read from another folder
```

After each batch:

1. `--deploy` runs `vercel --prod --yes` and pings IndexNow for the new URLs.
2. In Google Search Console, run **URL Inspection → Request Indexing** for each
   new `/blog/<slug>` URL.
3. Validate one or two URLs in the Rich Results Test (Article + FAQPage).
4. Resubmit `sitemap.xml` in GSC once all 20 posts are live.

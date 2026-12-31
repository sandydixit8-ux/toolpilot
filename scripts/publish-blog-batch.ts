/**
 * Publish blog posts from `content/blog/` in daily batches.
 *
 * Each post is a Markdown file with frontmatter (or a .json file):
 *
 *   ---
 *   title: "How to Edit AI-Drafted Articles So They Read Naturally and Clearly"
 *   slug: "how-to-edit-ai-drafted-articles-so-they-read-naturally-and-clearly"
 *   excerpt: "One or two sentences shown in search results and as the Quick Answer."
 *   seoTitle: "How to Edit AI-Drafted Articles So They Read Naturally and Clearly"
 *   seoDescription: "Meta description, ~150-160 characters."
 *   category: "AI Tools"          # name or slug from the blog categories
 *   author: "Sandeep Dixit"       # optional, defaults to Sandeep Dixit
 *   order: 16                     # optional queue position
 *   publishedAt: "2026-12-31"     # optional; --date overrides
 *   image: "/blog-images/x.jpg"   # optional featured image
 *   faqs:
 *     - question: "Question?"
 *       answer: "Answer."
 *   ---
 *
 *   ## Article body in Markdown ...
 *
 * The script validates every file before touching the database, publishes the
 * next N unpublished files (default 3), stores FAQs as FAQ rows (which the blog
 * page renders as FAQPage JSON-LD), and can optionally run a production deploy
 * and ping IndexNow for the new URLs.
 *
 * Usage:
 *   npx tsx scripts/publish-blog-batch.ts --dry-run
 *   npx tsx scripts/publish-blog-batch.ts --limit 3
 *   npx tsx scripts/publish-blog-batch.ts --limit 3 --deploy
 *   npx tsx scripts/publish-blog-batch.ts --all --date 2026-12-31
 *
 * Flags:
 *   --limit N        publish at most N posts this run (default 3)
 *   --all            publish every unpublished file (ignores --limit)
 *   --date YYYY-MM-DD  set publishedAt for posts published in this run
 *   --update         also refresh posts that are already PUBLISHED
 *   --dry-run        validate and print the batch without writing to the DB
 *   --deploy         run `vercel --prod --yes` after publishing, then ping IndexNow
 *   --ping           ping IndexNow without deploying (only after a manual deploy)
 *   --dir PATH       read posts from PATH instead of content/blog
 *   --help           show this message
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const SITE = "https://www.toolpilotpro.in";
const INDEXNOW_KEY = "7f3a9c2e5b8d416fe0a1c6d94b2e8350";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const MIN_WORDS = 600; // matches BLOG_MIN_WORDS in src/lib/indexing.ts
const PILLAR_TARGET_WORDS = 1000;

interface Faq {
  question: string;
  answer: string;
}

interface SourcePost {
  file: string;
  title: string;
  slug: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  content: string;
  author: string;
  category: string;
  image: string | null;
  publishedAt: string | null;
  order: number;
  faqs: Faq[];
  words: number;
  warnings: string[];
}

interface Options {
  limit: number;
  all: boolean;
  date: string | null;
  update: boolean;
  dryRun: boolean;
  deploy: boolean;
  ping: boolean;
  dir: string;
  help: boolean;
}

const KNOWN_CATEGORIES = [
  { slug: "guides", name: "Guides" },
  { slug: "calculators", name: "Calculators" },
  { slug: "pdf", name: "PDF Tools" },
  { slug: "image", name: "Image Tools" },
  { slug: "career", name: "Career Tools" },
  { slug: "business", name: "Business Tools" },
  { slug: "developer", name: "Developer Tools" },
  { slug: "ai", name: "AI Tools" },
  { slug: "translation", name: "Translation Tools" },
  { slug: "video", name: "Video Tools" },
];

function parseArgs(argv: string[]): Options {
  const has = (name: string) => argv.includes(`--${name}`);
  const value = (name: string): string | null => {
    const i = argv.indexOf(`--${name}`);
    if (i < 0) return null;
    const next = argv[i + 1];
    return next && !next.startsWith("--") ? next : null;
  };
  const limitRaw = value("limit");
  const limit = limitRaw ? Number.parseInt(limitRaw, 10) : 3;
  return {
    limit: Number.isFinite(limit) && limit > 0 ? limit : 3,
    all: has("all"),
    date: value("date"),
    update: has("update"),
    dryRun: has("dry-run"),
    deploy: has("deploy"),
    ping: has("ping"),
    dir: value("dir") ?? "content/blog",
    help: has("help"),
  };
}

function printHelp() {
  console.log(
    [
      "Publish blog posts from content/blog in batches.",
      "",
      "  npx tsx scripts/publish-blog-batch.ts --dry-run",
      "  npx tsx scripts/publish-blog-batch.ts --limit 3",
      "  npx tsx scripts/publish-blog-batch.ts --limit 3 --deploy",
      "  npx tsx scripts/publish-blog-batch.ts --all --date 2026-12-31",
      "",
      "Flags: --limit N, --all, --date YYYY-MM-DD, --update, --dry-run,",
      "       --deploy, --ping, --dir PATH, --help",
    ].join("\n")
  );
}

// ---------------------------------------------------------------------------
// Frontmatter / file parsing
// ---------------------------------------------------------------------------

function parseScalar(raw: string): string | number | boolean {
  const v = raw.trim();
  if (v === "") return "";
  if (v.startsWith('"') && v.endsWith('"')) {
    try {
      return JSON.parse(v);
    } catch {
      return v.slice(1, -1);
    }
  }
  if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

function splitKeyValue(line: string): { key: string; value: string } | null {
  const m = line.match(/^([A-Za-z_][\w-]*):(?:\s+(.*))?$/);
  if (!m) return null;
  return { key: m[1], value: (m[2] ?? "").trim() };
}

function parseFaqList(lines: string[]): unknown[] {
  const items: Record<string, string>[] = [];
  let current: Record<string, string> | null = null;
  let lastKey: string | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("-")) {
      if (current) items.push(current);
      current = {};
      lastKey = null;
      const rest = line.replace(/^-\s*/, "");
      const kv = splitKeyValue(rest);
      if (kv) {
        const val = parseScalar(kv.value);
        current[kv.key] = String(val);
        lastKey = kv.key;
      }
      continue;
    }
    if (!current) continue;
    const kv = splitKeyValue(line);
    if (kv) {
      const val = parseScalar(kv.value);
      current[kv.key] = String(val);
      lastKey = kv.key;
    } else if (lastKey) {
      current[lastKey] = `${current[lastKey]} ${line}`.trim();
    }
  }
  if (current) items.push(current);
  return items;
}

function parseFrontmatter(source: string): { data: Record<string, unknown>; body: string } {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  if (lines[0]?.trim() !== "---") {
    throw new Error("missing frontmatter: file must start with a '---' line");
  }
  let close = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---") {
      close = i;
      break;
    }
  }
  if (close < 0) throw new Error("unterminated frontmatter: add a closing '---' line");

  const data: Record<string, unknown> = {};
  const fm = lines.slice(1, close);

  for (let i = 0; i < fm.length; ) {
    const line = fm[i];
    if (!line.trim() || line.trim().startsWith("#")) {
      i++;
      continue;
    }
    if (/^\s/.test(line)) {
      throw new Error(`unexpected indented line in frontmatter: "${line.trim()}"`);
    }
    const kv = splitKeyValue(line.trim());
    if (!kv) throw new Error(`cannot parse frontmatter line: "${line}"`);
    const key = kv.key;
    let rest = kv.value;
    i++;

    if (rest === "") {
      // Collect the indented block (or blank lines) that belongs to this key.
      const block: string[] = [];
      while (i < fm.length && (fm[i].trim() === "" || /^\s/.test(fm[i]))) {
        block.push(fm[i]);
        i++;
      }
      while (block.length && block[block.length - 1].trim() === "") block.pop();
      if (!block.length) {
        data[key] = "";
        continue;
      }
      const first = block[0].trim();
      if (first.startsWith("[")) {
        const raw = block.join("\n").trim();
        try {
          data[key] = JSON.parse(raw);
        } catch (err) {
          throw new Error(`invalid JSON array for '${key}': ${(err as Error).message}`);
        }
      } else if (first.startsWith("-")) {
        data[key] = parseFaqList(block);
      } else {
        data[key] = block.map((l) => l.trim()).join(" ");
      }
      continue;
    }

    if (rest === "|" || rest === "|-" || rest === ">" || rest === ">-") {
      const folded = rest.startsWith(">");
      const block: string[] = [];
      while (i < fm.length && (fm[i].trim() === "" || /^\s/.test(fm[i]))) {
        block.push(fm[i]);
        i++;
      }
      while (block.length && block[block.length - 1].trim() === "") block.pop();
      const text = block.map((l) => l.trim());
      data[key] = folded ? text.join(" ").replace(/\s+/g, " ").trim() : text.join("\n");
      continue;
    }

    if (rest.startsWith("[")) {
      // JSON flow array, possibly spanning several lines.
      let raw = rest;
      let parsed: unknown = null;
      let ok = false;
      while (true) {
        try {
          parsed = JSON.parse(raw);
          ok = true;
          break;
        } catch {
          if (i >= fm.length) break;
          raw += "\n" + fm[i].trim();
          i++;
        }
      }
      if (!ok) throw new Error(`invalid JSON array for '${key}'`);
      data[key] = parsed;
      continue;
    }

    // Strip a trailing inline comment only when the value is unquoted.
    if (!rest.startsWith('"') && !rest.startsWith("'")) {
      const hash = rest.indexOf(" #");
      if (hash >= 0) rest = rest.slice(0, hash).trim();
    }
    data[key] = parseScalar(rest);
  }

  const body = lines.slice(close + 1).join("\n").trim();
  return { data, body };
}

function asString(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function countWords(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_>`|~]/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain ? plain.split(" ").length : 0;
}

function normalizeFaqs(raw: unknown, errors: string[]): Faq[] {
  if (!Array.isArray(raw)) {
    errors.push("faqs: at least one FAQ is required (use a YAML list or a JSON array)");
    return [];
  }
  const faqs: Faq[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      errors.push(`faqs[${index}]: expected an object with question and answer`);
      return;
    }
    const obj = item as Record<string, unknown>;
    const question = asString(obj.question ?? obj.q);
    const answer = asString(obj.answer ?? obj.a);
    if (!question) errors.push(`faqs[${index}]: missing question`);
    if (!answer) errors.push(`faqs[${index}]: missing answer`);
    if (question && answer) faqs.push({ question, answer });
  });
  return faqs;
}

function parseFile(filePath: string): { post: SourcePost | null; errors: string[] } {
  const fileName = path.basename(filePath);
  const errors: string[] = [];
  const warnings: string[] = [];

  let data: Record<string, unknown> = {};
  let body = "";
  try {
    const source = fs.readFileSync(filePath, "utf8");
    if (/\.json$/i.test(fileName)) {
      const parsed = JSON.parse(source.replace(/^\uFEFF/, "")) as Record<string, unknown>;
      data = parsed;
      body = asString(parsed.content);
    } else {
      const parsed = parseFrontmatter(source);
      data = parsed.data;
      body = parsed.body;
    }
  } catch (err) {
    return { post: null, errors: [`${fileName}: ${(err as Error).message}`] };
  }

  const fileSlug = fileName.replace(/\.(md|json)$/i, "");
  const title = asString(data.title);
  const slug = (asString(data.slug) || fileSlug).toLowerCase();
  const excerpt = asString(data.excerpt);
  const seoTitle = asString(data.seoTitle) || title;
  const seoDescription = asString(data.seoDescription) || excerpt;
  const category = asString(data.category);
  const author = asString(data.author) || "Sandeep Dixit";
  const image = asString(data.image) || null;
  const publishedAt = asString(data.publishedAt) || null;
  const orderRaw = data.order;
  const order = typeof orderRaw === "number" ? orderRaw : orderRaw ? Number.parseInt(String(orderRaw), 10) : 9999;

  if (!title) errors.push(`${fileName}: title is required`);
  if (!slug) errors.push(`${fileName}: slug is required`);
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.push(`${fileName}: slug "${slug}" must be lowercase letters, numbers and hyphens only`);
  }
  if (!excerpt) errors.push(`${fileName}: excerpt is required`);
  if (!seoDescription) errors.push(`${fileName}: seoDescription is required`);
  if (!category) errors.push(`${fileName}: category is required`);
  if (!body) errors.push(`${fileName}: article body is empty`);

  if (publishedAt && Number.isNaN(new Date(publishedAt).getTime())) {
    errors.push(`${fileName}: publishedAt "${publishedAt}" is not a valid date`);
  }

  const faqErrors: string[] = [];
  const faqs = normalizeFaqs(data.faqs, faqErrors);
  errors.push(...faqErrors.map((e) => `${fileName}: ${e}`));
  const words = countWords(body);
  if (body && words < MIN_WORDS) {
    errors.push(`${fileName}: ${words} words — below the ${MIN_WORDS}-word minimum for an indexable article`);
  } else if (words > 0 && words < PILLAR_TARGET_WORDS) {
    warnings.push(`${fileName}: ${words} words — below the ${PILLAR_TARGET_WORDS}-word pillar target`);
  }

  if (errors.length) return { post: null, errors };

  return {
    post: {
      file: fileName,
      title,
      slug,
      excerpt,
      seoTitle,
      seoDescription,
      content: body,
      author,
      category,
      image,
      publishedAt,
      order: Number.isFinite(order) ? order : 9999,
      faqs,
      words,
      warnings,
    },
    errors,
  };
}

// ---------------------------------------------------------------------------
// Database / publishing
// ---------------------------------------------------------------------------

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveDateOption(raw: string | null): Date | null {
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(`--date must be YYYY-MM-DD, got "${raw}"`);
  const d = new Date(`${raw}T09:00:00.000Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`--date "${raw}" is not a valid date`);
  return d;
}

async function ensureCategory(prisma: PrismaClient, value: string, dryRun: boolean) {
  const all = await prisma.blogCategory.findMany();
  const lower = value.toLowerCase();
  const byName = all.find((c) => c.name.toLowerCase() === lower);
  if (byName) return byName;
  const bySlugValue = all.find((c) => c.slug.toLowerCase() === slugify(value) || c.slug.toLowerCase() === lower);
  if (bySlugValue) return bySlugValue;

  const known = KNOWN_CATEGORIES.find((c) => c.slug === lower || c.slug === slugify(value) || c.name.toLowerCase() === lower);
  const slug = known?.slug ?? slugify(value);
  const name = known?.name ?? value;
  const byKnownSlug = all.find((c) => c.slug === slug);
  if (byKnownSlug) return byKnownSlug;

  if (dryRun) return { id: `(new) ${slug}`, slug, name };
  return prisma.blogCategory.create({ data: { slug, name } });
}

async function pingIndexNow(urls: string[]): Promise<void> {
  if (!urls.length) return;
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: "www.toolpilotpro.in",
      key: INDEXNOW_KEY,
      keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    }),
  });
  const text = await res.text();
  console.log(`IndexNow: HTTP ${res.status} ${res.statusText} — ${urls.length} URL(s) submitted`);
  if (text) console.log(text);
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow rejected the submission (HTTP ${res.status})`);
  }
}

function deployProduction(): boolean {
  console.log("\nDeploying to production with Vercel ...");
  const result = spawnSync("npx", ["vercel", "--prod", "--yes"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    console.error("Vercel deploy failed. Fix the build, redeploy, then ping IndexNow with --ping.");
    return false;
  }
  return true;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  // Load DATABASE_URL from .env files when the script is run directly.
  if (!process.env.DATABASE_URL) {
    for (const envFile of [".env.local", ".env"]) {
      if (fs.existsSync(envFile)) {
        try {
          process.loadEnvFile(envFile);
        } catch {
          // Ignore unreadable env files; Prisma will report a clearer error.
        }
      }
    }
  }

  const dateOverride = resolveDateOption(opts.date);
  const dir = path.resolve(process.cwd(), opts.dir);
  if (!fs.existsSync(dir)) {
    console.error(`Post directory not found: ${dir}`);
    console.error(`Create it and add Markdown files (see ${path.join("content", "blog", "README.md")}).`);
    process.exitCode = 1;
    return;
  }

  const files = fs
    .readdirSync(dir)
    .filter(
      (f) =>
        /\.(md|json)$/i.test(f) &&
        !f.startsWith("_") &&
        !f.startsWith(".") &&
        !/^readme\.(md|json)$/i.test(f)
    )
    .sort();
  if (!files.length) {
    console.log(`No post files found in ${dir}.`);
    console.log("Add Markdown files (see README.md) and run this script again.");
    return;
  }

  const allErrors: string[] = [];
  const posts: SourcePost[] = [];
  const seenSlugs = new Map<string, string>();

  for (const file of files) {
    const parsed = parseFile(path.join(dir, file));
    allErrors.push(...parsed.errors);
    if (!parsed.post) continue;
    const previous = seenSlugs.get(parsed.post.slug);
    if (previous) {
      allErrors.push(`${file}: duplicate slug "${parsed.post.slug}" (also used by ${previous})`);
      continue;
    }
    seenSlugs.set(parsed.post.slug, file);
    posts.push(parsed.post);
  }

  if (allErrors.length) {
    console.error("Validation failed — nothing was written to the database:\n");
    for (const err of allErrors) console.error(`  ✗ ${err}`);
    process.exitCode = 1;
    return;
  }

  posts.sort((a, b) => a.order - b.order || a.file.localeCompare(b.file));

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.blogPost.findMany({
      where: { slug: { in: posts.map((p) => p.slug) } },
      select: { slug: true, status: true, publishedAt: true },
    });
    const existingBySlug = new Map(existing.map((p) => [p.slug, p]));

    const queue: SourcePost[] = [];
    const skippedPublished: SourcePost[] = [];
    for (const post of posts) {
      const current = existingBySlug.get(post.slug);
      if (current?.status === "PUBLISHED" && !opts.update) {
        skippedPublished.push(post);
      } else {
        queue.push(post);
      }
    }

    console.log(`Found ${posts.length} post file(s): ${queue.length} to publish, ${skippedPublished.length} already published.`);
    if (skippedPublished.length && !opts.update) {
      console.log("  (use --update to refresh already-published posts)");
    }

    const batch = opts.all ? queue : queue.slice(0, opts.limit);
    if (!batch.length) {
      console.log("Nothing to publish — every post file is already published.");
      return;
    }

    // Fixed base time for the batch; each post gets +1 minute so the blog order is deterministic.
    const baseTime = dateOverride ?? new Date();
    let publishedCount = 0;
    const publishedUrls: string[] = [];

    for (let i = 0; i < batch.length; i++) {
      const post = batch[i];
      const current = existingBySlug.get(post.slug);
      const category = await ensureCategory(prisma, post.category, opts.dryRun);
      const warnings = [...post.warnings];
      for (const w of warnings) console.log(`  ! ${w}`);

      let publishedAt: Date;
      if (current?.status === "PUBLISHED" && current.publishedAt && opts.update) {
        publishedAt = current.publishedAt;
      } else if (dateOverride) {
        publishedAt = new Date(baseTime.getTime() + i * 60_000);
      } else if (post.publishedAt) {
        publishedAt = new Date(post.publishedAt);
      } else {
        publishedAt = new Date(baseTime.getTime() + i * 60_000);
      }

      const label = opts.dryRun ? "[dry-run] would publish" : current ? "updated" : "published";
      console.log(
        `${label}: /blog/${post.slug} — ${post.words} words, ${post.faqs.length} FAQ(s), category "${category.name}", publishedAt ${publishedAt.toISOString()}`
      );

      if (!opts.dryRun) {
        const faqRows = post.faqs.map((faq, order) => ({ question: faq.question, answer: faq.answer, order }));
        if (current) {
          await prisma.blogPost.update({
            where: { slug: post.slug },
            data: {
              title: post.title,
              content: post.content,
              excerpt: post.excerpt,
              seoTitle: post.seoTitle,
              seoDescription: post.seoDescription,
              author: post.author,
              categoryId: category.id,
              featuredImage: post.image,
              status: "PUBLISHED",
              publishedAt,
              faqs: { deleteMany: {}, create: faqRows },
            },
          });
        } else {
          await prisma.blogPost.create({
            data: {
              slug: post.slug,
              title: post.title,
              content: post.content,
              excerpt: post.excerpt,
              seoTitle: post.seoTitle,
              seoDescription: post.seoDescription,
              author: post.author,
              categoryId: category.id,
              featuredImage: post.image,
              status: "PUBLISHED",
              publishedAt,
              faqs: { create: faqRows },
            },
          });
        }
        publishedCount++;
        publishedUrls.push(`${SITE}/blog/${post.slug}`);
      }
    }

    const pending = queue.length - batch.length;
    console.log(`\n${opts.dryRun ? "Dry run complete" : `Published ${publishedCount} post(s)`}. ${pending} post(s) remain in the queue.`);

    if (opts.dryRun) return;

    if (opts.deploy) {
      if (!deployProduction()) {
        process.exitCode = 1;
        return;
      }
      if (publishedUrls.length) await pingIndexNow(publishedUrls);
    } else if (opts.ping) {
      if (publishedUrls.length) await pingIndexNow(publishedUrls);
    } else if (publishedUrls.length) {
      console.log("\nNext steps to make these posts live and indexed:");
      console.log("  1. Deploy:  npx vercel --prod --yes");
      console.log("  2. Ping:    npx tsx scripts/indexnow-ping.ts \\");
      for (const url of publishedUrls) console.log(`       ${url.replace(SITE, "")} \\`);
      console.log("  3. In Google Search Console, run URL Inspection → Request Indexing for each URL.");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

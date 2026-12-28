import type { Metadata } from "next";
import Link from "next/link";
import { prisma, withDbRetry } from "@/lib/prisma";
import { isBlogIndexable } from "@/lib/indexing";
import { AUTHOR } from "@/config/author";
import { SITE_URL } from "@/lib/constants";
import { PersonSchema } from "@/components/seo/person-schema";

export const revalidate = 3600;

const AUTHOR_PATH = "/author/sandy-dixit";

export const metadata: Metadata = {
  title: `${AUTHOR.name} — ${AUTHOR.role}, ToolPilot`,
  description:
    "Sandeep Dixit builds the browser-based tools on ToolPilot and writes and reviews its guides on Indian tax, personal finance and career tooling.",
  alternates: { canonical: `${SITE_URL}${AUTHOR_PATH}` },
  openGraph: {
    title: `${AUTHOR.name} — ${AUTHOR.role}, ToolPilot`,
    description: AUTHOR.shortBio,
    url: `${SITE_URL}${AUTHOR_PATH}`,
    siteName: "ToolPilot",
    type: "profile",
  },
};

export default async function AuthorPage() {
  const recent = await withDbRetry(() =>
    prisma.blogPost.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, title: true, content: true },
      take: 24,
    })
  ).catch(() => []);

  const posts = recent.filter((post) => isBlogIndexable(post.content)).slice(0, 6);

  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${SITE_URL}${AUTHOR_PATH}#page`,
    url: `${SITE_URL}${AUTHOR_PATH}`,
    name: `${AUTHOR.name} — ${AUTHOR.role}, ToolPilot`,
    mainEntity: { "@id": `${SITE_URL}${AUTHOR_PATH}#person` },
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };

  return (
    <>
      <PersonSchema />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(profileSchema).replace(/</g, "\\u003c").replace(/>/g, "\\u003e"),
        }}
      />

      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-start gap-5">
          {/* TODO replace with a real photograph at public/authors/sandy-dixit.jpg */}
          <span
            aria-hidden
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 via-blue-600 to-violet-600 text-xl font-bold text-white"
          >
            {AUTHOR.initials}
          </span>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{AUTHOR.name}</h1>
            <p className="mt-1 text-gray-500 dark:text-gray-400">{AUTHOR.role}, ToolPilot</p>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              <a href={`mailto:${AUTHOR.email}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                {AUTHOR.email}
              </a>
            </p>
          </div>
        </div>

        <div className="prose dark:prose-invert mt-8">
          <p>
            I build the tools on ToolPilot and write the guides that go with them. I started the site
            because every &ldquo;free&rdquo; PDF or calculator site I used buried the tool behind
            pop-ups and sign-ups. Everything here runs in your browser where it can, and stays free.
          </p>
          <p>
            My background is in web development. I am not a chartered accountant, and where a guide
            touches tax law I check the figures against Income-tax Department, CBIC or HMRC guidance
            and link to it, so you can check them too.
          </p>
          <p>
            ToolPilot is operated by <strong>Ridhyansh Tech Infra Private Limited</strong>, which
            owns and runs the domain and the advertising on it. I build the tools and write and
            review the guides.
          </p>
          <p>
            You can read how content is produced, reviewed and corrected in the{" "}
            <Link href="/editorial-policy">editorial and review policy</Link>.
          </p>

          <h2>What I write about</h2>
          <ul>
            {AUTHOR.expertise.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>

          {posts.length > 0 && (
            <>
              <h2>Recent guides</h2>
              <ul>
                {posts.map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </>
  );
}

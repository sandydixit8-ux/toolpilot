import { AUTHOR } from "@/config/author";
import { SITE_URL } from "@/lib/constants";

/**
 * The single Person entity for the site. Every article references this @id
 * instead of inlining a name, which is what tells Google the author page and
 * the bylines are one person.
 */
export const AUTHOR_PERSON_ID = `${SITE_URL}/author/sandy-dixit#person`;

export const AUTHOR_REF = { "@id": AUTHOR_PERSON_ID } as const;

export function PersonSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": AUTHOR_PERSON_ID,
    name: AUTHOR.name,
    jobTitle: AUTHOR.role,
    url: `${SITE_URL}/author/sandy-dixit`,
    description: AUTHOR.bio,
    email: AUTHOR.email,
    knowsAbout: AUTHOR.expertise,
    worksFor: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "ToolPilot",
      url: SITE_URL,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e"),
      }}
    />
  );
}

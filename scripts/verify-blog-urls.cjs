const urls = process.argv.slice(2);
const SITE = "https://www.toolpilotpro.in";

async function check(url) {
  const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (compatible; ToolPilotVerify/1.0)" } });
  const html = await res.text();
  const out = { url, status: res.status, bytes: html.length };
  const canon = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i) || html.match(/<link[^>]+href="([^"]+)"[^>]+rel="canonical"/i);
  out.canonical = canon ? canon[1] : null;
  const robots = html.match(/<meta[^>]+name="robots"[^>]+content="([^"]+)"/i);
  out.robots = robots ? robots[1] : null;
  const title = html.match(/<title>([^<]+)<\/title>/i);
  out.title = title ? title[1] : null;
  // JSON-LD blocks
  const blocks = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const types = [];
  let faqQ = 0, article = null;
  for (const b of blocks) {
    try {
      const j = JSON.parse(b);
      const arr = Array.isArray(j) ? j : [j];
      for (const o of arr) {
        if (!o || !o["@type"]) continue;
        const t = Array.isArray(o["@type"]) ? o["@type"] : [o["@type"]];
        for (const tt of t) { types.push(tt); if (tt === "FAQPage") faqQ = Array.isArray(o.mainEntity) ? o.mainEntity.length : 0; if (tt === "Article") article = o; }
        if (o["@graph"]) {
          for (const g of o["@graph"]) {
            const gt = Array.isArray(g["@type"]) ? g["@type"] : [g["@type"]];
            for (const tt of gt) { types.push(tt); if (tt === "FAQPage") faqQ = Array.isArray(g.mainEntity) ? g.mainEntity.length : 0; if (tt === "Article") article = g; }
          }
        }
      }
    } catch (e) { out.jsonLdError = e.message; }
  }
  out.types = [...new Set(types)];
  out.faqQuestions = faqQ;
  out.articleAuthor = article && article.author ? (article.author.name || (Array.isArray(article.author) ? article.author.map(a => a.name).join(", ") : JSON.stringify(article.author))) : null;
  out.articlePublished = article ? (article.datePublished || null) : null;
  out.h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]?.replace(/<[^>]+>/g, "").trim().slice(0, 100) || null;
  out.hasToolLink = /href="\/tools\//.test(html);
  out.faqTextCount = (html.match(/faq|Frequently Asked/gi) || []).length;
  return out;
}

(async () => {
  for (const u of urls) {
    try { console.log(JSON.stringify(await check(u), null, 2)); } catch (e) { console.log(JSON.stringify({ url: u, error: e.message })); }
  }
  // sitemap check
  try {
    const sm = await fetch(`${SITE}/sitemap.xml`).then((r) => r.text());
    for (const u of urls) {
      const path = new URL(u).pathname;
      console.log(`sitemap has ${path}: ${sm.includes(`<loc>${SITE}${path}</loc>`)}`);
    }
  } catch (e) { console.log("sitemap error", e.message); }
})();

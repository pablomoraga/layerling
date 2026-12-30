// [mis-mejoras] Después de exportar: robots.txt y sitemap.xml de esta web, en lugar de los de layerling.com.
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = process.argv[2] ?? "apps/web/.next-export";
const site = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://trazocube.netlify.app").replace(/\/+$/, "");
writeFileSync(join(folder, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
writeFileSync(join(folder, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${site}/</loc>\n  </url>\n</urlset>\n`);

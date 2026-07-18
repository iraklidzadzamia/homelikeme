import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, "server"), { recursive: true });
await cp(resolve(root, "public"), dist, { recursive: true });
const baseHtml = await readFile(resolve(root, "public", "index.html"), "utf8");
const siteUrl = "https://homelikeme.ge";
const routes = [
  ["/en/", "Home Like Me — Interior, renovation, construction", "Interior design, renovation, architecture and construction in Georgia."],
  ["/interior-renovation/", "Home Like Me — ინტერიერი და რემონტი", "ინტერიერის დიზაინი და რემონტი საქართველოში."],
  ["/en/interior-renovation/", "Home Like Me — Interior & renovation", "Interior design and renovation in Georgia."],
  ["/design-build/", "Home Like Me — პროექტირება და მშენებლობა", "არქიტექტურა, კონსტრუქცია და მშენებლობა საქართველოში."],
  ["/en/design-build/", "Home Like Me — Design & build", "Architecture, structural design and construction in Georgia."],
  ["/projects/", "Home Like Me — პროექტები", "Home Like Me-ის შერჩეული პროექტები."],
  ["/en/projects/", "Home Like Me — Projects", "Selected Home Like Me projects."],
  ["/projects/saguramo-green-frame/", "საგურამო — მწვანე კარკასი | Home Like Me", "220 მ² სახლის მშენებლობა საგურამოში."],
  ["/en/projects/saguramo-green-frame/", "Saguramo — Green Frame | Home Like Me", "220 m² private-home construction in Saguramo."],
  ["/projects/vake-duplex-interior/", "ვაკე — დუპლექსის ინტერიერი | Home Like Me", "220 მ² დუპლექსის ინტერიერის დიზაინი ვაკეში."],
  ["/en/projects/vake-duplex-interior/", "Vake — Duplex Interior | Home Like Me", "Interior design for a 220 m² duplex in Vake."],
  ["/contact/", "Home Like Me — კონტაქტი", "დაუკავშირდით Home Like Me-ს WhatsApp-ით ან Instagram-ით."],
  ["/en/contact/", "Home Like Me — Contact", "Contact Home Like Me via WhatsApp or Instagram."],
];
for (const [route, title, description] of routes) {
  const canonical = `${siteUrl}${route}`;
  const html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${description}" />`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${description}" />`);
  const routeDir = resolve(dist, route.slice(1));
  await mkdir(routeDir, { recursive: true });
  await writeFile(resolve(routeDir, "index.html"), html);
}
const sitemapUrls = ["/", ...routes.map(([route]) => route)].map((route) => `${siteUrl}${route}`);
await writeFile(resolve(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapUrls.map((url) => `\n  <url><loc>${url}</loc></url>`).join("")}\n</urlset>\n`);
await writeFile(resolve(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
await mkdir(resolve(dist, ".openai"), { recursive: true });
await cp(resolve(root, ".openai", "hosting.json"), resolve(dist, ".openai", "hosting.json"));
await writeFile(resolve(dist, "server", "index.js"), `export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404 || /\\.[a-z0-9]+$/i.test(url.pathname)) return asset;
    return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
  }
};\n`);
console.log("Home Like Me build complete.");

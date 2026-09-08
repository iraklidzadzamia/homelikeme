import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
const siteUrl = "https://homelikeme.vercel.app";
const locales = ["ka", "en", "ru"];

const pages = [
  ["ka", "/", "Home Like Me — ინტერიერის დიზაინი, რემონტი, მშენებლობა", "ინტერიერის დიზაინი, რემონტი, არქიტექტურული პროექტირება და მშენებლობა საქართველოში."],
  ["en", "/", "Home Like Me — Interior, renovation, construction", "Interior design, renovation, architecture and construction in Georgia."],
  ["ru", "/", "Home Like Me — ремонт, дизайн и строительство в Грузии", "Дизайн интерьера, ремонт и строительство в Грузии: Тбилиси, Батуми и другие города."],
  ["ka", "/interior-renovation/", "Home Like Me — ინტერიერი და რემონტი", "ინტერიერის დიზაინი და რემონტი საქართველოში."],
  ["en", "/interior-renovation/", "Home Like Me — Interior & renovation", "Interior design and renovation in Georgia."],
  ["ru", "/interior-renovation/", "Дизайн интерьера и ремонт в Грузии — Home Like Me", "Дизайн-проект, ремонт под ключ и реализация по вашему проекту в Тбилиси и Батуми."],
  ["ka", "/design-build/", "Home Like Me — პროექტირება და მშენებლობა", "არქიტექტურა, კონსტრუქცია და მშენებლობა საქართველოში."],
  ["en", "/design-build/", "Home Like Me — Design & build", "Architecture, structural design and construction in Georgia."],
  ["ru", "/design-build/", "Проектирование и строительство в Грузии — Home Like Me", "Архитектурное проектирование и строительство частных домов в Тбилиси, Батуми и регионах Грузии."],
  ["ka", "/projects/", "Home Like Me — პროექტები", "Home Like Me-ის შერჩეული პროექტები."],
  ["en", "/projects/", "Home Like Me — Projects", "Selected Home Like Me projects."],
  ["ru", "/projects/", "Проекты — Home Like Me", "Реализованные проекты по ремонту, дизайну интерьера и строительству в Грузии."],
  ["ka", "/projects/saguramo-green-frame/", "საგურამო — მწვანე კარკასი | Home Like Me", "220 მ² სახლის მშენებლობა საგურამოში."],
  ["en", "/projects/saguramo-green-frame/", "Saguramo — Green Frame | Home Like Me", "220 m² private-home construction in Saguramo."],
  ["ru", "/projects/saguramo-green-frame/", "Сагурамо — зелёный каркас | Home Like Me", "Строительство частного дома площадью 220 м² в Сагурамо."],
  ["ka", "/projects/vake-duplex-interior/", "ვაკე — დუპლექსის ინტერიერი | Home Like Me", "220 მ² დუპლექსის ინტერიერის დიზაინი ვაკეში."],
  ["en", "/projects/vake-duplex-interior/", "Vake — Duplex Interior | Home Like Me", "Interior design for a 220 m² duplex in Vake."],
  ["ru", "/projects/vake-duplex-interior/", "Ваке — интерьер дуплекса | Home Like Me", "Дизайн интерьера дуплекса площадью 220 м² в Ваке, Тбилиси."],
  ["ka", "/contact/", "Home Like Me — კონტაქტი", "დაუკავშირდით Home Like Me-ს WhatsApp-ით ან Instagram-ით."],
  ["en", "/contact/", "Home Like Me — Contact", "Contact Home Like Me via WhatsApp or Instagram."],
  ["ru", "/contact/", "Контакты — Home Like Me", "Напишите Home Like Me в WhatsApp или Instagram, чтобы обсудить ремонт, дизайн или строительство в Грузии."],
];

function localizedPath(locale, logicalPath) {
  return locale === "ka" ? logicalPath : `/${locale}${logicalPath === "/" ? "/" : logicalPath}`;
}

const alternativesFor = (logicalPath) => locales.map((locale) => ({ locale, url: `${siteUrl}${localizedPath(locale, logicalPath)}` }));
const alternateMarkup = (logicalPath) => alternativesFor(logicalPath).map(({ locale, url }) => `<link rel="alternate" hreflang="${locale}" href="${url}" />`).join("\n    ");

await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, "server"), { recursive: true });
await cp(resolve(root, "public"), dist, { recursive: true });
const baseHtml = await readFile(resolve(root, "public", "index.html"), "utf8");

for (const [locale, logicalPath, title, description] of pages) {
  const route = localizedPath(locale, logicalPath);
  const canonical = `${siteUrl}${route}`;
  const html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${description}" />`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
    .replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]*" \/>\n?\s*/g, "")
    .replace(/(<link rel="canonical" href="[^"]*" \/>)/, `$1\n    ${alternateMarkup(logicalPath)}`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${description}" />`)
    .replace(/<html lang="[^"]+">/, `<html lang="${locale}">`);
  const routeDir = resolve(dist, route.slice(1));
  await mkdir(routeDir, { recursive: true });
  await writeFile(resolve(routeDir, "index.html"), html);
}

const sitemap = pages.map(([locale, logicalPath]) => {
  const url = `${siteUrl}${localizedPath(locale, logicalPath)}`;
  const alternates = alternativesFor(logicalPath).map(({ locale: alternateLocale, url: alternateUrl }) => `\n    <xhtml:link rel="alternate" hreflang="${alternateLocale}" href="${alternateUrl}"/>`).join("");
  return `\n  <url><loc>${url}</loc>${alternates}\n  </url>`;
}).join("");

await writeFile(resolve(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${sitemap}\n</urlset>\n`);
await writeFile(resolve(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
await mkdir(resolve(dist, ".openai"), { recursive: true });
await cp(resolve(root, ".openai", "hosting.json"), resolve(dist, ".openai", "hosting.json"));
await writeFile(resolve(dist, "server", "index.js"), `export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404 || /\\.[a-z0-9]+$/i.test(new URL(request.url).pathname)) return asset;
    return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
  }
};\n`);
console.log("Home Like Me build complete.");

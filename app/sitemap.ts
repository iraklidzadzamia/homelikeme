import type { MetadataRoute } from "next";

const siteUrl = "https://homelikeme.vercel.app";
const locales = ["ka", "en", "ru"] as const;
const logicalPaths = [
  "/",
  "/calculator",
  "/interior-renovation",
  "/design-build",
  "/projects",
  "/projects/saguramo-green-frame",
  "/projects/vake-duplex-interior",
  "/contact",
];

function localizedPath(locale: (typeof locales)[number], logicalPath: string) {
  return locale === "ka" ? logicalPath : `/${locale}${logicalPath === "/" ? "/" : logicalPath}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  return logicalPaths.flatMap((logicalPath) => {
    const languages = Object.fromEntries(locales.map((locale) => [locale, `${siteUrl}${localizedPath(locale, logicalPath)}`]));

    return locales.map((locale) => ({
      url: `${siteUrl}${localizedPath(locale, logicalPath)}`,
      alternates: { languages },
    }));
  });
}

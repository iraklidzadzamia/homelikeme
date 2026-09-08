import type { Metadata } from "next";
import Script from "next/script";

const siteUrl = "https://homelikeme.vercel.app";
const locales = ["ka", "en", "ru"] as const;

type Locale = (typeof locales)[number];
type PageCopy = Record<Locale, { title: string; description: string }>;

const pageMetadata: Record<string, PageCopy> = {
  "/": {
    ka: { title: "Home Like Me — ინტერიერის დიზაინი, რემონტი, მშენებლობა", description: "ინტერიერის დიზაინი, რემონტი, არქიტექტურული პროექტირება და მშენებლობა საქართველოში." },
    en: { title: "Home Like Me — Interior, renovation, construction", description: "Interior design, renovation, architecture and construction in Georgia." },
    ru: { title: "Home Like Me — ремонт, дизайн и строительство в Грузии", description: "Дизайн интерьера, ремонт и строительство в Грузии: Тбилиси, Батуми и другие города." },
  },
  "/interior-renovation": {
    ka: { title: "Home Like Me — ინტერიერი და რემონტი", description: "ინტერიერის დიზაინი და რემონტი საქართველოში." },
    en: { title: "Home Like Me — Interior & renovation", description: "Interior design and renovation in Georgia." },
    ru: { title: "Дизайн интерьера и ремонт в Грузии — Home Like Me", description: "Дизайн-проект, ремонт под ключ и реализация по вашему проекту в Тбилиси и Батуми." },
  },
  "/design-build": {
    ka: { title: "Home Like Me — პროექტირება და მშენებლობა", description: "არქიტექტურა, კონსტრუქცია და მშენებლობა საქართველოში." },
    en: { title: "Home Like Me — Design & build", description: "Architecture, structural design and construction in Georgia." },
    ru: { title: "Проектирование и строительство в Грузии — Home Like Me", description: "Архитектурное проектирование и строительство частных домов в Тбилиси, Батуми и регионах Грузии." },
  },
  "/projects": {
    ka: { title: "Home Like Me — პროექტები", description: "Home Like Me-ის შერჩეული პროექტები." },
    en: { title: "Home Like Me — Projects", description: "Selected Home Like Me projects." },
    ru: { title: "Проекты — Home Like Me", description: "Реализованные проекты по ремонту, дизайну интерьера и строительству в Грузии." },
  },
  "/projects/saguramo-green-frame": {
    ka: { title: "საგურამო — მწვანე კარკასი | Home Like Me", description: "220 მ² სახლის მშენებლობა საგურამოში." },
    en: { title: "Saguramo — Green Frame | Home Like Me", description: "220 m² private-home construction in Saguramo." },
    ru: { title: "Сагурамо — зелёный каркас | Home Like Me", description: "Строительство частного дома площадью 220 м² в Сагурамо." },
  },
  "/projects/vake-duplex-interior": {
    ka: { title: "ვაკე — დუპლექსის ინტერიერი | Home Like Me", description: "220 მ² დუპლექსის ინტერიერის დიზაინი ვაკეში." },
    en: { title: "Vake — Duplex Interior | Home Like Me", description: "Interior design for a 220 m² duplex in Vake." },
    ru: { title: "Ваке — интерьер дуплекса | Home Like Me", description: "Дизайн интерьера дуплекса площадью 220 м² в Ваке, Тбилиси." },
  },
  "/contact": {
    ka: { title: "Home Like Me — კონტაქტი", description: "დაუკავშირდით Home Like Me-ს WhatsApp-ით ან Instagram-ით." },
    en: { title: "Home Like Me — Contact", description: "Contact Home Like Me via WhatsApp or Instagram." },
    ru: { title: "Контакты — Home Like Me", description: "Напишите Home Like Me в WhatsApp или Instagram, чтобы обсудить ремонт, дизайн или строительство в Грузии." },
  },
};

function localizedPath(locale: Locale, logicalPath: string) {
  return locale === "ka" ? logicalPath : `/${locale}${logicalPath === "/" ? "/" : logicalPath}`;
}

function pageFromSlug(slug?: string[]) {
  const locale: Locale = slug?.[0] && locales.includes(slug[0] as Locale) ? slug[0] as Locale : "ka";
  const pathSegments = locale === "ka" ? slug ?? [] : slug?.slice(1) ?? [];
  return { locale, logicalPath: pathSegments.length ? `/${pathSegments.join("/")}` : "/" };
}

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { locale, logicalPath } = pageFromSlug((await params).slug);
  const copy = pageMetadata[logicalPath]?.[locale];

  if (!copy) return { robots: { index: false, follow: false } };

  const canonical = localizedPath(locale, logicalPath);
  const languages = Object.fromEntries(locales.map((language) => [language, localizedPath(language, logicalPath)]));

  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical, languages },
    openGraph: { title: copy.title, description: copy.description, url: `${siteUrl}${canonical}` },
  };
}

export default function SitePage() {
  return <><a className="skip" href="#content">Skip to content</a><div id="app" /><Script src="/site.js" strategy="afterInteractive" type="module" /></>;
}

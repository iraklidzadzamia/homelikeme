import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

const GOOGLE_ADS_TAG_ID = "AW-18436519359";

export const metadata: Metadata = {
  metadataBase: new URL("https://homelikeme.vercel.app"),
  title: "Home Like Me — ინტერიერის დიზაინი, რემონტი, მშენებლობა",
  description: "Interior design, renovation, architectural design and construction in Georgia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ka">
      <head>
        <link
          rel="preload"
          href="/fonts/sanet-georgian.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href="/site.css" />
        <Script id="google-ads-queue" strategy="beforeInteractive">
          {`window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());window.gtag('config','${GOOGLE_ADS_TAG_ID}');`}
        </Script>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_TAG_ID}`} strategy="afterInteractive" />
      </head>
      <body>{children}</body>
    </html>
  );
}

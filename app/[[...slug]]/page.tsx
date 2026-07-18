import Script from "next/script";

export default function SitePage() {
  return <><a className="skip" href="#content">Skip to content</a><div id="app" /><Script src="/site.js" strategy="afterInteractive" type="module" /></>;
}

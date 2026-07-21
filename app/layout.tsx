import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Home Like Me — ინტერიერის დიზაინი, რემონტი, მშენებლობა",
  description: "Interior design, renovation, architectural design and construction in Georgia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ka"><head><link rel="stylesheet" href="/site.css" /></head><body>{children}</body></html>;
}

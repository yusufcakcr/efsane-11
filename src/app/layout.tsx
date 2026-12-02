import type { Metadata } from "next";
import "./globals.css";

import { SITE_URL } from "@/lib/site";

const title = "EFSANE-11 | Türk futbol efsaneleriyle rüya 11'ini kur";
const description =
  "Hagi'li, Alex'li, Quaresma'lı rüya 11'ini zarla kur, kaptanını seç, 5 maçlık seride kupaya koş ve kadronu paylaş. Ücretsiz, tarayıcıda oynanır.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "EFSANE-11",
    url: "/",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
